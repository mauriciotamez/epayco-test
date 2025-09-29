import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { databaseConfig } from '../../src/config/database.config';
import { emailConfig } from '../../src/config/email.config';

// Mock email service for E2E tests
export const mockEmailService = {
  sendConfirmationToken: jest.fn().mockResolvedValue(true),
  sendWelcomeEmail: jest.fn().mockResolvedValue(true),
  checkConnection: jest.fn().mockResolvedValue(true),
};

// Test database configuration
export const testDatabaseConfig = {
  uri:
    process.env.MONGODB_TEST_URI || 'mongodb://localhost:27017/epayco_e2e_test',
  options: {
    useNewUrlParser: true,
    useUnifiedTopology: true,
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
        <p>Valor: ${{ valor }} COP</p>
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
        load: [databaseConfig, emailConfig],
        envFilePath: ['.env.test', '.env'],
      }),
      MongooseModule.forRoot(
        testDatabaseConfig.uri,
        testDatabaseConfig.options
      ),
    ],
  }).compile();

  const app = moduleFixture.createNestApplication();
  await app.init();
  return app;
}

// Clean up function for after each test
export async function cleanupDatabase(app: INestApplication) {
  try {
    const connection = app.get('DatabaseConnection');
    if (connection) {
      await connection.db.dropDatabase();
    }
  } catch (error) {
    // Ignore cleanup errors in tests
    console.warn('Database cleanup failed:', error.message);
  }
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
