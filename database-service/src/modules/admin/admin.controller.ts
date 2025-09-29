import {
  Controller,
  Get,
  Delete,
  Param,
  Query,
  UseGuards,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiQuery,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AdminService } from './admin.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { GetUsersQueryDto, GetTransactionsQueryDto } from './dto/admin.dto';

@ApiTags('admin')
@Controller('admin')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('users')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({
    summary: 'Obtener lista de usuarios',
    description:
      'Obtiene una lista paginada de todos los usuarios registrados en el sistema. Requiere autenticación de administrador.',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    description: 'Número de página',
    example: 1,
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Elementos por página',
    example: 10,
  })
  @ApiQuery({
    name: 'search',
    required: false,
    description: 'Término de búsqueda',
    example: 'Juan',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Lista de usuarios obtenida exitosamente',
    schema: {
      type: 'object',
      properties: {
        exito: { type: 'boolean', example: true },
        mensaje: { type: 'string', example: 'Usuarios obtenidos exitosamente' },
        codigo: { type: 'string', example: 'USUARIOS_OBTENIDOS' },
        datos: {
          type: 'object',
          properties: {
            usuarios: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  _id: { type: 'string', example: '507f1f77bcf86cd799439011' },
                  documento: { type: 'string', example: '12345678' },
                  nombres: { type: 'string', example: 'Juan Carlos Pérez' },
                  email: { type: 'string', example: 'juan.perez@email.com' },
                  telefono: { type: 'string', example: '3001234567' },
                  saldo: { type: 'number', example: 50000 },
                  fechaCreacion: {
                    type: 'string',
                    example: '2024-01-15T10:30:00Z',
                  },
                  fechaActualizacion: {
                    type: 'string',
                    example: '2024-01-15T10:30:00Z',
                  },
                },
              },
            },
            paginacion: {
              type: 'object',
              properties: {
                pagina: { type: 'number', example: 1 },
                limite: { type: 'number', example: 10 },
                total: { type: 'number', example: 150 },
                paginas: { type: 'number', example: 15 },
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
    status: HttpStatus.UNAUTHORIZED,
    description: 'Token de autenticación requerido',
    schema: {
      type: 'object',
      properties: {
        exito: { type: 'boolean', example: false },
        mensaje: {
          type: 'string',
          example: 'Token de autenticación requerido',
        },
        codigo: { type: 'string', example: 'TOKEN_REQUERIDO' },
        datos: { type: 'null', example: null },
        fechaHora: { type: 'string', example: '2024-01-15T10:30:00Z' },
        errores: {
          type: 'array',
          example: ['Debe proporcionar un token de autenticación válido'],
        },
      },
    },
  })
  async getUsers(@Query() query: GetUsersQueryDto) {
    return await this.adminService.getUsers(query);
  }

  @Get('transactions')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({
    summary: 'Obtener lista de transacciones',
    description:
      'Obtiene una lista paginada de todas las transacciones del sistema. Requiere autenticación de administrador.',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    description: 'Número de página',
    example: 1,
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Elementos por página',
    example: 10,
  })
  @ApiQuery({
    name: 'tipo',
    required: false,
    description: 'Tipo de transacción',
    example: 'RECARGA',
  })
  @ApiQuery({
    name: 'documento',
    required: false,
    description: 'Documento del cliente',
    example: '12345678',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Lista de transacciones obtenida exitosamente',
    schema: {
      type: 'object',
      properties: {
        exito: { type: 'boolean', example: true },
        mensaje: {
          type: 'string',
          example: 'Transacciones obtenidas exitosamente',
        },
        codigo: { type: 'string', example: 'TRANSACCIONES_OBTENIDAS' },
        datos: {
          type: 'object',
          properties: {
            transacciones: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  _id: { type: 'string', example: '507f1f77bcf86cd799439011' },
                  documento: { type: 'string', example: '12345678' },
                  tipo: {
                    type: 'string',
                    example: 'RECARGA',
                    enum: ['RECARGA', 'COMPRA'],
                  },
                  valor: { type: 'number', example: 50000 },
                  descripcion: {
                    type: 'string',
                    example: 'Recarga de billetera',
                  },
                  fecha: { type: 'string', example: '2024-01-15T10:30:00Z' },
                  clienteId: {
                    type: 'string',
                    example: '507f1f77bcf86cd799439012',
                  },
                },
              },
            },
            paginacion: {
              type: 'object',
              properties: {
                pagina: { type: 'number', example: 1 },
                limite: { type: 'number', example: 10 },
                total: { type: 'number', example: 1250 },
                paginas: { type: 'number', example: 125 },
              },
            },
          },
        },
        fechaHora: { type: 'string', example: '2024-01-15T10:30:00Z' },
        errores: { type: 'null', example: null },
      },
    },
  })
  async getTransactions(@Query() query: GetTransactionsQueryDto) {
    return await this.adminService.getTransactions(query);
  }

  @Get('stats')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({
    summary: 'Obtener estadísticas del sistema',
    description:
      'Obtiene estadísticas generales del sistema como total de usuarios, transacciones, volumen, etc. Requiere autenticación de administrador.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Estadísticas obtenidas exitosamente',
    schema: {
      type: 'object',
      properties: {
        exito: { type: 'boolean', example: true },
        mensaje: {
          type: 'string',
          example: 'Estadísticas obtenidas exitosamente',
        },
        codigo: { type: 'string', example: 'ESTADISTICAS_OBTENIDAS' },
        datos: {
          type: 'object',
          properties: {
            totalUsuarios: { type: 'number', example: 150 },
            totalTransacciones: { type: 'number', example: 1250 },
            volumenTotal: { type: 'number', example: 50000000 },
            saldoPromedio: { type: 'number', example: 25000 },
            transaccionesHoy: { type: 'number', example: 45 },
            volumenHoy: { type: 'number', example: 1200000 },
          },
        },
        fechaHora: { type: 'string', example: '2024-01-15T10:30:00Z' },
        errores: { type: 'null', example: null },
      },
    },
  })
  async getStats() {
    return await this.adminService.getStats();
  }

  @Delete('users/:id')
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiOperation({
    summary: 'Eliminar usuario',
    description:
      'Elimina un usuario y todas sus transacciones asociadas. Requiere autenticación de administrador.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Usuario eliminado exitosamente',
    schema: {
      type: 'object',
      properties: {
        exito: { type: 'boolean', example: true },
        mensaje: { type: 'string', example: 'Usuario eliminado exitosamente' },
        codigo: { type: 'string', example: 'USUARIO_ELIMINADO' },
        datos: {
          type: 'object',
          properties: {
            usuarioEliminado: {
              type: 'object',
              properties: {
                documento: { type: 'string', example: '12345678' },
                nombres: { type: 'string', example: 'Juan Carlos Pérez' },
                email: { type: 'string', example: 'juan.perez@email.com' },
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
    description: 'Usuario no encontrado',
    schema: {
      type: 'object',
      properties: {
        exito: { type: 'boolean', example: false },
        mensaje: { type: 'string', example: 'Usuario no encontrado' },
        codigo: { type: 'string', example: 'USUARIO_NO_ENCONTRADO' },
        datos: { type: 'null', example: null },
        fechaHora: { type: 'string', example: '2024-01-15T10:30:00Z' },
        errores: {
          type: 'array',
          example: ['El usuario especificado no existe'],
        },
      },
    },
  })
  async deleteUser(@Param('id') id: string) {
    return await this.adminService.deleteUser(id);
  }
}
