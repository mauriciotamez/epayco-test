import { Controller, Post, Get, Body, Query, HttpStatus } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBody,
  ApiQuery,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { BilleteraService } from './billetera.service';
import {
  RecargaBilleteraDto,
  IniciarCompraDto,
  ConfirmarCompraDto,
  ConsultarSaldoDto,
} from './dto/billetera.dto';

@ApiTags('billetera')
@Controller('billetera')
export class BilleteraController {
  constructor(private readonly billeteraService: BilleteraService) {}


  @Post('recarga')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({
    summary: 'Recargar billetera',
    description:
      'Recarga saldo en la billetera virtual del cliente. Valida la identidad del cliente con documento y teléfono.',
  })
  @ApiBody({ type: RecargaBilleteraDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Recarga realizada exitosamente',
    schema: {
      type: 'object',
      properties: {
        exito: { type: 'boolean', example: true },
        mensaje: { type: 'string', example: 'Recarga exitosa' },
        codigo: { type: 'string', example: 'RECARGA_EXITOSA' },
        datos: {
          type: 'object',
          properties: {
            transaccionId: {
              type: 'string',
              example: '507f1f77bcf86cd799439011',
            },
            valorRecargado: { type: 'number', example: 50000 },
            saldoAnterior: { type: 'number', example: 25000 },
            nuevoSaldo: { type: 'number', example: 75000 },
          },
        },
        fechaHora: { type: 'string', example: '2024-01-15T10:30:00Z' },
        errores: { type: 'null', example: null },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Cliente no encontrado',
    schema: {
      type: 'object',
      properties: {
        exito: { type: 'boolean', example: false },
        mensaje: {
          type: 'string',
          example: 'Cliente no encontrado en el sistema',
        },
        codigo: { type: 'string', example: 'CLIENTE_NO_ENCONTRADO' },
        datos: { type: 'null', example: null },
        fechaHora: { type: 'string', example: '2024-01-15T10:30:00Z' },
        errores: { type: 'null', example: null },
      },
    },
  })
  async recargarBilletera(@Body() dto: RecargaBilleteraDto) {
    return await this.billeteraService.recargarBilletera(dto);
  }

  @Post('compra')
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiOperation({
    summary: 'Iniciar compra',
    description:
      'Inicia una compra generando un token de confirmación de 6 dígitos que se envía por email. El token expira en 5 minutos.',
  })
  @ApiBody({ type: IniciarCompraDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Compra iniciada, token enviado por email',
    schema: {
      type: 'object',
      properties: {
        exito: { type: 'boolean', example: true },
        mensaje: {
          type: 'string',
          example: 'Se ha enviado un correo con el código de confirmación',
        },
        codigo: { type: 'string', example: 'COMPRA_INICIADA' },
        datos: {
          type: 'object',
          properties: {
            idSesion: { type: 'string', example: 'uuid-v4-session-id' },
            valor: { type: 'number', example: 25000 },
            descripcion: { type: 'string', example: 'Compra en tienda online' },
            expiraEn: { type: 'string', example: '2024-01-15T10:35:00Z' },
          },
        },
        fechaHora: { type: 'string', example: '2024-01-15T10:30:00Z' },
        errores: { type: 'null', example: null },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Fondos insuficientes',
    schema: {
      type: 'object',
      properties: {
        exito: { type: 'boolean', example: false },
        mensaje: {
          type: 'string',
          example: 'Saldo insuficiente para realizar la operación',
        },
        codigo: { type: 'string', example: 'FONDOS_INSUFICIENTES' },
        datos: { type: 'null', example: null },
        fechaHora: { type: 'string', example: '2024-01-15T10:30:00Z' },
        errores: { type: 'null', example: null },
      },
    },
  })
  async iniciarCompra(@Body() dto: IniciarCompraDto) {
    return await this.billeteraService.iniciarCompra(dto);
  }

  @Post('confirmar-compra')
  @Throttle({ default: { limit: 3, ttl: 60000 } })
  @ApiOperation({
    summary: 'Confirmar compra',
    description:
      'Confirma una compra validando el ID de sesión y el token de 6 dígitos. Descuenta el saldo y completa la transacción.',
  })
  @ApiBody({ type: ConfirmarCompraDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Pago confirmado exitosamente',
    schema: {
      type: 'object',
      properties: {
        exito: { type: 'boolean', example: true },
        mensaje: { type: 'string', example: 'Pago confirmado exitosamente' },
        codigo: { type: 'string', example: 'PAGO_CONFIRMADO' },
        datos: {
          type: 'object',
          properties: {
            transaccionId: {
              type: 'string',
              example: '507f1f77bcf86cd799439011',
            },
            valor: { type: 'number', example: 25000 },
            saldoAnterior: { type: 'number', example: 75000 },
            nuevoSaldo: { type: 'number', example: 50000 },
            descripcion: { type: 'string', example: 'Compra en tienda online' },
          },
        },
        fechaHora: { type: 'string', example: '2024-01-15T10:30:00Z' },
        errores: { type: 'null', example: null },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Token inválido o expirado',
    schema: {
      type: 'object',
      properties: {
        exito: { type: 'boolean', example: false },
        mensaje: { type: 'string', example: 'Token de confirmación inválido' },
        codigo: { type: 'string', example: 'TOKEN_INVALIDO' },
        datos: { type: 'null', example: null },
        fechaHora: { type: 'string', example: '2024-01-15T10:30:00Z' },
        errores: { type: 'null', example: null },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Sesión no encontrada',
    schema: {
      type: 'object',
      properties: {
        exito: { type: 'boolean', example: false },
        mensaje: {
          type: 'string',
          example: 'Sesión de compra no encontrada o expirada',
        },
        codigo: { type: 'string', example: 'SESION_NO_ENCONTRADA' },
        datos: { type: 'null', example: null },
        fechaHora: { type: 'string', example: '2024-01-15T10:30:00Z' },
        errores: { type: 'null', example: null },
      },
    },
  })
  async confirmarCompra(@Body() dto: ConfirmarCompraDto) {
    return await this.billeteraService.confirmarCompra(dto);
  }

  @Get('saldo')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({
    summary: 'Consultar saldo',
    description:
      'Consulta el saldo actual de la billetera y la información de la última transacción.',
  })
  @ApiQuery({
    name: 'documento',
    description: 'Número de documento del cliente',
    example: '12345678',
  })
  @ApiQuery({
    name: 'telefono',
    description: 'Número de teléfono del cliente',
    example: '3001234567',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Saldo consultado exitosamente',
    schema: {
      type: 'object',
      properties: {
        exito: { type: 'boolean', example: true },
        mensaje: { type: 'string', example: 'Saldo consultado exitosamente' },
        codigo: { type: 'string', example: 'CONSULTA_EXITOSA' },
        datos: {
          type: 'object',
          properties: {
            documento: { type: 'string', example: '12345678' },
            nombres: { type: 'string', example: 'Juan Carlos Pérez' },
            saldo: { type: 'number', example: 50000 },
            ultimaTransaccion: {
              type: 'object',
              nullable: true,
              properties: {
                fecha: { type: 'string', example: '2024-01-15T09:15:00Z' },
                tipo: {
                  type: 'string',
                  example: 'COMPRA',
                  enum: ['RECARGA', 'COMPRA'],
                },
                valor: { type: 'number', example: 25000 },
              },
            },
          },
        },
        fechaHora: { type: 'string', example: '2024-01-15T10:30:00Z' },
        errores: { type: 'null', example: null },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Cliente no encontrado',
    schema: {
      type: 'object',
      properties: {
        exito: { type: 'boolean', example: false },
        mensaje: {
          type: 'string',
          example: 'Cliente no encontrado en el sistema',
        },
        codigo: { type: 'string', example: 'CLIENTE_NO_ENCONTRADO' },
        datos: { type: 'null', example: null },
        fechaHora: { type: 'string', example: '2024-01-15T10:30:00Z' },
        errores: { type: 'null', example: null },
      },
    },
  })
  async consultarSaldo(@Query() query: ConsultarSaldoDto) {
    return await this.billeteraService.consultarSaldo(query);
  }
}
