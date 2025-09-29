export class TestDataFactory {
  static createCliente(overrides: Partial<any> = {}) {
    return {
      documento: '12345678',
      nombres: 'Juan Carlos Pérez',
      email: 'juan.perez@test.com',
      telefono: '3001234567',
      ...overrides,
    };
  }

  static createRecarga(overrides: Partial<any> = {}) {
    return {
      documento: '12345678',
      telefono: '3001234567',
      valor: 50000,
      ...overrides,
    };
  }

  static createCompra(overrides: Partial<any> = {}) {
    return {
      documento: '12345678',
      telefono: '3001234567',
      valor: 25000,
      descripcion: 'Compra en tienda online',
      ...overrides,
    };
  }

  static createConfirmacion(overrides: Partial<any> = {}) {
    return {
      idSesion: 'uuid-v4-session-id',
      token: '123456',
      ...overrides,
    };
  }

  static createConsultaSaldo(overrides: Partial<any> = {}) {
    return {
      documento: '12345678',
      telefono: '3001234567',
      ...overrides,
    };
  }

  // Create multiple test clients for bulk operations
  static createMultipleClientes(count: number, overrides: Partial<any> = {}) {
    return Array.from({ length: count }, () => this.createCliente(overrides));
  }

  // Create test data for edge cases
  static createEdgeCaseData() {
    return {
      // Minimum valid values
      minValidCliente: this.createCliente({
        documento: '123456',
        nombres: 'AB', // Minimum 2 characters as per validation
        telefono: '3001234', // Minimum 7 characters
      }),

      // Maximum valid values
      maxValidCliente: this.createCliente({
        documento: '123456789012345', // Maximum 15 characters
        nombres: 'A'.repeat(100), // Maximum 100 characters
        telefono: '300' + '1'.repeat(17), // Maximum 20 characters
      }),

      // Invalid document formats
      invalidDocuments: [
        '12345', // Too short
        '1234567890123456', // Too long
        '12345-67', // Contains dash
        '12345 67', // Contains space
        'abc123', // Mixed case
      ],

      // Invalid phone formats
      invalidPhones: [
        '123456', // Too short
        '1234567890123456', // Too long
        'abc1234567', // Contains letters
        '123-456-789', // Wrong format
      ],

      // Invalid email formats
      invalidEmails: [
        'invalid-email',
        '@invalid.com',
        'invalid@',
        'invalid@.com',
        'invalid..email@test.com',
      ],
    };
  }

  // Create API request data
  static createApiRequest(
    method: 'GET' | 'POST',
    endpoint: string,
    data?: any
  ) {
    return {
      method,
      endpoint,
      data,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
    };
  }

  // Create test scenarios for different HTTP status codes
  static createHttpTestScenarios() {
    return {
      success: {
        status: 200,
        data: { exito: true, mensaje: 'Operación exitosa' },
      },
      clientError: {
        status: 400,
        data: { exito: false, codigo: 'ERROR_VALIDACION' },
      },
      notFound: {
        status: 404,
        data: { exito: false, codigo: 'CLIENTE_NO_ENCONTRADO' },
      },
      serverError: {
        status: 500,
        data: { exito: false, codigo: 'ERROR_SERVIDOR' },
      },
      serviceUnavailable: {
        status: 503,
        data: { exito: false, codigo: 'SERVICIO_NO_DISPONIBLE' },
      },
    };
  }
}
