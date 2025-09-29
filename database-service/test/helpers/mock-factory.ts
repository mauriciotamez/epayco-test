import { mockEmailService } from '../setup';

export class MockFactory {
  static createMockClienteService() {
    return {
      registrarCliente: jest.fn(),
      buscarCliente: jest.fn(),
      buscarClientePorId: jest.fn(),
      actualizarSaldo: jest.fn(),
      getClientesCount: jest.fn().mockResolvedValue(0),
      getClientesWithBalance: jest.fn().mockResolvedValue(0),
    };
  }

  static createMockBilleteraService() {
    return {
      recargarBilletera: jest.fn(),
      iniciarCompra: jest.fn(),
      confirmarCompra: jest.fn(),
      consultarSaldo: jest.fn(),
      getTransactionStats: jest.fn().mockResolvedValue({
        totalTransactions: 0,
        completedTransactions: 0,
        totalVolume: 0,
      }),
      getActiveSessions: jest.fn().mockResolvedValue(0),
    };
  }

  static createMockEmailService() {
    return mockEmailService;
  }

  static createMockTransactionModel() {
    const mockModel = jest.fn().mockImplementation(data => ({
      ...data,
      _id: { toString: () => '507f1f77bcf86cd799439011' },
      save: jest.fn().mockImplementation(async _options => {
        const result = {
          ...data,
          _id: { toString: () => '507f1f77bcf86cd799439011' },
        };
        return result;
      }),
    })) as any;

    // Add static methods
    mockModel.findOne = jest.fn().mockReturnValue({
      sort: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue(null),
      }),
    });
    mockModel.find = jest.fn();
    mockModel.countDocuments = jest.fn();
    mockModel.aggregate = jest.fn();
    mockModel.create = jest.fn().mockImplementation(data => ({
      ...data,
      _id: { toString: () => '507f1f77bcf86cd799439011' },
      save: jest.fn().mockImplementation(async _options => {
        const result = {
          ...data,
          _id: { toString: () => '507f1f77bcf86cd799439011' },
        };
        return result;
      }),
    }));
    mockModel.findByIdAndUpdate = jest.fn();
    mockModel.updateOne = jest.fn();

    return mockModel;
  }

  static createMockSessionModel() {
    const mockModel = jest.fn().mockImplementation(data => {
      const now = new Date();
      return {
        ...data,
        _id: { toString: () => '507f1f77bcf86cd799439013' },
        idSesion: data.idSesion || 'uuid-v4-session-id',
        fechaCreacion: data.fechaCreacion || now,
        fechaExpiracion:
          data.fechaExpiracion || new Date(now.getTime() + 5 * 60 * 1000),
        save: jest.fn().mockImplementation(async () => {
          // Simulate pre-save hook behavior
          const now = new Date();
          const savedData = {
            ...data,
            _id: { toString: () => '507f1f77bcf86cd799439013' },
            idSesion: data.idSesion || 'uuid-v4-session-id',
            fechaCreacion: data.fechaCreacion || now,
            fechaExpiracion:
              data.fechaExpiracion || new Date(now.getTime() + 5 * 60 * 1000),
          };
          return savedData;
        }),
      };
    }) as any;

    // Add static methods
    mockModel.findOne = jest.fn().mockReturnValue({
      session: jest.fn().mockResolvedValue(null),
    });
    mockModel.find = jest.fn();
    mockModel.countDocuments = jest.fn();
    mockModel.create = jest.fn().mockImplementation(data => {
      const now = new Date();
      const sessionData = {
        ...data,
        _id: { toString: () => '507f1f77bcf86cd799439013' },
        idSesion: data.idSesion || 'uuid-v4-session-id',
        fechaCreacion: data.fechaCreacion || now,
        fechaExpiracion:
          data.fechaExpiracion || new Date(now.getTime() + 5 * 60 * 1000),
        save: jest.fn().mockImplementation(async () => {
          // Simulate pre-save hook behavior
          const now = new Date();
          const savedData = {
            ...data,
            _id: { toString: () => '507f1f77bcf86cd799439013' },
            idSesion: data.idSesion || 'uuid-v4-session-id',
            fechaCreacion: data.fechaCreacion || now,
            fechaExpiracion:
              data.fechaExpiracion || new Date(now.getTime() + 5 * 60 * 1000),
          };
          return savedData;
        }),
      };
      return sessionData;
    });
    mockModel.updateOne = jest.fn();

    return mockModel;
  }

  static createMockClienteModel() {
    const mockModel = jest.fn().mockImplementation(data => ({
      ...data,
      save: jest.fn().mockResolvedValue(data),
    })) as any;

    // Add static methods
    mockModel.findOne = jest.fn();
    mockModel.find = jest.fn();
    mockModel.findById = jest.fn();
    mockModel.findByIdAndUpdate = jest.fn();
    mockModel.countDocuments = jest.fn();
    mockModel.create = jest.fn();
    mockModel.aggregate = jest.fn();

    return mockModel;
  }

  static createMockConnection() {
    return {
      startSession: jest.fn().mockResolvedValue({
        withTransaction: jest.fn().mockImplementation(async callback => {
          return await callback();
        }),
        endSession: jest.fn(),
      }),
    };
  }

  // Create realistic mock responses
  static createSuccessfulRecargaResponse() {
    return {
      mensaje: 'Recarga exitosa',
      codigo: 'RECARGA_EXITOSA',
      datos: {
        transaccionId: '507f1f77bcf86cd799439011',
        valorRecargado: 50000,
        saldoAnterior: 25000,
        nuevoSaldo: 75000,
      },
    };
  }

  static createSuccessfulCompraResponse() {
    return {
      mensaje: 'Se ha enviado un correo con el código de confirmación',
      codigo: 'COMPRA_INICIADA',
      datos: {
        idSesion: 'uuid-v4-session-id',
        valor: 25000,
        descripcion: 'Compra en tienda online',
        expiraEn: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
      },
    };
  }

  static createSuccessfulConfirmacionResponse() {
    return {
      mensaje: 'Pago confirmado exitosamente',
      codigo: 'PAGO_CONFIRMADO',
      datos: {
        transaccionId: '507f1f77bcf86cd799439011',
        valor: 25000,
        saldoAnterior: 75000,
        nuevoSaldo: 50000,
        descripcion: 'Compra en tienda online',
      },
    };
  }

  static createSuccessfulSaldoResponse() {
    return {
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
    };
  }

  // Create error responses
  static createErrorResponse(codigo: string, mensaje: string) {
    return {
      mensaje,
      codigo,
      datos: null,
    };
  }

  // Create mock database documents
  static createMockClienteDocument(overrides: any = {}) {
    const { _id, ...restOverrides } = overrides;
    return {
      _id: _id || {
        toString: () => '507f1f77bcf86cd799439011',
      },
      documento: '12345678',
      nombres: 'Juan Carlos Pérez',
      email: 'juan.perez@test.com',
      telefono: '3001234567',
      saldo: 100000,
      fechaCreacion: new Date(),
      fechaActualizacion: new Date(),
      ...restOverrides,
    };
  }

  static createMockTransactionDocument(overrides: any = {}) {
    const { _id, clienteId, ...restOverrides } = overrides;
    return {
      _id: _id || {
        toString: () => '507f1f77bcf86cd799439012',
      },
      clienteId: clienteId || {
        toString: () => '507f1f77bcf86cd799439011',
      },
      documento: '12345678',
      tipo: 'RECARGA',
      valor: 50000,
      descripcion: 'Recarga de billetera',
      estado: 'COMPLETADA',
      saldoAnterior: 25000,
      saldoNuevo: 75000,
      hash: 'abc123def456',
      fechaCreacion: new Date(),
      fechaActualizacion: new Date(),
      ...restOverrides,
    };
  }

  static createMockSessionDocument(overrides: any = {}) {
    const now = new Date();
    const { _id, clienteId, ...restOverrides } = overrides;
    return {
      _id: _id || {
        toString: () => '507f1f77bcf86cd799439013',
      },
      idSesion: 'uuid-v4-session-id',
      clienteId: clienteId || {
        toString: () => '507f1f77bcf86cd799439011',
      },
      documento: '12345678',
      valor: 25000,
      descripcion: 'Compra en tienda online',
      tokenConfirmacion: '123456',
      estado: 'ACTIVA',
      intentosConfirmacion: 0,
      fechaCreacion: now,
      fechaExpiracion: new Date(now.getTime() + 5 * 60 * 1000),
      ...restOverrides,
    };
  }
}
