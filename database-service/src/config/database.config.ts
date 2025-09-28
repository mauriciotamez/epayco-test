import { registerAs } from '@nestjs/config';
import { readFileSync } from 'fs';

export const databaseConfig = registerAs('database', () => {
  let password: string;
  try {
    const passwordFile = process.env.MONGODB_PASSWORD_FILE;
    if (passwordFile) {
      password = readFileSync(passwordFile, 'utf8').trim().replace(/%$/, '');
      console.log('Read MongoDB password from secret file');
    } else {
      password = process.env.DB_PASSWORD || 'epayco_app_secure_2024';
      console.log('Using environment/fallback password');
    }
  } catch {
    console.warn(
      'Could not read MongoDB password from secret file, using fallback password'
    );
    password = 'epayco_app_secure_2024';
  }

  const host = process.env.DB_HOST || 'localhost';
  const port = process.env.DB_PORT || '27017';
  const database = process.env.DB_NAME || 'epayco_wallet';
  const username = process.env.DB_USER || 'epayco_app';

  const encodedPassword = encodeURIComponent(password);
  const uri = `mongodb://${username}:${encodedPassword}@${host}:${port}/${database}?authSource=${database}&replicaSet=rs0`;
  console.log('MongoDB Connection URI:', uri.replace(encodedPassword, '***'));

  return {
    uri,
    options: {
      maxPoolSize: 10,
      minPoolSize: 2,
      maxIdleTimeMS: 30000,
      serverSelectionTimeoutMS: 30000,
      socketTimeoutMS: 45000,
      connectTimeoutMS: 30000,

      writeConcern: {
        w: 'majority',
        j: true,
        wtimeout: 5000,
      },

      readConcern: {
        level: 'majority',
      },

      readPreference: 'primary',

      retryWrites: true,
      retryReads: true,

      heartbeatFrequencyMS: 10000,
      bufferCommands: false,
    },
  };
});
