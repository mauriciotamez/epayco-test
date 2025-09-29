import { Test, TestingModule } from '@nestjs/testing';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { of, throwError } from 'rxjs';
import { DatabaseService } from '../../src/modules/database/database.service';
import { TestDataFactory, MockFactory, TestAssertionsHelper } from '../helpers';

describe('DatabaseService', () => {
  let service: DatabaseService;
  let httpService: jest.Mocked<HttpService>;
  let configService: jest.Mocked<ConfigService>;

  beforeEach(async () => {
    const mockHttpService = {
      get: jest.fn(),
      post: jest.fn(),
      put: jest.fn(),
      delete: jest.fn(),
    };

    const mockConfigService = MockFactory.createMockConfigService();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DatabaseService,
        {
          provide: HttpService,
          useValue: mockHttpService,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    service = module.get<DatabaseService>(DatabaseService);
    httpService = module.get(HttpService);
    configService = module.get(ConfigService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('makeRequest', () => {
    it('should make successful GET request', async () => {
      // Arrange
      const expectedResponse = MockFactory.createAxiosResponse({
        success: true,
      });
      httpService.get.mockReturnValue(of(expectedResponse));

      // Act
      const result = await service['makeRequest']('GET', '/test-endpoint');

      // Assert
      expect(result).toEqual(expectedResponse.data);
      TestAssertionsHelper.assertHttpRequest(
        httpService,
        'get',
        'http://localhost:3000/test-endpoint'
      );
    });

    it('should make successful POST request with data', async () => {
      // Arrange
      const requestData = TestDataFactory.createCliente();
      const expectedResponse = MockFactory.createAxiosResponse({
        success: true,
      });
      httpService.post.mockReturnValue(of(expectedResponse));

      // Act
      const result = await service['makeRequest'](
        'POST',
        '/test-endpoint',
        requestData
      );

      // Assert
      expect(result).toEqual(expectedResponse.data);
      TestAssertionsHelper.assertHttpRequest(
        httpService,
        'post',
        'http://localhost:3000/test-endpoint',
        requestData
      );
    });

    it('should make successful PUT request with data', async () => {
      // Arrange
      const requestData = TestDataFactory.createCliente();
      const expectedResponse = MockFactory.createAxiosResponse({
        success: true,
      });
      httpService.put.mockReturnValue(of(expectedResponse));

      // Act
      const result = await service['makeRequest'](
        'PUT',
        '/test-endpoint',
        requestData
      );

      // Assert
      expect(result).toEqual(expectedResponse.data);
      TestAssertionsHelper.assertHttpRequest(
        httpService,
        'put',
        'http://localhost:3000/test-endpoint',
        requestData
      );
    });

    it('should make successful DELETE request', async () => {
      // Arrange
      const expectedResponse = MockFactory.createAxiosResponse({
        success: true,
      });
      httpService.delete.mockReturnValue(of(expectedResponse));

      // Act
      const result = await service['makeRequest']('DELETE', '/test-endpoint');

      // Assert
      expect(result).toEqual(expectedResponse.data);
      TestAssertionsHelper.assertHttpRequest(
        httpService,
        'delete',
        'http://localhost:3000/test-endpoint'
      );
    });

    it('should handle client errors (4xx) without retry', async () => {
      // Arrange
      const clientError = MockFactory.createHttpErrorResponse(400, {
        error: 'Bad Request',
      });
      httpService.get.mockReturnValue(throwError(() => clientError));

      // Act & Assert
      await expect(
        service['makeRequest']('GET', '/test-endpoint')
      ).rejects.toThrow();
      expect(httpService.get).toHaveBeenCalledTimes(1); // Should not retry
    });

    it('should handle server errors (5xx) with retry', async () => {
      // Arrange
      const serverError = MockFactory.createHttpErrorResponse(500, {
        error: 'Internal Server Error',
      });
      const successResponse = MockFactory.createAxiosResponse({
        success: true,
      });

      httpService.get
        .mockReturnValueOnce(throwError(() => serverError))
        .mockReturnValueOnce(of(successResponse));

      // Act
      const result = await service['makeRequest']('GET', '/test-endpoint');

      // Assert
      expect(result).toEqual(successResponse.data);
      expect(httpService.get).toHaveBeenCalledTimes(2); // Should retry once
    });

    it('should handle network errors with retry', async () => {
      // Arrange
      const networkError = MockFactory.createNetworkError();
      const successResponse = MockFactory.createAxiosResponse({
        success: true,
      });

      httpService.get
        .mockReturnValueOnce(throwError(() => networkError))
        .mockReturnValueOnce(of(successResponse));

      // Act
      const result = await service['makeRequest']('GET', '/test-endpoint');

      // Assert
      expect(result).toEqual(successResponse.data);
      expect(httpService.get).toHaveBeenCalledTimes(2); // Should retry once
    });

    it('should handle timeout errors with retry', async () => {
      // Arrange
      const timeoutError = MockFactory.createTimeoutError();
      const successResponse = MockFactory.createAxiosResponse({
        success: true,
      });

      httpService.get
        .mockReturnValueOnce(throwError(() => timeoutError))
        .mockReturnValueOnce(of(successResponse));

      // Act
      const result = await service['makeRequest']('GET', '/test-endpoint');

      // Assert
      expect(result).toEqual(successResponse.data);
      expect(httpService.get).toHaveBeenCalledTimes(2); // Should retry once
    });

    it('should fail after maximum retries', async () => {
      // Arrange
      const serverError = MockFactory.createHttpErrorResponse(500, {
        error: 'Internal Server Error',
      });
      httpService.get.mockReturnValue(throwError(() => serverError));

      // Act & Assert
      await expect(
        service['makeRequest']('GET', '/test-endpoint')
      ).rejects.toThrow();
      expect(httpService.get).toHaveBeenCalledTimes(3); // Should retry 2 times (total 3 attempts)
    });

    it('should use correct timeout configuration', async () => {
      // Arrange
      const expectedResponse = MockFactory.createAxiosResponse({
        success: true,
      });
      httpService.get.mockReturnValue(of(expectedResponse));

      // Act
      await service['makeRequest']('GET', '/test-endpoint');

      // Assert
      expect(httpService.get).toHaveBeenCalledWith(
        'http://localhost:3000/test-endpoint',
        { headers: {}, timeout: 5000 }
      );
    });

    it('should handle different HTTP methods correctly', async () => {
      // Arrange
      const requestData = TestDataFactory.createCliente();
      const expectedResponse = MockFactory.createAxiosResponse({
        success: true,
      });

      httpService.get.mockReturnValue(of(expectedResponse));
      httpService.post.mockReturnValue(of(expectedResponse));
      httpService.put.mockReturnValue(of(expectedResponse));
      httpService.delete.mockReturnValue(of(expectedResponse));

      // Act & Assert - GET
      await service['makeRequest']('GET', '/test-endpoint');
      expect(httpService.get).toHaveBeenCalledWith(
        'http://localhost:3000/test-endpoint',
        { headers: {}, timeout: 5000 }
      );

      // Act & Assert - POST
      await service['makeRequest']('POST', '/test-endpoint', requestData);
      expect(httpService.post).toHaveBeenCalledWith(
        'http://localhost:3000/test-endpoint',
        requestData,
        { headers: {}, timeout: 5000 }
      );

      // Act & Assert - PUT
      await service['makeRequest']('PUT', '/test-endpoint', requestData);
      expect(httpService.put).toHaveBeenCalledWith(
        'http://localhost:3000/test-endpoint',
        requestData,
        { headers: {}, timeout: 5000 }
      );

      // Act & Assert - DELETE
      await service['makeRequest']('DELETE', '/test-endpoint');
      expect(httpService.delete).toHaveBeenCalledWith(
        'http://localhost:3000/test-endpoint',
        { headers: {}, timeout: 5000 }
      );
    });
  });

  describe('registrarCliente', () => {
    it('should register client successfully', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente();
      const expectedResponse =
        MockFactory.createSuccessfulRegistroClienteResponse();
      const axiosResponse = MockFactory.createAxiosResponse(expectedResponse);

      httpService.post.mockReturnValue(of(axiosResponse));

      // Act
      const result = await service.registrarCliente(clienteData);

      // Assert
      expect(result).toEqual(expectedResponse);
      TestAssertionsHelper.assertHttpRequest(
        httpService,
        'post',
        'http://localhost:3000/api/registrocliente',
        clienteData
      );
    });

    it('should handle registration errors', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente();
      const errorResponse = MockFactory.createClientNotFoundErrorResponse();
      const axiosError = MockFactory.createHttpErrorResponse(
        409,
        errorResponse
      );

      httpService.post.mockReturnValue(throwError(() => axiosError));

      // Act & Assert
      await expect(service.registrarCliente(clienteData)).rejects.toThrow();
    });
  });

  describe('recargarBilletera', () => {
    it('should recharge wallet successfully', async () => {
      // Arrange
      const recargaData = TestDataFactory.createRecarga();
      const expectedResponse = MockFactory.createSuccessfulRecargaResponse();
      const axiosResponse = MockFactory.createAxiosResponse(expectedResponse);

      httpService.post.mockReturnValue(of(axiosResponse));

      // Act
      const result = await service.recargarBilletera(recargaData);

      // Assert
      expect(result).toEqual(expectedResponse);
      TestAssertionsHelper.assertHttpRequest(
        httpService,
        'post',
        'http://localhost:3000/api/billetera/recarga',
        recargaData
      );
    });

    it('should handle recharge errors', async () => {
      // Arrange
      const recargaData = TestDataFactory.createRecarga();
      const errorResponse = MockFactory.createClientNotFoundErrorResponse();
      const axiosError = MockFactory.createHttpErrorResponse(
        404,
        errorResponse
      );

      httpService.post.mockReturnValue(throwError(() => axiosError));

      // Act & Assert
      await expect(service.recargarBilletera(recargaData)).rejects.toThrow();
    });
  });

  describe('iniciarCompra', () => {
    it('should start purchase successfully', async () => {
      // Arrange
      const compraData = TestDataFactory.createCompra();
      const expectedResponse = MockFactory.createSuccessfulCompraResponse();
      const axiosResponse = MockFactory.createAxiosResponse(expectedResponse);

      httpService.post.mockReturnValue(of(axiosResponse));

      // Act
      const result = await service.iniciarCompra(compraData);

      // Assert
      expect(result).toEqual(expectedResponse);
      TestAssertionsHelper.assertHttpRequest(
        httpService,
        'post',
        'http://localhost:3000/api/billetera/compra',
        compraData
      );
    });

    it('should handle purchase errors', async () => {
      // Arrange
      const compraData = TestDataFactory.createCompra();
      const errorResponse = MockFactory.createErrorResponse(
        'FONDOS_INSUFICIENTES',
        'Fondos insuficientes'
      );
      const axiosError = MockFactory.createHttpErrorResponse(
        400,
        errorResponse
      );

      httpService.post.mockReturnValue(throwError(() => axiosError));

      // Act & Assert
      await expect(service.iniciarCompra(compraData)).rejects.toThrow();
    });
  });

  describe('confirmarCompra', () => {
    it('should confirm purchase successfully', async () => {
      // Arrange
      const confirmacionData = TestDataFactory.createConfirmacion();
      const expectedResponse =
        MockFactory.createSuccessfulConfirmacionResponse();
      const axiosResponse = MockFactory.createAxiosResponse(expectedResponse);

      httpService.post.mockReturnValue(of(axiosResponse));

      // Act
      const result = await service.confirmarCompra(confirmacionData);

      // Assert
      expect(result).toEqual(expectedResponse);
      TestAssertionsHelper.assertHttpRequest(
        httpService,
        'post',
        'http://localhost:3000/api/billetera/confirmar-compra',
        confirmacionData
      );
    });

    it('should handle confirmation errors', async () => {
      // Arrange
      const confirmacionData = TestDataFactory.createConfirmacion();
      const errorResponse = MockFactory.createErrorResponse(
        'TOKEN_INVALIDO',
        'Token inválido'
      );
      const axiosError = MockFactory.createHttpErrorResponse(
        400,
        errorResponse
      );

      httpService.post.mockReturnValue(throwError(() => axiosError));

      // Act & Assert
      await expect(service.confirmarCompra(confirmacionData)).rejects.toThrow();
    });
  });

  describe('consultarSaldo', () => {
    it('should consult balance successfully', async () => {
      // Arrange
      const consultaData = TestDataFactory.createConsultaSaldo();
      const expectedResponse = MockFactory.createSuccessfulSaldoResponse();
      const axiosResponse = MockFactory.createAxiosResponse(expectedResponse);

      httpService.get.mockReturnValue(of(axiosResponse));

      // Act
      const result = await service.consultarSaldo(consultaData);

      // Assert
      expect(result).toEqual(expectedResponse);
      const expectedUrl = `http://localhost:3000/api/billetera/saldo?${new URLSearchParams(consultaData).toString()}`;
      TestAssertionsHelper.assertHttpRequest(httpService, 'get', expectedUrl);
    });

    it('should handle balance query errors', async () => {
      // Arrange
      const consultaData = TestDataFactory.createConsultaSaldo();
      const errorResponse = MockFactory.createClientNotFoundErrorResponse();
      const axiosError = MockFactory.createHttpErrorResponse(
        404,
        errorResponse
      );

      httpService.get.mockReturnValue(throwError(() => axiosError));

      // Act & Assert
      await expect(service.consultarSaldo(consultaData)).rejects.toThrow();
    });

    it('should handle query parameters correctly', async () => {
      // Arrange
      const consultaData = { documento: '12345678', telefono: '3001234567' };
      const expectedResponse = MockFactory.createSuccessfulSaldoResponse();
      const axiosResponse = MockFactory.createAxiosResponse(expectedResponse);

      httpService.get.mockReturnValue(of(axiosResponse));

      // Act
      await service.consultarSaldo(consultaData);

      // Assert
      const expectedUrl =
        'http://localhost:3000/api/billetera/saldo?documento=12345678&telefono=3001234567';
      expect(httpService.get).toHaveBeenCalledWith(expectedUrl, {
        headers: {},
        timeout: 5000,
      });
    });
  });

  describe('Service Configuration', () => {
    it('should initialize with correct configuration', () => {
      // Assert
      expect(service).toBeDefined();
      expect(configService.get).toHaveBeenCalledWith('database.serviceUrl');
      expect(configService.get).toHaveBeenCalledWith('database.timeout');
      expect(configService.get).toHaveBeenCalledWith('database.retries');
    });

    it('should use correct service URL', async () => {
      // Arrange
      const expectedResponse = MockFactory.createAxiosResponse({
        success: true,
      });
      httpService.get.mockReturnValue(of(expectedResponse));

      // Act
      await service['makeRequest']('GET', '/test-endpoint');

      // Assert
      expect(httpService.get).toHaveBeenCalledWith(
        'http://localhost:3000/test-endpoint',
        { headers: {}, timeout: 5000 }
      );
    });
  });

  describe('Error Handling', () => {
    it('should handle service unavailable after retries', async () => {
      // Arrange
      const serverError = MockFactory.createHttpErrorResponse(503, {
        error: 'Service Unavailable',
      });
      httpService.get.mockReturnValue(throwError(() => serverError));

      // Act & Assert
      await expect(
        service['makeRequest']('GET', '/test-endpoint')
      ).rejects.toThrow();
    });

    it('should handle network errors after retries', async () => {
      // Arrange
      const networkError = MockFactory.createNetworkError();
      httpService.get.mockReturnValue(throwError(() => networkError));

      // Act & Assert
      await expect(
        service['makeRequest']('GET', '/test-endpoint')
      ).rejects.toThrow();
    });

    it('should handle timeout errors after retries', async () => {
      // Arrange
      const timeoutError = MockFactory.createTimeoutError();
      httpService.get.mockReturnValue(throwError(() => timeoutError));

      // Act & Assert
      await expect(
        service['makeRequest']('GET', '/test-endpoint')
      ).rejects.toThrow();
    });
  });
});
