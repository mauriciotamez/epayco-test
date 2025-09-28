import { registerAs } from '@nestjs/config';
import { readFileSync } from 'fs';

export const jwtConfig = registerAs('jwt', () => {
  let jwtSecret: string;
  try {
    const jwtSecretFile = process.env.JWT_SECRET_FILE;
    if (jwtSecretFile) {
      jwtSecret = readFileSync(jwtSecretFile, 'utf8').trim().replace(/%$/, '');
      console.log('Read JWT secret from secret file');
    } else {
      jwtSecret = process.env.JWT_SECRET || 'epayco_jwt_secret_2025_secure_key';
      console.log('Using environment/fallback JWT secret');
    }
  } catch {
    console.warn(
      'Could not read JWT secret from secret file, using fallback secret'
    );
    jwtSecret = 'epayco_jwt_secret_2024_secure_key';
  }

  return {
    secret: jwtSecret,
    expiresIn: '24h',
  };
});
