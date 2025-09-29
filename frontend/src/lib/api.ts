import axios, { type AxiosInstance, type AxiosResponse } from 'axios';
import type {
  ApiResponse,
  RegistroClienteRequest,
  RegistroClienteResponse,
  RecargaBilleteraRequest,
  RecargaBilleteraResponse,
  IniciarCompraRequest,
  IniciarCompraResponse,
  ConfirmarCompraRequest,
  ConfirmarCompraResponse,
  ConsultarSaldoRequest,
  ConsultarSaldoResponse,
  ApiError
} from '../types/api';

class ApiClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001',
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    this.client.interceptors.request.use(
      (config) => {
        console.log(`API Request: ${config.method?.toUpperCase()} ${config.url}`);
        return config;
      },
      (error) => {
        console.error('Request Error:', error);
        return Promise.reject(error);
      }
    );

    this.client.interceptors.response.use(
      (response: AxiosResponse<ApiResponse>) => {
        console.log(`API Response: ${response.status} ${response.config.url}`);
        return response;
      },
      (error) => {
        console.error('Response Error:', error.response?.data || error.message);
        
        const apiError: ApiError = {
          message: error.response?.data?.mensaje || error.message || 'Error desconocido',
          code: error.response?.data?.codigo || 'ERROR_INTERNO',
          status: error.response?.status
        };
        
        return Promise.reject(apiError);
      }
    );
  }

  async registrarCliente(data: RegistroClienteRequest): Promise<RegistroClienteResponse> {
    const response = await this.client.post<ApiResponse<RegistroClienteResponse>>(
      '/api/registrocliente',
      data
    );
    
    if (!response.data.exito || !response.data.datos) {
      throw new Error(response.data.mensaje || 'Error al registrar cliente');
    }
    
    return response.data.datos;
  }

  async recargarBilletera(data: RecargaBilleteraRequest): Promise<RecargaBilleteraResponse> {
    const response = await this.client.post<ApiResponse<RecargaBilleteraResponse>>(
      '/api/billetera/recarga',
      data
    );
    
    if (!response.data.exito || !response.data.datos) {
      throw new Error(response.data.mensaje || 'Error al recargar billetera');
    }
    
    return response.data.datos;
  }

  async iniciarCompra(data: IniciarCompraRequest): Promise<IniciarCompraResponse> {
    const response = await this.client.post<ApiResponse<IniciarCompraResponse>>(
      '/api/billetera/compra',
      data
    );
    
    if (!response.data.exito || !response.data.datos) {
      throw new Error(response.data.mensaje || 'Error al iniciar compra');
    }
    
    return response.data.datos;
  }

  async confirmarCompra(data: ConfirmarCompraRequest): Promise<ConfirmarCompraResponse> {
    const response = await this.client.post<ApiResponse<ConfirmarCompraResponse>>(
      '/api/billetera/confirmar-compra',
      data
    );
    
    if (!response.data.exito || !response.data.datos) {
      throw new Error(response.data.mensaje || 'Error al confirmar compra');
    }
    
    return response.data.datos;
  }

  async consultarSaldo(params: ConsultarSaldoRequest): Promise<ConsultarSaldoResponse> {
    const response = await this.client.get<ApiResponse<ConsultarSaldoResponse>>(
      '/api/billetera/saldo',
      { params }
    );
    
    if (!response.data.exito || !response.data.datos) {
      throw new Error(response.data.mensaje || 'Error al consultar saldo');
    }
    
    return response.data.datos;
  }

  async healthCheck(): Promise<{ status: string; timestamp: string; service: string; version: string }> {
    const response = await this.client.get('/health');
    return response.data;
  }
}

export const apiClient = new ApiClient();
export default apiClient;
