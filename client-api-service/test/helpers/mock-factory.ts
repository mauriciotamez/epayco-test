import { HttpException } from '@nestjs/common';

export class MockFactory {
  static createMockDatabaseService() {
    return {
      registrarCliente: jest.fn(),
      recargarBilletera: jest.fn(),
      iniciarCompra: jest.fn(),
      confirmarCompra: jest.fn(),
      consultarSaldo: jest.fn(),
    };
  }

  static createMockHttpService() {
    return {
      get: jest.fn(),
      post: jest.fn(),
      put: jest.fn(),
      delete: jest.fn(),
    };
  }

  static createMockConfigService() {
    return {
      get: jest.fn((key: string) => {
        const config = {
          'database.serviceUrl': 'http://localhost:3000',
          'database.timeout': 5000,
          'database.retries': 2,
        };
        return config[key];
      }),
    };
  }

  // Create realistic mock responses from database service
  static createSuccessfulRegistroClienteResponse() {
    return {
      exito: true,
      mensaje: 'Cliente registrado exitosamente',
      codigo: 'CLIENTE_REGISTRADO',
      datos: {
        documento: '12345678',
        nombres: 'Juan Carlos Pérez',
        email: 'juan.perez@test.com',
        saldoInicial: 0,
      },
      fechaHora: new Date().toISOString(),
      errores: null,
    };
  }

  static createSuccessfulRecargaResponse() {
    return {
      exito: true,
      mensaje: 'Recarga exitosa',
      codigo: 'RECARGA_EXITOSA',
      datos: {
        transaccionId: '507f1f77bcf86cd799439011',
        valorRecargado: 50000,
        saldoAnterior: 25000,
        nuevoSaldo: 75000,
      },
      fechaHora: new Date().toISOString(),
      errores: null,
    };
  }

  static createSuccessfulCompraResponse() {
    return {
      exito: true,
      mensaje: 'Se ha enviado un correo con el código de confirmación',
      codigo: 'COMPRA_INICIADA',
      datos: {
        idSesion: 'uuid-v4-session-id',
        valor: 25000,
        descripcion: 'Compra en tienda online',
        expiraEn: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
      },
      fechaHora: new Date().toISOString(),
      errores: null,
    };
  }

  static createSuccessfulConfirmacionResponse() {
    return {
      exito: true,
      mensaje: 'Pago confirmado exitosamente',
      codigo: 'PAGO_CONFIRMADO',
      datos: {
        transaccionId: '507f1f77bcf86cd799439011',
        valor: 25000,
        saldoAnterior: 75000,
        nuevoSaldo: 50000,
        descripcion: 'Compra en tienda online',
      },
      fechaHora: new Date().toISOString(),
      errores: null,
    };
  }

  static createSuccessfulSaldoResponse() {
    return {
      exito: true,
      mensaje: 'Saldo consultado exitosamente',
      codigo: 'CONSULTA_EXITOSA',
      datos: {
        documento: '12345678',
        nombres: 'Juan Carlos Pérez',
        saldo: 50000,
        ultimaTransaccion: {
          fecha: new Date().toISOString(),
          tipo: 'COMPRA',
          valor: 25000,
        },
      },
      fechaHora: new Date().toISOString(),
      errores: null,
    };
  }

  // Create error responses
  static createErrorResponse(
    codigo: string,
    mensaje: string,
    status: number = 400
  ) {
    return new HttpException(
      {
        exito: false,
        mensaje,
        codigo,
        datos: null,
        fechaHora: new Date().toISOString(),
        errores: [mensaje],
      },
      status
    );
  }

  // Create HttpException errors for testing
  static createHttpExceptionError(message: string, status: number = 400) {
    return new HttpException(
      {
        exito: false,
        mensaje: message,
        codigo: this.getErrorCodeFromStatus(status),
        datos: null,
        fechaHora: new Date().toISOString(),
        errores: [message],
      },
      status
    );
  }

  private static getErrorCodeFromStatus(status: number): string {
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

  static createValidationErrorResponse() {
    return {
      exito: false,
      mensaje: 'Datos de entrada inválidos',
      codigo: 'ERROR_VALIDACION',
      datos: null,
      fechaHora: new Date().toISOString(),
      errores: [
        'El documento debe contener entre 6 y 15 caracteres alfanuméricos',
        'El teléfono debe tener un formato válido (7-20 caracteres)',
      ],
    };
  }

  static createClientNotFoundErrorResponse() {
    return new HttpException(
      {
        exito: false,
        mensaje: 'Cliente no encontrado',
        codigo: 'CLIENTE_NO_ENCONTRADO',
        datos: null,
        fechaHora: new Date().toISOString(),
        errores: ['No se encontró un cliente con los datos proporcionados'],
      },
      404
    );
  }

  static createServiceUnavailableErrorResponse() {
    return new HttpException(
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

  // Create HTTP error responses
  static createHttpErrorResponse(status: number, data: any) {
    const error = new Error('HTTP Error');
    (error as any).response = {
      status,
      data,
    };
    return error;
  }

  static createNetworkError() {
    const error = new Error('Network Error');
    (error as any).code = 'ECONNREFUSED';
    return error;
  }

  static createTimeoutError() {
    const error = new Error('Request timeout');
    (error as any).code = 'ETIMEDOUT';
    return error;
  }

  // Create mock axios responses
  static createAxiosResponse(data: any, status: number = 200) {
    return {
      data,
      status,
      statusText: 'OK',
      headers: {},
      config: {
        headers: {},
        url: '',
        method: 'GET',
        timeout: 0,
        maxRedirects: 0,
        validateStatus: () => true,
      },
    } as any;
  }

  // Create mock request data
  static createMockRequestData() {
    return {
      headers: {
        'content-type': 'application/json',
        'user-agent': 'test-agent',
      },
      body: {},
      query: {},
      params: {},
    };
  }

  // Create mock response data
  static createMockResponseData() {
    return {
      status: 200,
      headers: {
        'content-type': 'application/json',
      },
      body: {},
    };
  }
}
