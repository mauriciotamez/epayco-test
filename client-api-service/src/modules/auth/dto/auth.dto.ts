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
    description: 'Indica si la operación fue exitosa',
    example: true,
  })
  exito: boolean;

  @ApiProperty({
    description: 'Mensaje descriptivo del resultado',
    example: 'Login exitoso',
  })
  mensaje: string;

  @ApiProperty({
    description: 'Código de resultado de la operación',
    example: 'LOGIN_EXITOSO',
  })
  codigo: string;

  @ApiProperty({
    description: 'Datos de respuesta del login',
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
    nullable: true,
  })
  datos: {
    accessToken: string;
    expiresIn: string;
  } | null;

  @ApiProperty({
    description: 'Fecha y hora de la respuesta',
    example: '2025-01-15T10:30:00Z',
  })
  fechaHora: string;

  @ApiProperty({
    description: 'Lista de errores si los hay',
    type: 'array',
    items: { type: 'string' },
    nullable: true,
    example: null,
  })
  errores: string[] | null;
}
