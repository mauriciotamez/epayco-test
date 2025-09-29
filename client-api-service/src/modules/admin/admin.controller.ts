import {
  Controller,
  Get,
  Delete,
  Param,
  Query,
  HttpStatus,
  Req,
} from '@nestjs/common';
import { Request } from 'express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiQuery,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AdminService } from './admin.service';

@ApiTags('admin')
@Controller('admin')
@ApiBearerAuth()
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('users')
  @Throttle({ default: { limit: 100, ttl: 60000 } })
  @ApiOperation({
    summary: 'Obtener lista de usuarios',
    description:
      'Obtiene una lista paginada de todos los usuarios registrados en el sistema.',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    description: 'Número de página',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Límite de resultados por página',
  })
  @ApiQuery({
    name: 'search',
    required: false,
    type: String,
    description: 'Término de búsqueda',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Lista de usuarios obtenida exitosamente',
  })
  async getUsers(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
    @Query('search') search: string = '',
    @Req() req: Request
  ) {
    const authHeader = req.headers.authorization;
    return await this.adminService.getUsers(page, limit, search, authHeader);
  }

  @Get('transactions')
  @Throttle({ default: { limit: 100, ttl: 60000 } })
  @ApiOperation({
    summary: 'Obtener historial de transacciones',
    description:
      'Obtiene una lista paginada de todas las transacciones del sistema.',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    description: 'Número de página',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Límite de resultados por página',
  })
  @ApiQuery({
    name: 'tipo',
    required: false,
    type: String,
    description: 'Tipo de transacción',
  })
  @ApiQuery({
    name: 'documento',
    required: false,
    type: String,
    description: 'Documento del cliente',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Historial de transacciones obtenido exitosamente',
  })
  async getTransactions(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
    @Query('tipo') tipo: string = '',
    @Query('documento') documento: string = '',
    @Req() req: Request
  ) {
    const authHeader = req.headers.authorization;
    return await this.adminService.getTransactions(
      page,
      limit,
      tipo,
      documento,
      authHeader
    );
  }

  @Get('stats')
  @Throttle({ default: { limit: 100, ttl: 60000 } })
  @ApiOperation({
    summary: 'Obtener estadísticas del sistema',
    description:
      'Obtiene estadísticas generales del sistema como total de usuarios, transacciones, etc.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Estadísticas obtenidas exitosamente',
  })
  async getStats(@Req() req: Request) {
    const authHeader = req.headers.authorization;
    return await this.adminService.getStats(authHeader);
  }

  @Delete('users/:id')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({
    summary: 'Eliminar usuario',
    description: 'Elimina un usuario del sistema por su ID.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Usuario eliminado exitosamente',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Usuario no encontrado',
  })
  async deleteUser(@Param('id') id: string, @Req() req: Request) {
    const authHeader = req.headers.authorization;
    return await this.adminService.deleteUser(id, authHeader);
  }
}
