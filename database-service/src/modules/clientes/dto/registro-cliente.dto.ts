import {
  IsString,
  IsEmail,
  IsNotEmpty,
  Matches,
  Length,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RegistroClienteDto {
  @ApiProperty({
    description:
      'Número de documento del cliente (6-15 caracteres alfanuméricos)',
    example: '12345678',
    minLength: 6,
    maxLength: 15,
    pattern: '^[0-9A-Z]{6,15}$',
  })
  @IsString({ message: 'El documento debe ser una cadena de texto' })
  @IsNotEmpty({ message: 'El documento es obligatorio' })
  @Matches(/^[0-9A-Z]{6,15}$/, {
    message: 'El documento debe contener entre 6 y 15 caracteres alfanuméricos',
  })
  documento: string;

  @ApiProperty({
    description: 'Nombres completos del cliente',
    example: 'Juan Carlos Pérez',
    minLength: 2,
    maxLength: 100,
  })
  @IsString({ message: 'Los nombres deben ser una cadena de texto' })
  @IsNotEmpty({ message: 'Los nombres son obligatorios' })
  @Length(2, 100, {
    message: 'Los nombres deben tener entre 2 y 100 caracteres',
  })
  nombres: string;

  @ApiProperty({
    description: 'Correo electrónico del cliente',
    example: 'juan.perez@email.com',
    format: 'email',
  })
  @IsString({ message: 'El email debe ser una cadena de texto' })
  @IsNotEmpty({ message: 'El email es obligatorio' })
  @IsEmail({}, { message: 'Debe proporcionar un email válido' })
  email: string;

  @ApiProperty({
    description: 'Número de teléfono del cliente (7-20 caracteres)',
    example: '3001234567',
    minLength: 7,
    maxLength: 20,
    pattern: '^[0-9+()-\\s]{7,20}$',
  })
  @IsString({ message: 'El teléfono debe ser una cadena de texto' })
  @IsNotEmpty({ message: 'El teléfono es obligatorio' })
  @Matches(/^[0-9+()-\s]{7,20}$/, {
    message: 'El teléfono debe tener un formato válido (7-20 caracteres)',
  })
  telefono: string;
}

export class RegistroClienteResponseDto {
  @ApiProperty({ description: 'Número de documento del cliente registrado' })
  documento: string;

  @ApiProperty({ description: 'Nombres del cliente registrado' })
  nombres: string;

  @ApiProperty({ description: 'Email del cliente registrado' })
  email: string;

  @ApiProperty({ description: 'Saldo inicial de la billetera', example: 0 })
  saldoInicial: number;
}
