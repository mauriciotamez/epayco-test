import { Controller, Post, Body, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBody } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { ClientesService } from './clientes.service';
import { RegistroClienteDto } from './dto/registro-cliente.dto';

@ApiTags('clientes')
@Controller('registrocliente')
export class ClientesController {
  constructor(private readonly clientesService: ClientesService) {}

  @Post()
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiOperation({
    summary: 'Registrar nuevo cliente',
    description:
      'Registra un nuevo cliente en el sistema de billetera virtual. Valida que el documento y email sean únicos.',
  })
  @ApiBody({
    type: RegistroClienteDto,
    description: 'Datos del cliente a registrar',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Cliente registrado exitosamente',
    schema: {
      type: 'object',
      properties: {
        exito: { type: 'boolean', example: true },
        mensaje: { type: 'string', example: 'Cliente registrado exitosamente' },
        codigo: { type: 'string', example: 'CLIENTE_REGISTRADO' },
        datos: {
          type: 'object',
          properties: {
            documento: { type: 'string', example: '12345678' },
            nombres: { type: 'string', example: 'Juan Carlos Pérez' },
            email: { type: 'string', example: 'juan.perez@email.com' },
            saldoInicial: { type: 'number', example: 0 },
          },
        },
        fechaHora: { type: 'string', example: '2024-01-15T10:30:00Z' },
        errores: { type: 'array', example: null },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Error de validación en los datos',
    schema: {
      type: 'object',
      properties: {
        exito: { type: 'boolean', example: false },
        mensaje: {
          type: 'string',
          example: 'Error de validación en los datos enviados',
        },
        codigo: { type: 'string', example: 'ERROR_VALIDACION' },
        datos: { type: 'null', example: null },
        fechaHora: { type: 'string', example: '2024-01-15T10:30:00Z' },
        errores: {
          type: 'array',
          example: [
            'El documento es obligatorio',
            'El email debe tener un formato válido',
          ],
        },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: 'Cliente ya existe',
    schema: {
      type: 'object',
      properties: {
        exito: { type: 'boolean', example: false },
        mensaje: { type: 'string', example: 'Cliente ya existe en el sistema' },
        codigo: { type: 'string', example: 'CLIENTE_YA_EXISTE' },
        datos: { type: 'null', example: null },
        fechaHora: { type: 'string', example: '2024-01-15T10:30:00Z' },
        errores: { type: 'null', example: null },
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
        fechaHora: { type: 'string', example: '2024-01-15T10:30:00Z' },
        errores: { type: 'null', example: null },
      },
    },
  })
  async registrarCliente(@Body() dto: RegistroClienteDto) {
    return await this.clientesService.registrarCliente(dto);
  }
}
