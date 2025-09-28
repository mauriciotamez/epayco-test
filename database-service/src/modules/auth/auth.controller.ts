import { Controller, Post, Body, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBody } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { LoginDto, LoginResponseDto } from './dto/auth.dto';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiOperation({
    summary: 'Iniciar sesión como administrador',
    description:
      'Autentica al administrador y devuelve un token JWT para acceder a los endpoints protegidos.',
  })
  @ApiBody({ type: LoginDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Login exitoso',
    type: LoginResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Credenciales inválidas',
    schema: {
      type: 'object',
      properties: {
        exito: { type: 'boolean', example: false },
        mensaje: { type: 'string', example: 'Credenciales inválidas' },
        codigo: { type: 'string', example: 'CREDENCIALES_INVALIDAS' },
        datos: { type: 'null', example: null },
        fechaHora: { type: 'string', example: '2025-01-15T10:30:00Z' },
        errores: {
          type: 'array',
          example: ['Usuario o contraseña incorrectos'],
        },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.TOO_MANY_REQUESTS,
    description: 'Demasiadas solicitudes',
    schema: {
      type: 'object',
      properties: {
        exito: { type: 'boolean', example: false },
        mensaje: {
          type: 'string',
          example: 'Demasiadas solicitudes. Intente nuevamente más tarde.',
        },
        codigo: { type: 'string', example: 'LIMITE_SOLICITUDES_EXCEDIDO' },
        datos: { type: 'null', example: null },
        fechaHora: { type: 'string', example: '2025-01-15T10:30:00Z' },
        errores: { type: 'null', example: null },
      },
    },
  })
  async login(@Body() loginDto: LoginDto) {
    return await this.authService.login(loginDto);
  }
}
