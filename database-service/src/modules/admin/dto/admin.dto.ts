import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, IsNumber, Min, Max } from 'class-validator';
import { Transform } from 'class-transformer';

export class GetUsersQueryDto {
  @ApiProperty({
    description: 'Número de página para paginación',
    example: 1,
    minimum: 1,
    required: false,
  })
  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  @IsNumber()
  @Min(1)
  page?: number = 1;

  @ApiProperty({
    description: 'Número de elementos por página',
    example: 10,
    minimum: 1,
    maximum: 100,
    required: false,
  })
  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number = 10;

  @ApiProperty({
    description: 'Término de búsqueda para filtrar usuarios',
    example: 'Juan',
    required: false,
  })
  @IsOptional()
  @IsString()
  search?: string;
}

export class GetTransactionsQueryDto {
  @ApiProperty({
    description: 'Número de página para paginación',
    example: 1,
    minimum: 1,
    required: false,
  })
  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  @IsNumber()
  @Min(1)
  page?: number = 1;

  @ApiProperty({
    description: 'Número de elementos por página',
    example: 10,
    minimum: 1,
    maximum: 100,
    required: false,
  })
  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number = 10;

  @ApiProperty({
    description: 'Tipo de transacción para filtrar',
    example: 'RECARGA',
    enum: ['RECARGA', 'COMPRA'],
    required: false,
  })
  @IsOptional()
  @IsString()
  tipo?: string;

  @ApiProperty({
    description: 'Documento del cliente para filtrar transacciones',
    example: '12345678',
    required: false,
  })
  @IsOptional()
  @IsString()
  documento?: string;
}

export class UserResponseDto {
  @ApiProperty({ example: '507f1f77bcf86cd799439011' })
  _id: string;

  @ApiProperty({ example: '12345678' })
  documento: string;

  @ApiProperty({ example: 'Juan Carlos Pérez' })
  nombres: string;

  @ApiProperty({ example: 'juan.perez@email.com' })
  email: string;

  @ApiProperty({ example: '3001234567' })
  telefono: string;

  @ApiProperty({ example: 50000 })
  saldo: number;

  @ApiProperty({ example: '2024-01-15T10:30:00Z' })
  fechaCreacion: string;

  @ApiProperty({ example: '2024-01-15T10:30:00Z' })
  fechaActualizacion: string;
}

export class TransactionResponseDto {
  @ApiProperty({ example: '507f1f77bcf86cd799439011' })
  _id: string;

  @ApiProperty({ example: '12345678' })
  documento: string;

  @ApiProperty({ example: 'RECARGA', enum: ['RECARGA', 'COMPRA'] })
  tipo: string;

  @ApiProperty({ example: 50000 })
  valor: number;

  @ApiProperty({ example: 'Recarga de billetera' })
  descripcion: string;

  @ApiProperty({ example: '2024-01-15T10:30:00Z' })
  fecha: string;

  @ApiProperty({ example: '507f1f77bcf86cd799439012' })
  clienteId: string;
}

export class StatsDataDto {
  @ApiProperty({ example: 150 })
  totalUsuarios: number;

  @ApiProperty({ example: 1250 })
  totalTransacciones: number;

  @ApiProperty({ example: 50000000 })
  volumenTotal: number;

  @ApiProperty({ example: 25000 })
  saldoPromedio: number;

  @ApiProperty({ example: 45 })
  transaccionesHoy: number;

  @ApiProperty({ example: 1200000 })
  volumenHoy: number;
}

export class StatsResponseDto {
  @ApiProperty({ example: true })
  exito: boolean;

  @ApiProperty({ example: 'Estadísticas obtenidas exitosamente' })
  mensaje: string;

  @ApiProperty({ example: 'ESTADISTICAS_OBTENIDAS' })
  codigo: string;

  @ApiProperty({ type: StatsDataDto })
  datos: StatsDataDto;

  @ApiProperty({ example: '2025-01-15T10:30:00Z' })
  fechaHora: string;

  @ApiProperty({ example: null })
  errores: string[] | null;
}
