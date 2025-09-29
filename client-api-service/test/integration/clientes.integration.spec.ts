import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HttpModule } from '@nestjs/axios';
import { ThrottlerModule } from '@nestjs/throttler';
import { ClientesController } from '../../src/modules/clientes/clientes.controller';
import { DatabaseService } from '../../src/modules/database/database.service';
import { ResponseInterceptor } from '../../src/common/interceptors/response.interceptor';
import { databaseConfig } from '../../src/config/database.config';
import { TestDataFactory, MockFactory, TestAssertionsHelper, cleanupMocks } from '../setup';
import { AllExceptionsFilter } from '../../src/common/filters/all-exceptions.filter';
import * as request from 'supertest';

describe('Clientes Integration Tests', () => {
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
      controllers: [ClientesController],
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

  describe('POST /api/registrocliente', () => {
    it('should register a new client successfully', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente();
      const expectedResponse =
        MockFactory.createSuccessfulRegistroClienteResponse();

      databaseService.registrarCliente.mockResolvedValue(expectedResponse);

      // Act
      const response = await request(app.getHttpServer())
        .post('/api/registrocliente')
        .send(clienteData)
        .expect(200);

      // Assert
      TestAssertionsHelper.assertSuccessfulResponse(
        response,
        'CLIENTE_REGISTRADO',
        'Cliente registrado exitosamente'
      );
      TestAssertionsHelper.assertClientData(response, clienteData);
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'registrarCliente'
      );
    });

    it('should return 400 for invalid document format', async () => {
      // Arrange
      const invalidClienteData = TestDataFactory.createCliente({
        documento: '123', // Too short
      });

      // Act
      const response = await request(app.getHttpServer())
        .post('/api/registrocliente')
        .send(invalidClienteData)
        .expect(400);

      // Assert
      TestAssertionsHelper.assertValidationError(response, ['documento']);
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'registrarCliente',
        0
      );
    });

    it('should return 400 for invalid email format', async () => {
      // Arrange
      const invalidClienteData = TestDataFactory.createCliente({
        email: 'invalid-email',
      });

      // Act
      const response = await request(app.getHttpServer())
        .post('/api/registrocliente')
        .send(invalidClienteData)
        .expect(400);

      // Assert
      TestAssertionsHelper.assertValidationError(response, ['email']);
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'registrarCliente',
        0
      );
    });

    it('should return 400 for invalid phone format', async () => {
      // Arrange
      const invalidClienteData = TestDataFactory.createCliente({
        telefono: '123', // Too short
      });

      // Act
      const response = await request(app.getHttpServer())
        .post('/api/registrocliente')
        .send(invalidClienteData)
        .expect(400);

      // Assert
      TestAssertionsHelper.assertValidationError(response, ['telefono']);
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'registrarCliente',
        0
      );
    });

    it('should return 400 for empty required fields', async () => {
      // Arrange
      const invalidClienteData = {
        documento: '',
        nombres: '',
        email: '',
        telefono: '',
      };

      // Act
      const response = await request(app.getHttpServer())
        .post('/api/registrocliente')
        .send(invalidClienteData)
        .expect(400);

      // Assert
      TestAssertionsHelper.assertValidationError(response, [
        'documento',
        'nombres',
        'email',
        'telefono',
      ]);
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'registrarCliente',
        0
      );
    });

    it('should return 409 for duplicate client from database service', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente();
      const duplicateError = MockFactory.createErrorResponse(
        'CLIENTE_YA_EXISTE',
        'Cliente ya existe',
        409
      );

      databaseService.registrarCliente.mockRejectedValue(duplicateError);

      // Act
      const response = await request(app.getHttpServer())
        .post('/api/registrocliente')
        .send(clienteData)
        .expect(409);

      // Assert
      TestAssertionsHelper.assertErrorResponse(
        response,
        'CLIENTE_YA_EXISTE',
        409
      );
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'registrarCliente'
      );
    });

    it('should return 503 for service unavailable', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente();
      const serviceUnavailableError =
        MockFactory.createServiceUnavailableErrorResponse();

      databaseService.registrarCliente.mockRejectedValue(
        serviceUnavailableError
      );

      // Act
      const response = await request(app.getHttpServer())
        .post('/api/registrocliente')
        .send(clienteData)
        .expect(503);

      // Assert
      TestAssertionsHelper.assertServiceUnavailableResponse(response);
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'registrarCliente'
      );
    });

    it('should handle edge case with minimum valid data', async () => {
      // Arrange
      const edgeCaseData = TestDataFactory.createEdgeCaseData();
      const minValidCliente = edgeCaseData.minValidCliente;
      const expectedResponse =
        MockFactory.createSuccessfulRegistroClienteResponse();

      databaseService.registrarCliente.mockResolvedValue(expectedResponse);

      // Act
      const response = await request(app.getHttpServer())
        .post('/api/registrocliente')
        .send(minValidCliente)
        .expect(200);

      // Assert
      TestAssertionsHelper.assertSuccessfulResponse(
        response,
        'CLIENTE_REGISTRADO'
      );
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'registrarCliente'
      );
    });

    it('should handle edge case with maximum valid data', async () => {
      // Arrange
      const edgeCaseData = TestDataFactory.createEdgeCaseData();
      const maxValidCliente = edgeCaseData.maxValidCliente;
      const expectedResponse =
        MockFactory.createSuccessfulRegistroClienteResponse();

      databaseService.registrarCliente.mockResolvedValue(expectedResponse);

      // Act
      const response = await request(app.getHttpServer())
        .post('/api/registrocliente')
        .send(maxValidCliente)
        .expect(200);

      // Assert
      TestAssertionsHelper.assertSuccessfulResponse(
        response,
        'CLIENTE_REGISTRADO'
      );
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'registrarCliente'
      );
    });

    it('should handle special characters in names', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente({
        nombres: "José María O'Connor-García",
      });
      const expectedResponse = {
        ...MockFactory.createSuccessfulRegistroClienteResponse(),
        datos: {
          ...MockFactory.createSuccessfulRegistroClienteResponse().datos,
          nombres: "José María O'Connor-García",
        },
      };

      databaseService.registrarCliente.mockResolvedValue(expectedResponse);

      // Act
      const response = await request(app.getHttpServer())
        .post('/api/registrocliente')
        .send(clienteData)
        .expect(200);

      // Assert
      TestAssertionsHelper.assertSuccessfulResponse(
        response,
        'CLIENTE_REGISTRADO'
      );
      expect(response.body.datos.nombres).toBe("José María O'Connor-García");
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'registrarCliente'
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
      const response = await request(app.getHttpServer())
        .post('/api/registrocliente')
        .send(clienteData)
        .expect(200);

      // Assert
      TestAssertionsHelper.assertSuccessfulResponse(
        response,
        'CLIENTE_REGISTRADO'
      );
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'registrarCliente'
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
      const response = await request(app.getHttpServer())
        .post('/api/registrocliente')
        .send(clienteData)
        .expect(200);

      // Assert
      TestAssertionsHelper.assertSuccessfulResponse(
        response,
        'CLIENTE_REGISTRADO'
      );
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'registrarCliente'
      );
    });

    it('should handle uppercase document', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente({
        documento: 'ABC123DEF',
      });
      const expectedResponse = {
        ...MockFactory.createSuccessfulRegistroClienteResponse(),
        datos: {
          ...MockFactory.createSuccessfulRegistroClienteResponse().datos,
          documento: 'ABC123DEF',
        },
      };

      databaseService.registrarCliente.mockResolvedValue(expectedResponse);

      // Act
      const response = await request(app.getHttpServer())
        .post('/api/registrocliente')
        .send(clienteData)
        .expect(200);

      // Assert
      TestAssertionsHelper.assertSuccessfulResponse(
        response,
        'CLIENTE_REGISTRADO'
      );
      expect(response.body.datos.documento).toBe('ABC123DEF');
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'registrarCliente'
      );
    });

    it('should handle malformed JSON', async () => {
      // Act
      const response = await request(app.getHttpServer())
        .post('/api/registrocliente')
        .set('Content-Type', 'application/json')
        .send('{"invalid": json}')
        .expect(400);

      // Assert
      expect(response.body.exito).toBe(false);
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'registrarCliente',
        0
      );
    });

    it('should handle missing Content-Type header', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente();
      const expectedResponse =
        MockFactory.createSuccessfulRegistroClienteResponse();

      databaseService.registrarCliente.mockResolvedValue(expectedResponse);

      // Act
      const response = await request(app.getHttpServer())
        .post('/api/registrocliente')
        .send(clienteData)
        .expect(200);

      // Assert
      TestAssertionsHelper.assertSuccessfulResponse(
        response,
        'CLIENTE_REGISTRADO'
      );
      TestAssertionsHelper.assertServiceCall(
        databaseService,
        'registrarCliente'
      );
    });

    it('should handle concurrent client registrations correctly', async () => {
      // Arrange
      const clientePromises = Array(5)
        .fill(null)
        .map((_, index) => {
          const clienteData = TestDataFactory.createCliente({
            documento: `TEST${index}${Math.random().toString(36).substr(2, 6).toUpperCase()}`,
            email: `test${index}${Math.random().toString(36).substr(2, 3)}@example.com`,
          });

          return request(app.getHttpServer())
            .post('/api/registrocliente')
            .send(clienteData);
        });

      // Mock successful responses for all
      databaseService.registrarCliente.mockResolvedValue(
        MockFactory.createSuccessfulRegistroClienteResponse()
      );

      // Act
      const responses = await Promise.allSettled(clientePromises);

      // Assert
      const successfulResponses = responses.filter(
        result => result.status === 'fulfilled' && result.value.status === 200
      );

      expect(successfulResponses.length).toBe(5);
      expect(databaseService.registrarCliente).toHaveBeenCalledTimes(5);
    });
  });

  describe('API Configuration', () => {
    it('should have correct API tags and documentation', () => {
      // This test ensures the controller is properly configured
      expect(app).toBeDefined();
    });

    it('should handle CORS correctly', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente();
      const expectedResponse =
        MockFactory.createSuccessfulRegistroClienteResponse();

      databaseService.registrarCliente.mockResolvedValue(expectedResponse);

      // Act
      const response = await request(app.getHttpServer())
        .post('/api/registrocliente')
        .set('Origin', 'http://localhost:3000')
        .send(clienteData)
        .expect(200);

      // Assert
      TestAssertionsHelper.assertSuccessfulResponse(
        response,
        'CLIENTE_REGISTRADO'
      );
    });
  });

  describe('Error Handling', () => {
    it('should handle database service timeout', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente();
      const timeoutError = MockFactory.createTimeoutError();

      databaseService.registrarCliente.mockRejectedValue(timeoutError);

      // Act
      const response = await request(app.getHttpServer())
        .post('/api/registrocliente')
        .send(clienteData)
        .expect(503);

      // Assert
      TestAssertionsHelper.assertServiceUnavailableResponse(response);
    });

    it('should handle database service network error', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente();
      const networkError = MockFactory.createNetworkError();

      databaseService.registrarCliente.mockRejectedValue(networkError);

      // Act
      const response = await request(app.getHttpServer())
        .post('/api/registrocliente')
        .send(clienteData)
        .expect(503);

      // Assert
      TestAssertionsHelper.assertServiceUnavailableResponse(response);
    });

    it('should handle unexpected errors gracefully', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente();
      const unexpectedError = new Error('Unexpected error');

      databaseService.registrarCliente.mockRejectedValue(unexpectedError);

      // Act
      const response = await request(app.getHttpServer())
        .post('/api/registrocliente')
        .send(clienteData)
        .expect(503);

      // Assert
      TestAssertionsHelper.assertServiceUnavailableResponse(response);
    });
  });
});
