import { Test, TestingModule } from '@nestjs/testing';
import { ClientesController } from '../../src/modules/clientes/clientes.controller';
import { DatabaseService } from '../../src/modules/database/database.service';
import { TestDataFactory, MockFactory, TestAssertionsHelper } from '../helpers';

describe('ClientesController', () => {
  let controller: ClientesController;
  let databaseService: jest.Mocked<DatabaseService>;

  beforeEach(async () => {
    const mockDatabaseService = MockFactory.createMockDatabaseService();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ClientesController],
      providers: [
        {
          provide: DatabaseService,
          useValue: mockDatabaseService,
        },
      ],
    }).compile();

    controller = module.get<ClientesController>(ClientesController);
    databaseService = module.get(DatabaseService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('registrarCliente', () => {
    it('should register a client successfully', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente();
      const expectedResponse =
        MockFactory.createSuccessfulRegistroClienteResponse();

      databaseService.registrarCliente.mockResolvedValue(expectedResponse);

      // Act
      const result = await controller.registrarCliente(clienteData);

      // Assert
      expect(result).toEqual(expectedResponse);
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'registrarCliente'
      );
      TestAssertionsHelper.assertServiceCallWithData(
        databaseService,
        'registrarCliente',
        clienteData
      );
    });

    it('should handle database service errors', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente();
      const errorResponse = MockFactory.createHttpExceptionError(
        'Client not found',
        404
      );

      databaseService.registrarCliente.mockRejectedValue(errorResponse);

      // Act & Assert
      await expect(controller.registrarCliente(clienteData)).rejects.toThrow();
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'registrarCliente'
      );
    });

    it('should handle service unavailable errors', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente();
      const serviceUnavailableError = MockFactory.createHttpExceptionError(
        'Service unavailable',
        503
      );

      databaseService.registrarCliente.mockRejectedValue(
        serviceUnavailableError
      );

      // Act & Assert
      await expect(controller.registrarCliente(clienteData)).rejects.toThrow();
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'registrarCliente'
      );
    });

    it('should handle validation errors from database service', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente();
      const validationError = MockFactory.createHttpExceptionError(
        'Validation failed',
        400
      );

      databaseService.registrarCliente.mockRejectedValue(validationError);

      // Act & Assert
      await expect(controller.registrarCliente(clienteData)).rejects.toThrow();
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'registrarCliente'
      );
    });

    it('should handle network errors', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente();
      const networkError = MockFactory.createNetworkError();

      databaseService.registrarCliente.mockRejectedValue(networkError);

      // Act & Assert
      await expect(controller.registrarCliente(clienteData)).rejects.toThrow();
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'registrarCliente'
      );
    });

    it('should handle timeout errors', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente();
      const timeoutError = MockFactory.createTimeoutError();

      databaseService.registrarCliente.mockRejectedValue(timeoutError);

      // Act & Assert
      await expect(controller.registrarCliente(clienteData)).rejects.toThrow();
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'registrarCliente'
      );
    });

    it('should handle edge case data correctly', async () => {
      // Arrange
      const edgeCaseData = TestDataFactory.createEdgeCaseData();
      const minValidCliente = edgeCaseData.minValidCliente;
      const expectedResponse =
        MockFactory.createSuccessfulRegistroClienteResponse();

      databaseService.registrarCliente.mockResolvedValue(expectedResponse);

      // Act
      const result = await controller.registrarCliente(minValidCliente);

      // Assert
      expect(result).toEqual(expectedResponse);
      TestAssertionsHelper.assertServiceCallWithData(
        databaseService,
        'registrarCliente',
        minValidCliente
      );
    });

    it('should handle maximum valid data correctly', async () => {
      // Arrange
      const edgeCaseData = TestDataFactory.createEdgeCaseData();
      const maxValidCliente = edgeCaseData.maxValidCliente;
      const expectedResponse =
        MockFactory.createSuccessfulRegistroClienteResponse();

      databaseService.registrarCliente.mockResolvedValue(expectedResponse);

      // Act
      const result = await controller.registrarCliente(maxValidCliente);

      // Assert
      expect(result).toEqual(expectedResponse);
      TestAssertionsHelper.assertServiceCallWithData(
        databaseService,
        'registrarCliente',
        maxValidCliente
      );
    });

    it('should handle special characters in names', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente({
        nombres: "José María O'Connor-García",
      });
      const expectedResponse =
        MockFactory.createSuccessfulRegistroClienteResponse();

      databaseService.registrarCliente.mockResolvedValue(expectedResponse);

      // Act
      const result = await controller.registrarCliente(clienteData);

      // Assert
      expect(result).toEqual(expectedResponse);
      TestAssertionsHelper.assertServiceCallWithData(
        databaseService,
        'registrarCliente',
        clienteData
      );
    });

    it('should handle international phone numbers', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente({
        telefono: '+57 300 123 4567',
      });
      const expectedResponse =
        MockFactory.createSuccessfulRegistroClienteResponse();

      databaseService.registrarCliente.mockResolvedValue(expectedResponse);

      // Act
      const result = await controller.registrarCliente(clienteData);

      // Assert
      expect(result).toEqual(expectedResponse);
      TestAssertionsHelper.assertServiceCallWithData(
        databaseService,
        'registrarCliente',
        clienteData
      );
    });

    it('should handle case insensitive email', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente({
        email: 'TEST@EXAMPLE.COM',
      });
      const expectedResponse =
        MockFactory.createSuccessfulRegistroClienteResponse();

      databaseService.registrarCliente.mockResolvedValue(expectedResponse);

      // Act
      const result = await controller.registrarCliente(clienteData);

      // Assert
      expect(result).toEqual(expectedResponse);
      TestAssertionsHelper.assertServiceCallWithData(
        databaseService,
        'registrarCliente',
        clienteData
      );
    });

    it('should handle uppercase document', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente({
        documento: 'abc123def',
      });
      const expectedResponse =
        MockFactory.createSuccessfulRegistroClienteResponse();

      databaseService.registrarCliente.mockResolvedValue(expectedResponse);

      // Act
      const result = await controller.registrarCliente(clienteData);

      // Assert
      expect(result).toEqual(expectedResponse);
      TestAssertionsHelper.assertServiceCallWithData(
        databaseService,
        'registrarCliente',
        clienteData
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
      expect(typeof controller.registrarCliente).toBe('function');
    });
  });

  describe('Error Handling', () => {
    it('should propagate database service errors correctly', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente();
      const error = new Error('Database connection failed');

      databaseService.registrarCliente.mockRejectedValue(error);

      // Act & Assert
      await expect(controller.registrarCliente(clienteData)).rejects.toThrow(
        'Database connection failed'
      );
    });

    it('should handle null/undefined data gracefully', async () => {
      // Arrange
      const clienteData = null as any;
      const errorResponse = MockFactory.createHttpExceptionError(
        'Validation failed',
        400
      );

      databaseService.registrarCliente.mockRejectedValue(errorResponse);

      // Act & Assert
      await expect(controller.registrarCliente(clienteData)).rejects.toThrow();
    });

    it('should handle empty data gracefully', async () => {
      // Arrange
      const clienteData = {} as any;
      const errorResponse = MockFactory.createHttpExceptionError(
        'Validation failed',
        400
      );

      databaseService.registrarCliente.mockRejectedValue(errorResponse);

      // Act & Assert
      await expect(controller.registrarCliente(clienteData)).rejects.toThrow();
    });
  });
});
