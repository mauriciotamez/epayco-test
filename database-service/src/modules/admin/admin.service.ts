import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Cliente } from '../clientes/schemas/cliente.schema';
import { Transaction } from '../billetera/schemas/transaction.schema';
import { Session } from '../billetera/schemas/session.schema';
import {
  GetUsersQueryDto,
  GetTransactionsQueryDto,
  UserResponseDto,
  TransactionResponseDto,
  StatsResponseDto,
} from './dto/admin.dto';

@Injectable()
export class AdminService {
  constructor(
    @InjectModel(Cliente.name) private clienteModel: Model<Cliente>,
    @InjectModel(Transaction.name) private transactionModel: Model<Transaction>,
    @InjectModel(Session.name) private sessionModel: Model<Session>
  ) {}

  async getUsers(query: GetUsersQueryDto) {
    const { page = 1, limit = 10, search } = query;
    const skip = (page - 1) * limit;

    let filter = {};
    if (search) {
      filter = {
        $or: [
          { documento: { $regex: search, $options: 'i' } },
          { nombres: { $regex: search, $options: 'i' } },
          { email: { $regex: search, $options: 'i' } },
          { telefono: { $regex: search, $options: 'i' } },
        ],
      };
    }

    const [users, total] = await Promise.all([
      this.clienteModel
        .find(filter)
        .select('-__v')
        .sort({ fechaCreacion: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      this.clienteModel.countDocuments(filter),
    ]);

    const formattedUsers: UserResponseDto[] = users.map(user => ({
      _id: user._id.toString(),
      documento: user.documento,
      nombres: user.nombres,
      email: user.email,
      telefono: user.telefono,
      saldo: user.saldo,
      fechaCreacion: user.fechaCreacion.toISOString(),
      fechaActualizacion: user.fechaActualizacion.toISOString(),
    }));

    return {
      exito: true,
      mensaje: 'Usuarios obtenidos exitosamente',
      codigo: 'USUARIOS_OBTENIDOS',
      datos: {
        usuarios: formattedUsers,
        paginacion: {
          pagina: page,
          limite: limit,
          total: total,
          paginas: Math.ceil(total / limit),
        },
      },
      fechaHora: new Date().toISOString(),
      errores: null,
    };
  }

  async getTransactions(query: GetTransactionsQueryDto) {
    const { page = 1, limit = 10, tipo, documento } = query;
    const skip = (page - 1) * limit;

    const filter: Record<string, any> = {};
    if (tipo) {
      filter.tipo = tipo;
    }
    if (documento) {
      filter.documento = documento;
    }

    const [transactions, total] = await Promise.all([
      this.transactionModel
        .find(filter)
        .select('-__v')
        .sort({ fecha: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      this.transactionModel.countDocuments(filter),
    ]);

    const formattedTransactions: TransactionResponseDto[] = transactions.map(
      transaction => ({
        _id: transaction._id.toString(),
        documento: transaction.documento,
        tipo: transaction.tipo,
        valor: transaction.valor,
        descripcion: transaction.descripcion,
        fecha: transaction.fechaCreacion.toISOString(),
        clienteId: transaction.clienteId.toString(),
      })
    );

    return {
      exito: true,
      mensaje: 'Transacciones obtenidas exitosamente',
      codigo: 'TRANSACCIONES_OBTENIDAS',
      datos: {
        transacciones: formattedTransactions,
        paginacion: {
          pagina: page,
          limite: limit,
          total: total,
          paginas: Math.ceil(total / limit),
        },
      },
      fechaHora: new Date().toISOString(),
      errores: null,
    };
  }

  async getStats(): Promise<StatsResponseDto> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [
      totalUsuarios,
      totalTransacciones,
      volumenTotal,
      saldoPromedio,
      transaccionesHoy,
      volumenHoy,
    ] = await Promise.all([
      this.clienteModel.countDocuments(),
      this.transactionModel.countDocuments(),
      this.transactionModel
        .aggregate([{ $group: { _id: null, total: { $sum: '$valor' } } }])
        .then(result => result[0]?.total || 0),
      this.clienteModel
        .aggregate([{ $group: { _id: null, promedio: { $avg: '$saldo' } } }])
        .then(result => Math.round(result[0]?.promedio || 0)),
      this.transactionModel.countDocuments({
        fecha: { $gte: today },
      }),
      this.transactionModel
        .aggregate([
          { $match: { fecha: { $gte: today } } },
          { $group: { _id: null, total: { $sum: '$valor' } } },
        ])
        .then(result => result[0]?.total || 0),
    ]);

    return {
      exito: true,
      mensaje: 'Estadísticas obtenidas exitosamente',
      codigo: 'ESTADISTICAS_OBTENIDAS',
      datos: {
        totalUsuarios,
        totalTransacciones,
        volumenTotal,
        saldoPromedio,
        transaccionesHoy,
        volumenHoy,
      },
      fechaHora: new Date().toISOString(),
      errores: null,
    };
  }

  async deleteUser(userId: string) {
    const user = await this.clienteModel.findById(userId);
    if (!user) {
      return {
        exito: false,
        mensaje: 'Usuario no encontrado',
        codigo: 'USUARIO_NO_ENCONTRADO',
        datos: null,
        fechaHora: new Date().toISOString(),
        errores: ['El usuario especificado no existe'],
      };
    }

    // Delete user and related data
    await Promise.all([
      this.clienteModel.findByIdAndDelete(userId),
      this.transactionModel.deleteMany({ clienteId: userId }),
      this.sessionModel.deleteMany({ clienteId: userId }),
    ]);

    return {
      exito: true,
      mensaje: 'Usuario eliminado exitosamente',
      codigo: 'USUARIO_ELIMINADO',
      datos: {
        usuarioEliminado: {
          documento: user.documento,
          nombres: user.nombres,
          email: user.email,
        },
      },
      fechaHora: new Date().toISOString(),
      errores: null,
    };
  }
}
