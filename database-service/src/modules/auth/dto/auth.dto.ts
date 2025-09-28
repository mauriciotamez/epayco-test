import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({
    description: 'Nombre de usuario del administrador',
    example: 'admin',
    minLength: 3,
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  username: string;

  @ApiProperty({
    description: 'Contraseña del administrador',
    example: 'admin123',
    minLength: 6,
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  password: string;
}

export class LoginResponseDto {
  @ApiProperty({
    description: 'Indica si el login fue exitoso',
    example: true,
  })
  exito: boolean;

  @ApiProperty({
    description: 'Mensaje de respuesta',
    example: 'Login exitoso',
  })
  mensaje: string;

  @ApiProperty({
    description: 'Código de respuesta',
    example: 'LOGIN_EXITOSO',
  })
  codigo: string;

  @ApiProperty({
    description: 'Datos del token de acceso',
    type: 'object',
    properties: {
      accessToken: {
        type: 'string',
        description: 'Token JWT para autenticación',
        example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
      },
      expiresIn: {
        type: 'string',
        description: 'Tiempo de expiración del token',
        example: '24h',
      },
    },
  })
  datos: {
    accessToken: string;
    expiresIn: string;
  };

  @ApiProperty({
    description: 'Fecha y hora de la respuesta',
    example: '2025-01-15T10:30:00Z',
  })
  fechaHora: string;

  @ApiProperty({
    description: 'Lista de errores (null si no hay errores)',
    example: null,
  })
  errores: string[] | null;
}
