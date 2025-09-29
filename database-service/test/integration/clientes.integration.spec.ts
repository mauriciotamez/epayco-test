import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { ClientesModule } from '../../src/modules/clientes/clientes.module';
import { EmailModule } from '../../src/modules/email/email.module';
import { databaseConfig } from '../../src/config/database.config';
import { emailConfig } from '../../src/config/email.config';
import {
  TestDataFactory,
  cleanupDatabase,
  initializeTestDatabase,
  stopTestDatabase,
  testDatabaseConfig,
} from '../setup';
import { ResponseInterceptor } from '../../src/common/interceptors/response.interceptor';
import { HttpExceptionFilter } from '../../src/common/filters/http-exception.filter';
import { faker } from '@faker-js/faker';
import * as request from 'supertest';

describe('Clientes Integration Tests', () => {
  let app: INestApplication;
  let moduleRef: TestingModule;

  beforeAll(async () => {
    // Initialize in-memory test database
    await initializeTestDatabase();

    moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          load: [databaseConfig, emailConfig],
          envFilePath: ['.env.test', '.env'],
        }),
        MongooseModule.forRoot(
          testDatabaseConfig.uri,
          testDatabaseConfig.options
        ),
        ClientesModule,
        EmailModule,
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
    app.useGlobalFilters(new HttpExceptionFilter());

    await app.init();
  });

  afterAll(async () => {
    await cleanupDatabase(app);
    await app.close();
    await stopTestDatabase();
  });

  beforeEach(async () => {
    // Clean database before each test
    await cleanupDatabase(app);
  });

  describe('POST /registrocliente', () => {
    it('should register a new client successfully', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente();

      // Act
      const response = await request(app.getHttpServer())
        .post('/registrocliente')
        .send(clienteData)
        .expect(201);

      // Debug: Log the actual response
      console.log('Actual response:', JSON.stringify(response.body, null, 2));

      // Assert
      expect(response.body).toMatchObject({
        exito: true,
        mensaje: 'Cliente registrado exitosamente',
        codigo: 'CLIENTE_REGISTRADO',
        datos: {
          documento: clienteData.documento,
          nombres: clienteData.nombres,
          email: clienteData.email,
          saldoInicial: 0,
        },
      });
      expect(response.body.fechaHora).toBeDefined();
      expect(response.body.errores).toBeNull();
    });

    it('should return 400 for invalid document format', async () => {
      // Arrange
      const invalidClienteData = TestDataFactory.createCliente({
        documento: '123', // Too short
      });

      // Act
      const response = await request(app.getHttpServer())
        .post('/registrocliente')
        .send(invalidClienteData)
        .expect(400);

      // Assert
      expect(response.body.exito).toBe(false);
      expect(response.body.codigo).toBe('ERROR_VALIDACION');
    });

    it('should return 400 for invalid email format', async () => {
      // Arrange
      const invalidClienteData = TestDataFactory.createCliente({
        email: 'invalid-email',
      });

      // Act
      const response = await request(app.getHttpServer())
        .post('/registrocliente')
        .send(invalidClienteData)
        .expect(400);

      // Assert
      expect(response.body.exito).toBe(false);
      expect(response.body.codigo).toBe('ERROR_VALIDACION');
    });

    it('should return 400 for invalid phone format', async () => {
      // Arrange
      const invalidClienteData = TestDataFactory.createCliente({
        telefono: '123', // Too short
      });

      // Act
      const response = await request(app.getHttpServer())
        .post('/registrocliente')
        .send(invalidClienteData)
        .expect(400);

      // Assert
      expect(response.body.exito).toBe(false);
      expect(response.body.codigo).toBe('ERROR_VALIDACION');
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
        .post('/registrocliente')
        .send(invalidClienteData)
        .expect(400);

      // Assert
      expect(response.body.exito).toBe(false);
      expect(response.body.codigo).toBe('ERROR_VALIDACION');
    });

    it('should return 409 for duplicate document', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente();

      // Register first client
      await request(app.getHttpServer())
        .post('/registrocliente')
        .send(clienteData)
        .expect(201);

      // Act - Try to register with same document
      const duplicateClienteData = TestDataFactory.createCliente({
        documento: clienteData.documento,
        email: 'different@email.com',
      });

      const response = await request(app.getHttpServer())
        .post('/registrocliente')
        .send(duplicateClienteData)
        .expect(409);

      // Assert
      expect(response.body.exito).toBe(false);
      expect(response.body.codigo).toBe('CLIENTE_YA_EXISTE');
    });

    it('should return 409 for duplicate email', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente();

      // Register first client
      await request(app.getHttpServer())
        .post('/registrocliente')
        .send(clienteData)
        .expect(201);

      // Act - Try to register with same email
      const duplicateClienteData = TestDataFactory.createCliente({
        documento: 'DIFFERENT123',
        email: clienteData.email,
      });

      const response = await request(app.getHttpServer())
        .post('/registrocliente')
        .send(duplicateClienteData)
        .expect(409);

      // Assert
      expect(response.body.exito).toBe(false);
      expect(response.body.codigo).toBe('CLIENTE_YA_EXISTE');
    });

    it('should handle edge case with minimum valid data', async () => {
      // Arrange
      const minValidCliente =
        TestDataFactory.createEdgeCaseData().minValidCliente;

      // Act
      const response = await request(app.getHttpServer())
        .post('/registrocliente')
        .send(minValidCliente)
        .expect(201);

      // Assert
      expect(response.body.exito).toBe(true);
      expect(response.body.codigo).toBe('CLIENTE_REGISTRADO');
    });

    it('should handle special characters in names', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente({
        nombres: "José María O'Connor-García",
      });

      // Act
      const response = await request(app.getHttpServer())
        .post('/registrocliente')
        .send(clienteData)
        .expect(201);

      // Assert
      expect(response.body.exito).toBe(true);
      expect(response.body.datos.nombres).toBe("José María O'Connor-García");
    });

    it('should handle case insensitive email', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente({
        email: 'TEST@EXAMPLE.COM',
      });

      // Act
      const response = await request(app.getHttpServer())
        .post('/registrocliente')
        .send(clienteData)
        .expect(201);

      // Assert
      expect(response.body.exito).toBe(true);
      expect(response.body.datos.email).toBe('test@example.com');
    });

    it('should handle multiple client registrations', async () => {
      // Arrange
      const multipleClientes = TestDataFactory.createMultipleClientes(5);

      // Act & Assert
      for (const cliente of multipleClientes) {
        const response = await request(app.getHttpServer())
          .post('/registrocliente')
          .send(cliente)
          .expect(201);

        expect(response.body.exito).toBe(true);
        expect(response.body.codigo).toBe('CLIENTE_REGISTRADO');
      }
    });

    it('should handle malformed JSON', async () => {
      // Act
      const response = await request(app.getHttpServer())
        .post('/registrocliente')
        .set('Content-Type', 'application/json')
        .send('{"invalid": json}')
        .expect(400);

      // Assert
      expect(response.body.exito).toBe(false);
    });

    it('should handle missing Content-Type header', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente();

      // Act
      const response = await request(app.getHttpServer())
        .post('/registrocliente')
        .send(clienteData)
        .expect(201);

      // Assert
      expect(response.body.exito).toBe(true);
    });
  });
});
