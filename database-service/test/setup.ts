import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { ValidationPipe } from '@nestjs/common';
import { databaseConfig } from '../src/config/database.config';
import { emailConfig as emailConfigModule } from '../src/config/email.config';
import { TestDataFactory, TestDatabaseHelper } from './helpers';
import { EmailMockHelper } from './helpers/email-mock.helper';
import { ResponseInterceptor } from '../src/common/interceptors/response.interceptor';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter';

// Mock email service to avoid external dependencies in tests
export const mockEmailService = {
  sendConfirmationToken: jest
    .fn()
    .mockImplementation(data =>
      EmailMockHelper.mockSendConfirmationToken(data)
    ),
  sendWelcomeEmail: jest
    .fn()
    .mockImplementation((email, nombres) =>
      EmailMockHelper.mockSendWelcomeEmail(email, nombres)
    ),
  checkConnection: jest
    .fn()
    .mockImplementation(() => EmailMockHelper.mockCheckConnection()),
};

// Test database configuration - will be set by TestDatabaseHelper
export const testDatabaseConfig = {
  uri: '',
  options: {
    readPreference: 'primary' as const,
  },
};

// Test email configuration
export const testEmailConfig = {
  host: 'smtp.gmail.com',
  port: 587,
  secure: false,
  auth: {
    user: 'test@example.com',
    pass: 'test-password',
  },
  from: 'test@example.com',
  templates: {
    confirmationToken: {
      subject: 'Código de confirmación - ePayco',
      template: `
        <h2>Hola {{nombres}}</h2>
        <p>Tu código de confirmación es: <strong>{{token}}</strong></p>
        <p>Valor: $\{{valor}} COP</p>
        <p>Descripción: {{descripcion}}</p>
        <p>ID de Sesión: {{idSesion}}</p>
      `,
    },
  },
};

export async function createTestApp(): Promise<INestApplication> {
  const moduleFixture: TestingModule = await Test.createTestingModule({
    imports: [
      ConfigModule.forRoot({
        isGlobal: true,
        load: [databaseConfig, emailConfigModule],
        envFilePath: ['.env.test', '.env'],
      }),
      MongooseModule.forRoot(
        testDatabaseConfig.uri,
        testDatabaseConfig.options
      ),
    ],
  }).compile();

  const app = moduleFixture.createNestApplication();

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
  return app;
}

// Clean up function for after each test
export async function cleanupDatabase(app: INestApplication) {
  await TestDatabaseHelper.cleanupAfterTest(app);
}

// Initialize test database before all tests
export async function initializeTestDatabase() {
  const uri = await TestDatabaseHelper.startTestDatabase();
  testDatabaseConfig.uri = uri;
  return uri;
}

// Stop test database after all tests
export async function stopTestDatabase() {
  await TestDatabaseHelper.stopTestDatabase();
}

// Helper function to create test data
export const createTestCliente = {
  documento: '12345678',
  nombres: 'Juan Carlos Pérez',
  email: 'juan.perez@test.com',
  telefono: '3001234567',
  saldo: 100000,
};

export const createTestRecarga = {
  documento: '12345678',
  telefono: '3001234567',
  valor: 50000,
};

export const createTestCompra = {
  documento: '12345678',
  telefono: '3001234567',
  valor: 25000,
  descripcion: 'Compra de prueba en tienda online',
};

// Export TestDataFactory for use in tests
export { TestDataFactory };

// Email testing utilities
export const setupEmailTesting = () => {
  beforeEach(() => {
    EmailMockHelper.reset();
  });

  afterEach(() => {
    EmailMockHelper.reset();
  });
};

// Export EmailMockHelper for use in tests
export { EmailMockHelper };
