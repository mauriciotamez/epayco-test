import { Injectable, Logger } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

export interface LoginDto {
  username: string;
  password: string;
}

export interface LoginResponseDto {
  exito: boolean;
  mensaje: string;
  codigo: string;
  datos: {
    accessToken: string;
    expiresIn: string;
  } | null;
  fechaHora: string;
  errores: string[] | null;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(private readonly databaseService: DatabaseService) {}

  async login(loginDto: LoginDto): Promise<LoginResponseDto> {
    try {
      this.logger.log(
        `Forwarding login request for user: ${loginDto.username}`
      );

      const response = (await this.databaseService.login(
        loginDto
      )) as LoginResponseDto;

      this.logger.log(
        `Login response received: ${response.exito ? 'success' : 'failed'}`
      );
      return response;
    } catch (error) {
      this.logger.error(`Login request failed: ${error.message}`, error.stack);
      throw error;
    }
  }
}
