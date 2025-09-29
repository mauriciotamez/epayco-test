import { Controller, Post, Body, HttpCode, HttpStatus } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse as SwaggerResponse,
} from '@nestjs/swagger';
import { DatabaseService } from '../database/database.service';
import {
  RegistroClienteDto,
  RegistroClienteResponseDto,
} from './dto/registro-cliente.dto';

@ApiTags('clients')
@Controller('api')
export class ClientesController {
  constructor(private readonly databaseService: DatabaseService) {}

  @Post('registrocliente')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Registrar nuevo cliente',
    description: 'Registra un nuevo cliente en el sistema de billetera virtual',
  })
  @SwaggerResponse({
    status: 200,
    description: 'Cliente registrado exitosamente',
    type: RegistroClienteResponseDto,
  })
  @SwaggerResponse({
    status: 400,
    description: 'Datos de entrada inválidos',
  })
  @SwaggerResponse({
    status: 409,
    description: 'Cliente ya existe en el sistema',
  })
  @SwaggerResponse({
    status: 503,
    description: 'Servicio de base de datos no disponible',
  })
  async registrarCliente(@Body() dto: RegistroClienteDto) {
    return this.databaseService.registrarCliente(dto);
  }
}
