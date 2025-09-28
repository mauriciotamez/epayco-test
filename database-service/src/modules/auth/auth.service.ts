import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { LoginDto, LoginResponseDto } from './dto/auth.dto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
  private readonly adminCredentials = {
    username: 'admin',
    password:
      '$2b$10$rQZ8K9vL8mN7pQrS5tU6COY8vL8mN7pQrS5tU6COY8vL8mN7pQrS5tU6C', // admin123 hashed
  };

  constructor(
    private jwtService: JwtService,
    private configService: ConfigService
  ) {
    this.initializeAdminPassword();
  }

  private async initializeAdminPassword() {
    const plainPassword =
      this.configService.get<string>('ADMIN_PASSWORD') || 'admin123';
    this.adminCredentials.password = await bcrypt.hash(plainPassword, 10);
  }

  async validateUser(username: string, password: string): Promise<any> {
    if (username === this.adminCredentials.username) {
      const isPasswordValid = await bcrypt.compare(
        password,
        this.adminCredentials.password
      );
      if (isPasswordValid) {
        return {
          userId: 'admin',
          username: username,
          role: 'admin',
        };
      }
    }
    return null;
  }

  async login(loginDto: LoginDto): Promise<LoginResponseDto> {
    const user = await this.validateUser(loginDto.username, loginDto.password);

    if (!user) {
      throw new UnauthorizedException({
        exito: false,
        mensaje: 'Credenciales inválidas',
        codigo: 'CREDENCIALES_INVALIDAS',
        datos: null,
        fechaHora: new Date().toISOString(),
        errores: ['Usuario o contraseña incorrectos'],
      });
    }

    const payload = {
      sub: user.userId,
      username: user.username,
      role: user.role,
    };

    const accessToken = this.jwtService.sign(payload);

    return {
      exito: true,
      mensaje: 'Login exitoso',
      codigo: 'LOGIN_EXITOSO',
      datos: {
        accessToken,
        expiresIn: '24h',
      },
      fechaHora: new Date().toISOString(),
      errores: null,
    };
  }

  async validateToken(token: string): Promise<any> {
    try {
      return this.jwtService.verify(token);
    } catch {
      throw new UnauthorizedException({
        exito: false,
        mensaje: 'Token inválido o expirado',
        codigo: 'TOKEN_INVALIDO',
        datos: null,
        fechaHora: new Date().toISOString(),
        errores: ['Token de autenticación inválido'],
      });
    }
  }
}
