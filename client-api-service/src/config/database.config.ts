import { registerAs } from '@nestjs/config';

export const databaseConfig = registerAs('database', () => ({
  serviceUrl:
    process.env.DATABASE_SERVICE_URL || 'http://epayco-database-api:3000',
  timeout: parseInt(process.env.DATABASE_SERVICE_TIMEOUT || '10000'),
  retries: parseInt(process.env.DATABASE_SERVICE_RETRIES || '3'),
}));
