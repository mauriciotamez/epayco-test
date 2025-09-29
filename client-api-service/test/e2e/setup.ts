import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { AppModule } from '../../src/app.module';
import { DatabaseService } from '../../src/modules/database/database.service';
import { TestDataFactory, MockFactory, TestAssertionsHelper } from '../helpers';

// Mock database service responses
export const mockDatabaseService = {
  registrarCliente: jest.fn(),
  recargarBilletera: jest.fn(),
  iniciarCompra: jest.fn(),
  confirmarCompra: jest.fn(),
  consultarSaldo: jest.fn(),
};

// Test configuration
export const testConfig = {
  database: {
    serviceUrl: 'http://localhost:3000',
    timeout: 5000,
    retries: 2,
  },
};

export async function createTestApp(): Promise<INestApplication> {
  const moduleFixture: TestingModule = await Test.createTestingModule({
    imports: [AppModule],
  })
    .overrideProvider(DatabaseService)
    .useValue(mockDatabaseService)
    .compile();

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

  await app.init();
  return app;
}

// Clean up function for after each test
export async function cleanupMocks() {
  jest.clearAllMocks();
  Object.values(mockDatabaseService).forEach(mock => {
    if (jest.isMockFunction(mock)) {
      mock.mockClear();
    }
  });
}

// Helper function to reset all mocks
export function resetAllMocks() {
  jest.resetAllMocks();
  Object.values(mockDatabaseService).forEach(mock => {
    if (jest.isMockFunction(mock)) {
      mock.mockReset();
    }
  });
}

// Export test utilities
export { TestDataFactory, MockFactory, TestAssertionsHelper };
