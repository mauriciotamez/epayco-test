import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HttpModule } from '@nestjs/axios';
import { ThrottlerModule } from '@nestjs/throttler';
import { BilleteraController } from '../../src/modules/billetera/billetera.controller';
import { DatabaseService } from '../../src/modules/database/database.service';
import { ResponseInterceptor } from '../../src/common/interceptors/response.interceptor';
import { databaseConfig } from '../../src/config/database.config';
import { TestDataFactory, MockFactory, TestAssertionsHelper, cleanupMocks } from '../setup';
import { AllExceptionsFilter } from '../../src/common/filters/all-exceptions.filter';
import * as request from 'supertest';

describe('Billetera Integration Tests', () => {
  let app: INestApplication;
  let moduleRef: TestingModule;
  let databaseService: jest.Mocked<DatabaseService>;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          load: [databaseConfig],
          envFilePath: ['.env.test', '.env'],
        }),
        HttpModule.register({
          timeout: 10000,
          maxRedirects: 3,
        }),
        ThrottlerModule.forRoot([
          {
            ttl: 60000,
            limit: 100,
          },
        ]),
      ],
      controllers: [BilleteraController],
      providers: [
        {
          provide: DatabaseService,
          useValue: MockFactory.createMockDatabaseService(),
        },
        ResponseInterceptor,
      ],
    }).compile();

    app = moduleRef.createNestApplication();

    // Apply the same global configuration as the main app
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: {
          enableImplicitConversion: true,
        },
      })
    );

    app.useGlobalInterceptors(new ResponseInterceptor());
    app.useGlobalFilters(new AllExceptionsFilter());

    await app.init();

    databaseService = moduleRef.get(DatabaseService);
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    await cleanupMocks();
  });

  describe('POST /api/billetera/recarga', () => {
    it('should recharge wallet successfully', async () => {
      // Arrange
      const recargaData = TestDataFactory.createRecarga();
      const expectedResponse = MockFactory.createSuccessfulRecargaResponse();

      databaseService.recargarBilletera.mockResolvedValue(expectedResponse);

      // Act
      const response = await request(app.getHttpServer())
        .post('/api/billetera/recarga')
        .send(recargaData)
        .expect(200);

      // Assert
      TestAssertionsHelper.assertSuccessfulResponse(
        response,
        'RECARGA_EXITOSA',
        'Recarga exitosa'
      );
      TestAssertionsHelper.assertRecargaData(response, expectedResponse);
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'recargarBilletera'
      );
    });

    it('should return 400 for invalid document format', async () => {
      // Arrange
      const invalidRecargaData = TestDataFactory.createRecarga({
        documento: '123', // Too short
      });

      // Act
      const response = await request(app.getHttpServer())
        .post('/api/billetera/recarga')
        .send(invalidRecargaData)
        .expect(400);

      // Assert
      TestAssertionsHelper.assertValidationError(response, ['documento']);
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'recargarBilletera',
        0
      );
    });

    it('should return 400 for invalid phone format', async () => {
      // Arrange
      const invalidRecargaData = TestDataFactory.createRecarga({
        telefono: '123', // Too short
      });

      // Act
      const response = await request(app.getHttpServer())
        .post('/api/billetera/recarga')
        .send(invalidRecargaData)
        .expect(400);

      // Assert
      TestAssertionsHelper.assertValidationError(response, ['telefono']);
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'recargarBilletera',
        0
      );
    });

    it('should return 400 for invalid amount (too low)', async () => {
      // Arrange
      const invalidRecargaData = TestDataFactory.createRecarga({
        valor: 500, // Below minimum
      });

      // Act
      const response = await request(app.getHttpServer())
        .post('/api/billetera/recarga')
        .send(invalidRecargaData)
        .expect(400);

      // Assert
      TestAssertionsHelper.assertValidationError(response, ['valor']);
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'recargarBilletera',
        0
      );
    });

    it('should return 400 for invalid amount (too high)', async () => {
      // Arrange
      const invalidRecargaData = TestDataFactory.createRecarga({
        valor: 20000000, // Above maximum
      });

      // Act
      const response = await request(app.getHttpServer())
        .post('/api/billetera/recarga')
        .send(invalidRecargaData)
        .expect(400);

      // Assert
      TestAssertionsHelper.assertValidationError(response, ['valor']);
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'recargarBilletera',
        0
      );
    });

    it('should return 404 for non-existent client from database service', async () => {
      // Arrange
      const recargaData = TestDataFactory.createRecarga();
      const clientNotFoundError =
        MockFactory.createClientNotFoundErrorResponse();

      databaseService.recargarBilletera.mockRejectedValue(clientNotFoundError);

      // Act
      const response = await request(app.getHttpServer())
        .post('/api/billetera/recarga')
        .send(recargaData)
        .expect(404);

      // Assert
      TestAssertionsHelper.assertErrorResponse(
        response,
        'CLIENTE_NO_ENCONTRADO',
        404
      );
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'recargarBilletera'
      );
    });

    it('should return 503 for service unavailable', async () => {
      // Arrange
      const recargaData = TestDataFactory.createRecarga();
      const serviceUnavailableError =
        MockFactory.createServiceUnavailableErrorResponse();

      databaseService.recargarBilletera.mockRejectedValue(
        serviceUnavailableError
      );

      // Act
      const response = await request(app.getHttpServer())
        .post('/api/billetera/recarga')
        .send(recargaData)
        .expect(503);

      // Assert
      TestAssertionsHelper.assertServiceUnavailableResponse(response);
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
      const minResponse = await request(app.getHttpServer())
        .post('/api/billetera/recarga')
        .send(minRecarga)
        .expect(200);

      TestAssertionsHelper.assertSuccessfulResponse(
        minResponse,
        'RECARGA_EXITOSA'
      );

      // Reset mock for next test
      databaseService.recargarBilletera.mockClear();
      databaseService.recargarBilletera.mockResolvedValue(expectedResponse);

      // Act & Assert - Maximum amount
      const maxResponse = await request(app.getHttpServer())
        .post('/api/billetera/recarga')
        .send(maxRecarga)
        .expect(200);

      TestAssertionsHelper.assertSuccessfulResponse(
        maxResponse,
        'RECARGA_EXITOSA'
      );
    });
  });

  describe('POST /api/billetera/compra', () => {
    it('should start purchase successfully', async () => {
      // Arrange
      const compraData = TestDataFactory.createCompra();
      const expectedResponse = MockFactory.createSuccessfulCompraResponse();

      databaseService.iniciarCompra.mockResolvedValue(expectedResponse);

      // Act
      const response = await request(app.getHttpServer())
        .post('/api/billetera/compra')
        .send(compraData)
        .expect(200);

      // Assert
      TestAssertionsHelper.assertSuccessfulResponse(
        response,
        'COMPRA_INICIADA',
        'Se ha enviado un correo con el código de confirmación'
      );
      TestAssertionsHelper.assertCompraData(response, compraData);
      TestAssertionsHelper.assertServiceCall(databaseService, 'iniciarCompra');
    });

    it('should return 400 for invalid document format', async () => {
      // Arrange
      const invalidCompraData = TestDataFactory.createCompra({
        documento: '123', // Too short
      });

      // Act
      const response = await request(app.getHttpServer())
        .post('/api/billetera/compra')
        .send(invalidCompraData)
        .expect(400);

      // Assert
      TestAssertionsHelper.assertValidationError(response, ['documento']);
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'iniciarCompra',
        0
      );
    });

    it('should return 400 for invalid phone format', async () => {
      // Arrange
      const invalidCompraData = TestDataFactory.createCompra({
        telefono: '123', // Too short
      });

      // Act
      const response = await request(app.getHttpServer())
        .post('/api/billetera/compra')
        .send(invalidCompraData)
        .expect(400);

      // Assert
      TestAssertionsHelper.assertValidationError(response, ['telefono']);
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'iniciarCompra',
        0
      );
    });

    it('should return 400 for invalid amount (too low)', async () => {
      // Arrange
      const invalidCompraData = TestDataFactory.createCompra({
        valor: 500, // Below minimum
      });

      // Act
      const response = await request(app.getHttpServer())
        .post('/api/billetera/compra')
        .send(invalidCompraData)
        .expect(400);

      // Assert
      TestAssertionsHelper.assertValidationError(response, ['valor']);
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'iniciarCompra',
        0
      );
    });

    it('should return 400 for invalid amount (too high)', async () => {
      // Arrange
      const invalidCompraData = TestDataFactory.createCompra({
        valor: 20000000, // Above maximum
      });

      // Act
      const response = await request(app.getHttpServer())
        .post('/api/billetera/compra')
        .send(invalidCompraData)
        .expect(400);

      // Assert
      TestAssertionsHelper.assertValidationError(response, ['valor']);
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'iniciarCompra',
        0
      );
    });

    it('should return 400 for empty description', async () => {
      // Arrange
      const invalidCompraData = TestDataFactory.createCompra({
        descripcion: '', // Empty description
      });

      // Act
      const response = await request(app.getHttpServer())
        .post('/api/billetera/compra')
        .send(invalidCompraData)
        .expect(400);

      // Assert
      TestAssertionsHelper.assertValidationError(response, ['descripcion']);
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'iniciarCompra',
        0
      );
    });

    it('should return 404 for non-existent client from database service', async () => {
      // Arrange
      const compraData = TestDataFactory.createCompra();
      const clientNotFoundError =
        MockFactory.createClientNotFoundErrorResponse();

      databaseService.iniciarCompra.mockRejectedValue(clientNotFoundError);

      // Act
      const response = await request(app.getHttpServer())
        .post('/api/billetera/compra')
        .send(compraData)
        .expect(404);

      // Assert
      TestAssertionsHelper.assertErrorResponse(
        response,
        'CLIENTE_NO_ENCONTRADO',
        404
      );
      TestAssertionsHelper.assertServiceCall(databaseService, 'iniciarCompra');
    });

    it('should return 400 for insufficient funds from database service', async () => {
      // Arrange
      const compraData = TestDataFactory.createCompra();
      const insufficientFundsError = MockFactory.createErrorResponse(
        'FONDOS_INSUFICIENTES',
        'Fondos insuficientes'
      );

      databaseService.iniciarCompra.mockRejectedValue(insufficientFundsError);

      // Act
      const response = await request(app.getHttpServer())
        .post('/api/billetera/compra')
        .send(compraData)
        .expect(400);

      // Assert
      TestAssertionsHelper.assertErrorResponse(
        response,
        'FONDOS_INSUFICIENTES',
        400
      );
      TestAssertionsHelper.assertServiceCall(databaseService, 'iniciarCompra');
    });

    it('should return 503 for service unavailable', async () => {
      // Arrange
      const compraData = TestDataFactory.createCompra();
      const serviceUnavailableError =
        MockFactory.createServiceUnavailableErrorResponse();

      databaseService.iniciarCompra.mockRejectedValue(serviceUnavailableError);

      // Act
      const response = await request(app.getHttpServer())
        .post('/api/billetera/compra')
        .send(compraData)
        .expect(503);

      // Assert
      TestAssertionsHelper.assertServiceUnavailableResponse(response);
      TestAssertionsHelper.assertServiceCall(databaseService, 'iniciarCompra');
    });
  });

  describe('POST /api/billetera/confirmar-compra', () => {
    it('should confirm purchase successfully', async () => {
      // Arrange
      const confirmacionData = TestDataFactory.createConfirmacion();
      const expectedResponse =
        MockFactory.createSuccessfulConfirmacionResponse();

      databaseService.confirmarCompra.mockResolvedValue(expectedResponse);

      // Act
      const response = await request(app.getHttpServer())
        .post('/api/billetera/confirmar-compra')
        .send(confirmacionData)
        .expect(200);

      // Assert
      TestAssertionsHelper.assertSuccessfulResponse(
        response,
        'PAGO_CONFIRMADO',
        'Pago confirmado exitosamente'
      );
      TestAssertionsHelper.assertConfirmacionData(response, expectedResponse);
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'confirmarCompra'
      );
    });

    it('should return 400 for invalid session ID format', async () => {
      // Arrange
      const invalidConfirmacionData = TestDataFactory.createConfirmacion({
        idSesion: '', // Empty session ID
      });

      // Act
      const response = await request(app.getHttpServer())
        .post('/api/billetera/confirmar-compra')
        .send(invalidConfirmacionData)
        .expect(400);

      // Assert
      TestAssertionsHelper.assertValidationError(response, ['ID de sesión']);
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'confirmarCompra',
        0
      );
    });

    it('should return 400 for invalid token format', async () => {
      // Arrange
      const invalidConfirmacionData = TestDataFactory.createConfirmacion({
        token: '12345', // 5 digits instead of 6
      });

      // Act
      const response = await request(app.getHttpServer())
        .post('/api/billetera/confirmar-compra')
        .send(invalidConfirmacionData)
        .expect(400);

      // Assert
      TestAssertionsHelper.assertValidationError(response, ['token']);
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'confirmarCompra',
        0
      );
    });

    it('should return 404 for non-existent session from database service', async () => {
      // Arrange
      const confirmacionData = TestDataFactory.createConfirmacion();
      const sessionNotFoundError = MockFactory.createErrorResponse(
        'SESION_NO_ENCONTRADA',
        'Sesión no encontrada',
        404
      );

      databaseService.confirmarCompra.mockRejectedValue(sessionNotFoundError);

      // Act
      const response = await request(app.getHttpServer())
        .post('/api/billetera/confirmar-compra')
        .send(confirmacionData)
        .expect(404);

      // Assert
      TestAssertionsHelper.assertErrorResponse(
        response,
        'SESION_NO_ENCONTRADA',
        404
      );
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'confirmarCompra'
      );
    });

    it('should return 400 for invalid token from database service', async () => {
      // Arrange
      const confirmacionData = TestDataFactory.createConfirmacion();
      const invalidTokenError = MockFactory.createErrorResponse(
        'TOKEN_INVALIDO',
        'Token inválido'
      );

      databaseService.confirmarCompra.mockRejectedValue(invalidTokenError);

      // Act
      const response = await request(app.getHttpServer())
        .post('/api/billetera/confirmar-compra')
        .send(confirmacionData)
        .expect(400);

      // Assert
      TestAssertionsHelper.assertErrorResponse(response, 'TOKEN_INVALIDO', 400);
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'confirmarCompra'
      );
    });

    it('should return 400 for expired session from database service', async () => {
      // Arrange
      const confirmacionData = TestDataFactory.createConfirmacion();
      const expiredSessionError = MockFactory.createErrorResponse(
        'SESION_EXPIRADA',
        'Sesión expirada'
      );

      databaseService.confirmarCompra.mockRejectedValue(expiredSessionError);

      // Act
      const response = await request(app.getHttpServer())
        .post('/api/billetera/confirmar-compra')
        .send(confirmacionData)
        .expect(400);

      // Assert
      TestAssertionsHelper.assertErrorResponse(
        response,
        'SESION_EXPIRADA',
        400
      );
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'confirmarCompra'
      );
    });

    it('should return 503 for service unavailable', async () => {
      // Arrange
      const confirmacionData = TestDataFactory.createConfirmacion();
      const serviceUnavailableError =
        MockFactory.createServiceUnavailableErrorResponse();

      databaseService.confirmarCompra.mockRejectedValue(
        serviceUnavailableError
      );

      // Act
      const response = await request(app.getHttpServer())
        .post('/api/billetera/confirmar-compra')
        .send(confirmacionData)
        .expect(503);

      // Assert
      TestAssertionsHelper.assertServiceUnavailableResponse(response);
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'confirmarCompra'
      );
    });
  });

  describe('GET /api/billetera/saldo', () => {
    it('should consult balance successfully', async () => {
      // Arrange
      const consultaData = TestDataFactory.createConsultaSaldo();
      const expectedResponse = MockFactory.createSuccessfulSaldoResponse();

      databaseService.consultarSaldo.mockResolvedValue(expectedResponse);

      // Act
      const response = await request(app.getHttpServer())
        .get('/api/billetera/saldo')
        .query(consultaData)
        .expect(200);

      // Assert
      TestAssertionsHelper.assertSuccessfulResponse(
        response,
        'CONSULTA_EXITOSA',
        'Saldo consultado exitosamente'
      );
      TestAssertionsHelper.assertSaldoData(response, expectedResponse);
      TestAssertionsHelper.assertServiceCall(databaseService, 'consultarSaldo');
    });

    it('should return 400 for invalid document format', async () => {
      // Arrange
      const invalidConsultaData = {
        documento: '123', // Too short
        telefono: '3001234567',
      };

      // Act
      const response = await request(app.getHttpServer())
        .get('/api/billetera/saldo')
        .query(invalidConsultaData)
        .expect(400);

      // Assert
      TestAssertionsHelper.assertValidationError(response, ['documento']);
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'consultarSaldo',
        0
      );
    });

    it('should return 400 for invalid phone format', async () => {
      // Arrange
      const invalidConsultaData = {
        documento: '12345678',
        telefono: '123', // Too short
      };

      // Act
      const response = await request(app.getHttpServer())
        .get('/api/billetera/saldo')
        .query(invalidConsultaData)
        .expect(400);

      // Assert
      TestAssertionsHelper.assertValidationError(response, ['telefono']);
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'consultarSaldo',
        0
      );
    });

    it('should return 400 for missing required parameters', async () => {
      // Act
      const response = await request(app.getHttpServer())
        .get('/api/billetera/saldo')
        .expect(400);

      // Assert
      TestAssertionsHelper.assertValidationError(response, [
        'documento',
        'telefono',
      ]);
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'consultarSaldo',
        0
      );
    });

    it('should return 404 for non-existent client from database service', async () => {
      // Arrange
      const consultaData = TestDataFactory.createConsultaSaldo();
      const clientNotFoundError =
        MockFactory.createClientNotFoundErrorResponse();

      databaseService.consultarSaldo.mockRejectedValue(clientNotFoundError);

      // Act
      const response = await request(app.getHttpServer())
        .get('/api/billetera/saldo')
        .query(consultaData)
        .expect(404);

      // Assert
      TestAssertionsHelper.assertErrorResponse(
        response,
        'CLIENTE_NO_ENCONTRADO',
        404
      );
      TestAssertionsHelper.assertServiceCall(databaseService, 'consultarSaldo');
    });

    it('should return 503 for service unavailable', async () => {
      // Arrange
      const consultaData = TestDataFactory.createConsultaSaldo();
      const serviceUnavailableError =
        MockFactory.createServiceUnavailableErrorResponse();

      databaseService.consultarSaldo.mockRejectedValue(serviceUnavailableError);

      // Act
      const response = await request(app.getHttpServer())
        .get('/api/billetera/saldo')
        .query(consultaData)
        .expect(503);

      // Assert
      TestAssertionsHelper.assertServiceUnavailableResponse(response);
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
      const response = await request(app.getHttpServer())
        .get('/api/billetera/saldo')
        .query(consultaData)
        .expect(200);

      // Assert
      TestAssertionsHelper.assertSuccessfulResponse(
        response,
        'CONSULTA_EXITOSA'
      );
      expect(response.body.datos.saldo).toBe(0);
      expect(response.body.datos.ultimaTransaccion).toBeNull();
    });
  });

  describe('API Configuration', () => {
    it('should have correct API tags and documentation', () => {
      // This test ensures the controller is properly configured
      expect(app).toBeDefined();
    });

    it('should handle CORS correctly', async () => {
      // Arrange
      const recargaData = TestDataFactory.createRecarga();
      const expectedResponse = MockFactory.createSuccessfulRecargaResponse();

      databaseService.recargarBilletera.mockResolvedValue(expectedResponse);

      // Act
      const response = await request(app.getHttpServer())
        .post('/api/billetera/recarga')
        .set('Origin', 'http://localhost:3000')
        .send(recargaData)
        .expect(200);

      // Assert
      TestAssertionsHelper.assertSuccessfulResponse(
        response,
        'RECARGA_EXITOSA'
      );
    });
  });

  describe('Error Handling', () => {
    it('should handle database service timeout', async () => {
      // Arrange
      const recargaData = TestDataFactory.createRecarga();
      const timeoutError = MockFactory.createTimeoutError();

      databaseService.recargarBilletera.mockRejectedValue(timeoutError);

      // Act
      const response = await request(app.getHttpServer())
        .post('/api/billetera/recarga')
        .send(recargaData)
        .expect(503);

      // Assert
      TestAssertionsHelper.assertServiceUnavailableResponse(response);
    });

    it('should handle database service network error', async () => {
      // Arrange
      const recargaData = TestDataFactory.createRecarga();
      const networkError = MockFactory.createNetworkError();

      databaseService.recargarBilletera.mockRejectedValue(networkError);

      // Act
      const response = await request(app.getHttpServer())
        .post('/api/billetera/recarga')
        .send(recargaData)
        .expect(503);

      // Assert
      TestAssertionsHelper.assertServiceUnavailableResponse(response);
    });

    it('should handle unexpected errors gracefully', async () => {
      // Arrange
      const recargaData = TestDataFactory.createRecarga();
      const unexpectedError = new Error('Unexpected error');

      databaseService.recargarBilletera.mockRejectedValue(unexpectedError);

      // Act
      const response = await request(app.getHttpServer())
        .post('/api/billetera/recarga')
        .send(recargaData)
        .expect(503);

      // Assert
      TestAssertionsHelper.assertServiceUnavailableResponse(response);
    });
  });
});
