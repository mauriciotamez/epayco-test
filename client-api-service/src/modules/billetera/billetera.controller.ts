import {
  Controller,
  Post,
  Get,
  Body,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse as SwaggerResponse,
} from '@nestjs/swagger';
import { DatabaseService } from '../database/database.service';
import {
  RecargaBilleteraDto,
  IniciarCompraDto,
  ConfirmarCompraDto,
  ConsultarSaldoDto,
  RecargaBilleteraResponseDto,
  IniciarCompraResponseDto,
  ConfirmarCompraResponseDto,
  ConsultarSaldoResponseDto,
} from './dto/billetera.dto';

@ApiTags('wallet')
@Controller('api/billetera')
export class BilleteraController {
  constructor(private readonly databaseService: DatabaseService) {}

  @Post('recarga')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Recargar billetera',
    description: 'Recarga dinero en la billetera virtual del cliente',
  })
  @SwaggerResponse({
    status: 200,
    description: 'Recarga exitosa',
    type: RecargaBilleteraResponseDto,
  })
  @SwaggerResponse({
    status: 400,
    description: 'Datos de entrada inválidos',
  })
  @SwaggerResponse({
    status: 404,
    description: 'Cliente no encontrado',
  })
  @SwaggerResponse({
    status: 503,
    description: 'Servicio de base de datos no disponible',
  })
  async recargarBilletera(@Body() dto: RecargaBilleteraDto) {
    return this.databaseService.recargarBilletera(dto);
  }

  @Post('compra')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Iniciar compra',
    description: 'Inicia el proceso de compra con token de confirmación',
  })
  @SwaggerResponse({
    status: 200,
    description: 'Compra iniciada exitosamente',
    type: IniciarCompraResponseDto,
  })
  @SwaggerResponse({
    status: 400,
    description: 'Datos de entrada inválidos o saldo insuficiente',
  })
  @SwaggerResponse({
    status: 404,
    description: 'Cliente no encontrado',
  })
  @SwaggerResponse({
    status: 503,
    description: 'Servicio de base de datos no disponible',
  })
  async iniciarCompra(@Body() dto: IniciarCompraDto) {
    return this.databaseService.iniciarCompra(dto);
  }

  @Post('confirmar-compra')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Confirmar compra',
    description: 'Confirma la compra usando el token de 6 dígitos',
  })
  @SwaggerResponse({
    status: 200,
    description: 'Compra confirmada exitosamente',
    type: ConfirmarCompraResponseDto,
  })
  @SwaggerResponse({
    status: 400,
    description: 'Token inválido o sesión expirada',
  })
  @SwaggerResponse({
    status: 404,
    description: 'Sesión de compra no encontrada',
  })
  @SwaggerResponse({
    status: 503,
    description: 'Servicio de base de datos no disponible',
  })
  async confirmarCompra(@Body() dto: ConfirmarCompraDto) {
    return this.databaseService.confirmarCompra(dto);
  }

  @Get('saldo')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Consultar saldo',
    description: 'Consulta el saldo actual de la billetera del cliente',
  })
  @SwaggerResponse({
    status: 200,
    description: 'Consulta de saldo exitosa',
    type: ConsultarSaldoResponseDto,
  })
  @SwaggerResponse({
    status: 400,
    description: 'Datos de entrada inválidos',
  })
  @SwaggerResponse({
    status: 404,
    description: 'Cliente no encontrado',
  })
  @SwaggerResponse({
    status: 503,
    description: 'Servicio de base de datos no disponible',
  })
  async consultarSaldo(@Query() dto: ConsultarSaldoDto) {
    const queryData = {
      documento: dto.documento,
      telefono: dto.telefono,
    };
    return this.databaseService.consultarSaldo(queryData);
  }
}
