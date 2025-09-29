import {
  IsString,
  IsNotEmpty,
  IsNumber,
  IsPositive,
  Min,
  Max,
  Matches,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class RecargaBilleteraDto {
  @ApiProperty({
    description: 'Número de documento del cliente',
    example: '12345678',
  })
  @IsString({ message: 'El documento debe ser una cadena de texto' })
  @IsNotEmpty({ message: 'El documento es obligatorio' })
  @Matches(/^[0-9A-Z]{6,15}$/, {
    message: 'El documento debe contener entre 6 y 15 caracteres alfanuméricos',
  })
  documento: string;

  @ApiProperty({
    description: 'Número de teléfono del cliente',
    example: '3001234567',
  })
  @IsString({ message: 'El teléfono debe ser una cadena de texto' })
  @IsNotEmpty({ message: 'El teléfono es obligatorio' })
  @Matches(/^[0-9+()-\s]{7,20}$/, {
    message: 'El teléfono debe tener un formato válido (7-20 caracteres)',
  })
  telefono: string;

  @ApiProperty({
    description: 'Valor a recargar en pesos colombianos (mínimo $1,000)',
    example: 50000,
    minimum: 1000,
    maximum: 10000000,
  })
  @Type(() => Number)
  @IsNumber({}, { message: 'El valor debe ser un número' })
  @IsPositive({ message: 'El valor debe ser positivo' })
  @Min(1000, { message: 'El valor mínimo de recarga es $1,000 COP' })
  @Max(10000000, { message: 'El valor máximo de recarga es $10,000,000 COP' })
  valor: number;
}

export class IniciarCompraDto {
  @ApiProperty({
    description: 'Número de documento del cliente',
    example: '12345678',
  })
  @IsString({ message: 'El documento debe ser una cadena de texto' })
  @IsNotEmpty({ message: 'El documento es obligatorio' })
  @Matches(/^[0-9A-Z]{6,15}$/, {
    message: 'El documento debe contener entre 6 y 15 caracteres alfanuméricos',
  })
  documento: string;

  @ApiProperty({
    description: 'Número de teléfono del cliente',
    example: '3001234567',
  })
  @IsString({ message: 'El teléfono debe ser una cadena de texto' })
  @IsNotEmpty({ message: 'El teléfono es obligatorio' })
  @Matches(/^[0-9+()-\s]{7,20}$/, {
    message: 'El teléfono debe tener un formato válido (7-20 caracteres)',
  })
  telefono: string;

  @ApiProperty({
    description: 'Valor de la compra en pesos colombianos',
    example: 25000,
    minimum: 1000,
    maximum: 10000000,
  })
  @Type(() => Number)
  @IsNumber({}, { message: 'El valor debe ser un número' })
  @IsPositive({ message: 'El valor debe ser positivo' })
  @Min(1000, { message: 'El valor mínimo de compra es $1,000 COP' })
  @Max(10000000, { message: 'El valor máximo de compra es $10,000,000 COP' })
  valor: number;

  @ApiProperty({
    description: 'Descripción de la compra',
    example: 'Compra en tienda online',
  })
  @IsString({ message: 'La descripción debe ser una cadena de texto' })
  @IsNotEmpty({ message: 'La descripción es obligatoria' })
  descripcion: string;
}

export class ConfirmarCompraDto {
  @ApiProperty({
    description: 'ID de la sesión de compra',
    example: 'uuid-v4-session-id',
  })
  @IsString({ message: 'El ID de sesión debe ser una cadena de texto' })
  @IsNotEmpty({ message: 'El ID de sesión es obligatorio' })
  idSesion: string;

  @ApiProperty({
    description: 'Token de confirmación de 6 dígitos',
    example: '123456',
  })
  @IsString({ message: 'El token debe ser una cadena de texto' })
  @IsNotEmpty({ message: 'El token es obligatorio' })
  @Matches(/^[0-9]{6}$/, {
    message: 'El token debe contener exactamente 6 dígitos',
  })
  token: string;
}

export class ConsultarSaldoDto {
  @ApiProperty({
    description: 'Número de documento del cliente',
    example: '12345678',
  })
  @IsString({ message: 'El documento debe ser una cadena de texto' })
  @IsNotEmpty({ message: 'El documento es obligatorio' })
  @Matches(/^[0-9A-Z]{6,15}$/, {
    message: 'El documento debe contener entre 6 y 15 caracteres alfanuméricos',
  })
  documento: string;

  @ApiProperty({
    description: 'Número de teléfono del cliente',
    example: '3001234567',
  })
  @IsString({ message: 'El teléfono debe ser una cadena de texto' })
  @IsNotEmpty({ message: 'El teléfono es obligatorio' })
  @Matches(/^[0-9+()-\s]{7,20}$/, {
    message: 'El teléfono debe tener un formato válido (7-20 caracteres)',
  })
  telefono: string;
}

export class RecargaBilleteraResponseDto {
  @ApiProperty({ description: 'ID de la transacción de recarga' })
  transaccionId: string;

  @ApiProperty({ description: 'Valor recargado' })
  valorRecargado: number;

  @ApiProperty({ description: 'Saldo anterior' })
  saldoAnterior: number;

  @ApiProperty({ description: 'Nuevo saldo después de la recarga' })
  nuevoSaldo: number;
}

export class IniciarCompraResponseDto {
  @ApiProperty({ description: 'ID de la sesión de compra' })
  idSesion: string;

  @ApiProperty({ description: 'Valor de la compra' })
  valor: number;

  @ApiProperty({ description: 'Descripción de la compra' })
  descripcion: string;

  @ApiProperty({ description: 'Fecha y hora de expiración del token' })
  expiraEn: string;
}

export class ConfirmarCompraResponseDto {
  @ApiProperty({ description: 'ID de la transacción confirmada' })
  transaccionId: string;

  @ApiProperty({ description: 'Valor de la compra' })
  valor: number;

  @ApiProperty({ description: 'Saldo anterior' })
  saldoAnterior: number;

  @ApiProperty({ description: 'Nuevo saldo después de la compra' })
  nuevoSaldo: number;

  @ApiProperty({ description: 'Descripción de la compra' })
  descripcion: string;
}

export class UltimaTransaccionDto {
  @ApiProperty({ description: 'Fecha de la transacción' })
  fecha: string;

  @ApiProperty({ description: 'Tipo de transacción' })
  tipo: 'RECARGA' | 'COMPRA';

  @ApiProperty({ description: 'Valor de la transacción' })
  valor: number;
}

export class ConsultarSaldoResponseDto {
  @ApiProperty({ description: 'Número de documento del cliente' })
  documento: string;

  @ApiProperty({ description: 'Nombres del cliente' })
  nombres: string;

  @ApiProperty({ description: 'Saldo actual de la billetera' })
  saldo: number;

  @ApiProperty({
    description: 'Información de la última transacción',
    type: UltimaTransaccionDto,
    nullable: true,
  })
  ultimaTransaccion: UltimaTransaccionDto | null;
}
