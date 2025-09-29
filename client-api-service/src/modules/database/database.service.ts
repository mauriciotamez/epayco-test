import { Injectable, Logger, HttpException } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { AxiosResponse } from 'axios';

@Injectable()
export class DatabaseService {
  private readonly logger = new Logger(DatabaseService.name);
  private readonly databaseServiceUrl: string;
  private readonly timeout: number;
  private readonly retries: number;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService
  ) {
    this.databaseServiceUrl = this.configService.get<string>(
      'database.serviceUrl'
    );
    this.timeout = this.configService.get<number>('database.timeout');
    this.retries = this.configService.get<number>('database.retries');
  }

  private async makeRequest<T>(
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    endpoint: string,
    data?: any,
    retryCount = 0,
    headers?: Record<string, string>
  ): Promise<T> {
    try {
      const url = `${this.databaseServiceUrl}${endpoint}`;

      this.logger.log(`Making ${method} request to: ${url}`);

      let response: AxiosResponse<T>;

      const requestConfig = {
        timeout: this.timeout,
        headers: headers || {},
      };

      switch (method) {
        case 'GET':
          response = await firstValueFrom(
            this.httpService.get<T>(url, requestConfig)
          );
          break;
        case 'POST':
          response = await firstValueFrom(
            this.httpService.post<T>(url, data, requestConfig)
          );
          break;
        case 'PUT':
          response = await firstValueFrom(
            this.httpService.put<T>(url, data, requestConfig)
          );
          break;
        case 'DELETE':
          response = await firstValueFrom(
            this.httpService.delete<T>(url, requestConfig)
          );
          break;
      }

      this.logger.log(`Request successful: ${response.status}`);
      return response.data;
    } catch (error) {
      this.logger.error(
        `Request failed (attempt ${retryCount + 1}):`,
        error.message
      );

      if (
        error.response &&
        error.response.status >= 400 &&
        error.response.status < 500
      ) {
        this.logger.log(
          `Client error ${error.response.status}, passing through response`
        );

        if (
          error.response.data &&
          typeof error.response.data === 'object' &&
          'exito' in error.response.data
        ) {
          throw new HttpException(error.response.data, error.response.status);
        }

        throw new HttpException(
          {
            exito: false,
            mensaje: error.response.data?.mensaje || error.message,
            codigo:
              error.response.data?.codigo ||
              this.getErrorCodeFromStatus(error.response.status),
            datos: null,
            fechaHora: new Date().toISOString(),
            errores: error.response.data?.errores || [error.message],
          },
          error.response.status
        );
      }

      if (retryCount < this.retries) {
        this.logger.log(
          `Retrying request (${retryCount + 1}/${this.retries})...`
        );
        await new Promise(resolve =>
          setTimeout(resolve, 1000 * (retryCount + 1))
        );
        return this.makeRequest<T>(
          method,
          endpoint,
          data,
          retryCount + 1,
          headers
        );
      }

      // Handle network/connection errors after retries are exhausted
      if (
        error.code === 'ECONNREFUSED' ||
        error.code === 'ETIMEDOUT' ||
        error.message.includes('timeout') ||
        error.message.includes('Network Error')
      ) {
        this.logger.error(
          `Network/connection error: ${error.message}, code: ${error.code}`
        );
        throw new HttpException(
          {
            exito: false,
            mensaje: 'Servicio de base de datos no disponible',
            codigo: 'SERVICIO_NO_DISPONIBLE',
            datos: null,
            fechaHora: new Date().toISOString(),
            errores: [
              'El servicio de base de datos no está disponible en este momento',
            ],
          },
          503
        );
      }

      this.logger.error(
        `Unexpected error: ${error.message}, code: ${error.code}, type: ${typeof error}`
      );
      throw new HttpException(
        {
          exito: false,
          mensaje: 'Servicio de base de datos no disponible',
          codigo: 'SERVICIO_NO_DISPONIBLE',
          datos: null,
          fechaHora: new Date().toISOString(),
          errores: [
            'El servicio de base de datos no está disponible en este momento',
          ],
        },
        503
      );
    }
  }

  async registrarCliente(data: any) {
    return this.makeRequest('POST', '/api/registrocliente', data);
  }

  async recargarBilletera(data: any) {
    return this.makeRequest('POST', '/api/billetera/recarga', data);
  }

  async iniciarCompra(data: any) {
    return this.makeRequest('POST', '/api/billetera/compra', data);
  }

  async confirmarCompra(data: any) {
    return this.makeRequest('POST', '/api/billetera/confirmar-compra', data);
  }

  async consultarSaldo(data: any) {
    const params = new URLSearchParams(data);
    return this.makeRequest('GET', `/api/billetera/saldo?${params.toString()}`);
  }

  async login(data: any) {
    return this.makeRequest('POST', '/api/auth/login', data);
  }

  async getUsers(
    page: number,
    limit: number,
    search: string,
    authHeader?: string
  ) {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
      ...(search && { search }),
    });
    const headers = authHeader ? { Authorization: authHeader } : {};
    return this.makeRequest(
      'GET',
      `/api/admin/users?${params.toString()}`,
      undefined,
      0,
      headers
    );
  }

  async getTransactions(
    page: number,
    limit: number,
    tipo: string,
    documento: string,
    authHeader?: string
  ) {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
      ...(tipo && { tipo }),
      ...(documento && { documento }),
    });
    const headers = authHeader ? { Authorization: authHeader } : {};
    return this.makeRequest(
      'GET',
      `/api/admin/transactions?${params.toString()}`,
      undefined,
      0,
      headers
    );
  }

  async getStats(authHeader?: string) {
    const headers = authHeader ? { Authorization: authHeader } : {};
    return this.makeRequest('GET', '/api/admin/stats', undefined, 0, headers);
  }

  async deleteUser(userId: string, authHeader?: string) {
    const headers = authHeader ? { Authorization: authHeader } : {};
    return this.makeRequest(
      'DELETE',
      `/api/admin/users/${userId}`,
      undefined,
      0,
      headers
    );
  }

  private getErrorCodeFromStatus(status: number): string {
    switch (status) {
      case 400:
        return 'ERROR_VALIDACION';
      case 401:
        return 'NO_AUTORIZADO';
      case 403:
        return 'ACCESO_DENEGADO';
      case 404:
        return 'CLIENTE_NO_ENCONTRADO';
      case 409:
        return 'CLIENTE_YA_EXISTE';
      case 422:
        return 'ENTIDAD_NO_PROCESABLE';
      case 429:
        return 'LIMITE_SOLICITUDES_EXCEDIDO';
      case 503:
        return 'SERVICIO_NO_DISPONIBLE';
      default:
        return 'ERROR_SERVIDOR';
    }
  }
}
