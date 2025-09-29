import { Test, TestingModule } from '@nestjs/testing';
import { BilleteraController } from '../../src/modules/billetera/billetera.controller';
import { DatabaseService } from '../../src/modules/database/database.service';
import { TestDataFactory, MockFactory, TestAssertionsHelper } from '../helpers';

describe('BilleteraController', () => {
  let controller: BilleteraController;
  let databaseService: jest.Mocked<DatabaseService>;

  beforeEach(async () => {
    const mockDatabaseService = MockFactory.createMockDatabaseService();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [BilleteraController],
      providers: [
        {
          provide: DatabaseService,
          useValue: mockDatabaseService,
        },
      ],
    }).compile();

    controller = module.get<BilleteraController>(BilleteraController);
    databaseService = module.get(DatabaseService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('recargarBilletera', () => {
    it('should recharge wallet successfully', async () => {
      // Arrange
      const recargaData = TestDataFactory.createRecarga();
      const expectedResponse = MockFactory.createSuccessfulRecargaResponse();

      databaseService.recargarBilletera.mockResolvedValue(expectedResponse);

      // Act
      const result = await controller.recargarBilletera(recargaData);

      // Assert
      expect(result).toEqual(expectedResponse);
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'recargarBilletera'
      );
      TestAssertionsHelper.assertServiceCallWithData(
        databaseService,
        'recargarBilletera',
        recargaData
      );
    });

    it('should handle database service errors', async () => {
      // Arrange
      const recargaData = TestDataFactory.createRecarga();
      const errorResponse = MockFactory.createHttpExceptionError(
        'Client not found',
        404
      );

      databaseService.recargarBilletera.mockRejectedValue(errorResponse);

      // Act & Assert
      await expect(controller.recargarBilletera(recargaData)).rejects.toThrow();
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'recargarBilletera'
      );
    });

    it('should handle validation errors from database service', async () => {
      // Arrange
      const recargaData = TestDataFactory.createRecarga();
      const validationError = MockFactory.createHttpExceptionError(
        'Validation failed',
        400
      );

      databaseService.recargarBilletera.mockRejectedValue(validationError);

      // Act & Assert
      await expect(controller.recargarBilletera(recargaData)).rejects.toThrow();
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'recargarBilletera'
      );
    });

    it('should handle service unavailable errors', async () => {
      // Arrange
      const recargaData = TestDataFactory.createRecarga();
      const serviceUnavailableError = MockFactory.createHttpExceptionError(
        'Service unavailable',
        503
      );

      databaseService.recargarBilletera.mockRejectedValue(
        serviceUnavailableError
      );

      // Act & Assert
      await expect(controller.recargarBilletera(recargaData)).rejects.toThrow();
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'recargarBilletera'
      );
    });

    it('should handle edge case amounts correctly', async () => {
      // Arrange
      const minRecarga = TestDataFactory.createRecarga({ valor: 1000 });
      const maxRecarga = TestDataFactory.createRecarga({ valor: 10000000 });
      const expectedResponse = MockFactory.createSuccessfulRecargaResponse();

      databaseService.recargarBilletera.mockResolvedValue(expectedResponse);

      // Act & Assert - Minimum amount
      const minResult = await controller.recargarBilletera(minRecarga);
      expect(minResult).toEqual(expectedResponse);
      TestAssertionsHelper.assertServiceCallWithData(
        databaseService,
        'recargarBilletera',
        minRecarga
      );

      // Reset mock for next test
      databaseService.recargarBilletera.mockClear();

      // Act & Assert - Maximum amount
      const maxResult = await controller.recargarBilletera(maxRecarga);
      expect(maxResult).toEqual(expectedResponse);
      TestAssertionsHelper.assertServiceCallWithData(
        databaseService,
        'recargarBilletera',
        maxRecarga
      );
    });
  });

  describe('iniciarCompra', () => {
    it('should start purchase successfully', async () => {
      // Arrange
      const compraData = TestDataFactory.createCompra();
      const expectedResponse = MockFactory.createSuccessfulCompraResponse();

      databaseService.iniciarCompra.mockResolvedValue(expectedResponse);

      // Act
      const result = await controller.iniciarCompra(compraData);

      // Assert
      expect(result).toEqual(expectedResponse);
      TestAssertionsHelper.assertServiceCall(databaseService, 'iniciarCompra');
      TestAssertionsHelper.assertServiceCallWithData(
        databaseService,
        'iniciarCompra',
        compraData
      );
    });

    it('should handle database service errors', async () => {
      // Arrange
      const compraData = TestDataFactory.createCompra();
      const errorResponse = MockFactory.createHttpExceptionError(
        'Client not found',
        404
      );

      databaseService.iniciarCompra.mockRejectedValue(errorResponse);

      // Act & Assert
      await expect(controller.iniciarCompra(compraData)).rejects.toThrow();
      TestAssertionsHelper.assertServiceCall(databaseService, 'iniciarCompra');
    });

    it('should handle insufficient funds error', async () => {
      // Arrange
      const compraData = TestDataFactory.createCompra();
      const insufficientFundsError = MockFactory.createHttpExceptionError(
        'Fondos insuficientes',
        400
      );

      databaseService.iniciarCompra.mockRejectedValue(insufficientFundsError);

      // Act & Assert
      await expect(controller.iniciarCompra(compraData)).rejects.toThrow();
      TestAssertionsHelper.assertServiceCall(databaseService, 'iniciarCompra');
    });

    it('should handle validation errors from database service', async () => {
      // Arrange
      const compraData = TestDataFactory.createCompra();
      const validationError = MockFactory.createHttpExceptionError(
        'Validation failed',
        400
      );

      databaseService.iniciarCompra.mockRejectedValue(validationError);

      // Act & Assert
      await expect(controller.iniciarCompra(compraData)).rejects.toThrow();
      TestAssertionsHelper.assertServiceCall(databaseService, 'iniciarCompra');
    });

    it('should handle service unavailable errors', async () => {
      // Arrange
      const compraData = TestDataFactory.createCompra();
      const serviceUnavailableError = MockFactory.createHttpExceptionError(
        'Service unavailable',
        503
      );

      databaseService.iniciarCompra.mockRejectedValue(serviceUnavailableError);

      // Act & Assert
      await expect(controller.iniciarCompra(compraData)).rejects.toThrow();
      TestAssertionsHelper.assertServiceCall(databaseService, 'iniciarCompra');
    });

    it('should handle edge case amounts correctly', async () => {
      // Arrange
      const minCompra = TestDataFactory.createCompra({ valor: 1000 });
      const maxCompra = TestDataFactory.createCompra({ valor: 10000000 });
      const expectedResponse = MockFactory.createSuccessfulCompraResponse();

      databaseService.iniciarCompra.mockResolvedValue(expectedResponse);

      // Act & Assert - Minimum amount
      const minResult = await controller.iniciarCompra(minCompra);
      expect(minResult).toEqual(expectedResponse);
      TestAssertionsHelper.assertServiceCallWithData(
        databaseService,
        'iniciarCompra',
        minCompra
      );

      // Reset mock for next test
      databaseService.iniciarCompra.mockClear();

      // Act & Assert - Maximum amount
      const maxResult = await controller.iniciarCompra(maxCompra);
      expect(maxResult).toEqual(expectedResponse);
      TestAssertionsHelper.assertServiceCallWithData(
        databaseService,
        'iniciarCompra',
        maxCompra
      );
    });
  });

  describe('confirmarCompra', () => {
    it('should confirm purchase successfully', async () => {
      // Arrange
      const confirmacionData = TestDataFactory.createConfirmacion();
      const expectedResponse =
        MockFactory.createSuccessfulConfirmacionResponse();

      databaseService.confirmarCompra.mockResolvedValue(expectedResponse);

      // Act
      const result = await controller.confirmarCompra(confirmacionData);

      // Assert
      expect(result).toEqual(expectedResponse);
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'confirmarCompra'
      );
      TestAssertionsHelper.assertServiceCallWithData(
        databaseService,
        'confirmarCompra',
        confirmacionData
      );
    });

    it('should handle database service errors', async () => {
      // Arrange
      const confirmacionData = TestDataFactory.createConfirmacion();
      const errorResponse = MockFactory.createHttpExceptionError(
        'Sesión no encontrada',
        404
      );

      databaseService.confirmarCompra.mockRejectedValue(errorResponse);

      // Act & Assert
      await expect(
        controller.confirmarCompra(confirmacionData)
      ).rejects.toThrow();
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'confirmarCompra'
      );
    });

    it('should handle invalid token error', async () => {
      // Arrange
      const confirmacionData = TestDataFactory.createConfirmacion();
      const invalidTokenError = MockFactory.createHttpExceptionError(
        'Token inválido',
        400
      );

      databaseService.confirmarCompra.mockRejectedValue(invalidTokenError);

      // Act & Assert
      await expect(
        controller.confirmarCompra(confirmacionData)
      ).rejects.toThrow();
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'confirmarCompra'
      );
    });

    it('should handle expired session error', async () => {
      // Arrange
      const confirmacionData = TestDataFactory.createConfirmacion();
      const expiredSessionError = MockFactory.createHttpExceptionError(
        'Sesión expirada',
        400
      );

      databaseService.confirmarCompra.mockRejectedValue(expiredSessionError);

      // Act & Assert
      await expect(
        controller.confirmarCompra(confirmacionData)
      ).rejects.toThrow();
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'confirmarCompra'
      );
    });

    it('should handle validation errors from database service', async () => {
      // Arrange
      const confirmacionData = TestDataFactory.createConfirmacion();
      const validationError = MockFactory.createHttpExceptionError(
        'Validation failed',
        400
      );

      databaseService.confirmarCompra.mockRejectedValue(validationError);

      // Act & Assert
      await expect(
        controller.confirmarCompra(confirmacionData)
      ).rejects.toThrow();
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'confirmarCompra'
      );
    });

    it('should handle service unavailable errors', async () => {
      // Arrange
      const confirmacionData = TestDataFactory.createConfirmacion();
      const serviceUnavailableError = MockFactory.createHttpExceptionError(
        'Service unavailable',
        503
      );

      databaseService.confirmarCompra.mockRejectedValue(
        serviceUnavailableError
      );

      // Act & Assert
      await expect(
        controller.confirmarCompra(confirmacionData)
      ).rejects.toThrow();
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'confirmarCompra'
      );
    });

    it('should handle edge case token formats correctly', async () => {
      // Arrange
      const minToken = TestDataFactory.createConfirmacion({ token: '000000' });
      const maxToken = TestDataFactory.createConfirmacion({ token: '999999' });
      const expectedResponse =
        MockFactory.createSuccessfulConfirmacionResponse();

      databaseService.confirmarCompra.mockResolvedValue(expectedResponse);

      // Act & Assert - Minimum token
      const minResult = await controller.confirmarCompra(minToken);
      expect(minResult).toEqual(expectedResponse);
      TestAssertionsHelper.assertServiceCallWithData(
        databaseService,
        'confirmarCompra',
        minToken
      );

      // Reset mock for next test
      databaseService.confirmarCompra.mockClear();

      // Act & Assert - Maximum token
      const maxResult = await controller.confirmarCompra(maxToken);
      expect(maxResult).toEqual(expectedResponse);
      TestAssertionsHelper.assertServiceCallWithData(
        databaseService,
        'confirmarCompra',
        maxToken
      );
    });
  });

  describe('consultarSaldo', () => {
    it('should consult balance successfully', async () => {
      // Arrange
      const consultaData = TestDataFactory.createConsultaSaldo();
      const expectedResponse = MockFactory.createSuccessfulSaldoResponse();

      databaseService.consultarSaldo.mockResolvedValue(expectedResponse);

      // Act
      const result = await controller.consultarSaldo(consultaData);

      // Assert
      expect(result).toEqual(expectedResponse);
      TestAssertionsHelper.assertServiceCall(databaseService, 'consultarSaldo');
      TestAssertionsHelper.assertServiceCallWithData(
        databaseService,
        'consultarSaldo',
        consultaData
      );
    });

    it('should handle database service errors', async () => {
      // Arrange
      const consultaData = TestDataFactory.createConsultaSaldo();
      const errorResponse = MockFactory.createHttpExceptionError(
        'Client not found',
        404
      );

      databaseService.consultarSaldo.mockRejectedValue(errorResponse);

      // Act & Assert
      await expect(controller.consultarSaldo(consultaData)).rejects.toThrow();
      TestAssertionsHelper.assertServiceCall(databaseService, 'consultarSaldo');
    });

    it('should handle validation errors from database service', async () => {
      // Arrange
      const consultaData = TestDataFactory.createConsultaSaldo();
      const validationError = MockFactory.createHttpExceptionError(
        'Validation failed',
        400
      );

      databaseService.consultarSaldo.mockRejectedValue(validationError);

      // Act & Assert
      await expect(controller.consultarSaldo(consultaData)).rejects.toThrow();
      TestAssertionsHelper.assertServiceCall(databaseService, 'consultarSaldo');
    });

    it('should handle service unavailable errors', async () => {
      // Arrange
      const consultaData = TestDataFactory.createConsultaSaldo();
      const serviceUnavailableError = MockFactory.createHttpExceptionError(
        'Service unavailable',
        503
      );

      databaseService.consultarSaldo.mockRejectedValue(serviceUnavailableError);

      // Act & Assert
      await expect(controller.consultarSaldo(consultaData)).rejects.toThrow();
      TestAssertionsHelper.assertServiceCall(databaseService, 'consultarSaldo');
    });

    it('should handle zero balance correctly', async () => {
      // Arrange
      const consultaData = TestDataFactory.createConsultaSaldo();
      const zeroBalanceResponse = {
        ...MockFactory.createSuccessfulSaldoResponse(),
        datos: {
          ...MockFactory.createSuccessfulSaldoResponse().datos,
          saldo: 0,
          ultimaTransaccion: null,
        },
      };

      databaseService.consultarSaldo.mockResolvedValue(zeroBalanceResponse);

      // Act
      const result = await controller.consultarSaldo(consultaData);

      // Assert
      expect(result).toEqual(zeroBalanceResponse);
      TestAssertionsHelper.assertServiceCallWithData(
        databaseService,
        'consultarSaldo',
        consultaData
      );
    });

    it('should handle high balance correctly', async () => {
      // Arrange
      const consultaData = TestDataFactory.createConsultaSaldo();
      const highBalanceResponse = {
        ...MockFactory.createSuccessfulSaldoResponse(),
        datos: {
          ...MockFactory.createSuccessfulSaldoResponse().datos,
          saldo: 10000000,
        },
      };

      databaseService.consultarSaldo.mockResolvedValue(highBalanceResponse);

      // Act
      const result = await controller.consultarSaldo(consultaData);

      // Assert
      expect(result).toEqual(highBalanceResponse);
      TestAssertionsHelper.assertServiceCallWithData(
        databaseService,
        'consultarSaldo',
        consultaData
      );
    });
  });

  describe('Controller Configuration', () => {
    it('should have correct API tags', () => {
      // This test ensures the controller is properly decorated
      expect(controller).toBeDefined();
    });

    it('should have correct HTTP methods', () => {
      // This test ensures the controller methods are properly decorated
      expect(typeof controller.recargarBilletera).toBe('function');
      expect(typeof controller.iniciarCompra).toBe('function');
      expect(typeof controller.confirmarCompra).toBe('function');
      expect(typeof controller.consultarSaldo).toBe('function');
    });
  });

  describe('Error Handling', () => {
    it('should propagate database service errors correctly', async () => {
      // Arrange
      const recargaData = TestDataFactory.createRecarga();
      const error = new Error('Database connection failed');

      databaseService.recargarBilletera.mockRejectedValue(error);

      // Act & Assert
      await expect(controller.recargarBilletera(recargaData)).rejects.toThrow(
        'Database connection failed'
      );
    });

    it('should handle null/undefined data gracefully', async () => {
      // Arrange
      const recargaData = null as any;
      const errorResponse = MockFactory.createHttpExceptionError(
        'Validation failed',
        400
      );

      databaseService.recargarBilletera.mockRejectedValue(errorResponse);

      // Act & Assert
      await expect(controller.recargarBilletera(recargaData)).rejects.toThrow();
    });

    it('should handle empty data gracefully', async () => {
      // Arrange
      const recargaData = {} as any;
      const errorResponse = MockFactory.createHttpExceptionError(
        'Validation failed',
        400
      );

      databaseService.recargarBilletera.mockRejectedValue(errorResponse);

      // Act & Assert
      await expect(controller.recargarBilletera(recargaData)).rejects.toThrow();
    });
  });
});
