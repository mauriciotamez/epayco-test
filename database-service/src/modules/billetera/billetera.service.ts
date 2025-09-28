import {
  Injectable,
  Logger,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel, InjectConnection } from '@nestjs/mongoose';
import { Model, Connection } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';
import { createHash } from 'crypto';

import {
  Transaction,
  TransactionDocument,
  TipoTransaccion,
  EstadoTransaccion,
} from './schemas/transaction.schema';
import {
  Session,
  SessionDocument,
  EstadoSesion,
  SessionHelpers,
} from './schemas/session.schema';
import { ClientesService } from '../clientes/clientes.service';
import { EmailService } from '../email/email.service';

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

@Injectable()
export class BilleteraService {
  private readonly logger = new Logger(BilleteraService.name);

  constructor(
    @InjectModel(Transaction.name)
    private transactionModel: Model<TransactionDocument>,
    @InjectModel(Session.name) private sessionModel: Model<SessionDocument>,
    @InjectConnection() private connection: Connection,
    private clientesService: ClientesService,
    private emailService: EmailService
  ) {}

  async recargarBilletera(dto: RecargaBilleteraDto): Promise<{
    mensaje: string;
    codigo: string;
    datos: RecargaBilleteraResponseDto;
  }> {
    this.logger.log(
      `Iniciando recarga para cliente: ${dto.documento} - Valor: $${dto.valor}`
    );

    const session = await this.connection.startSession();

    try {
      const result = await session.withTransaction(
        async () => {
          const cliente = await this.clientesService.buscarCliente(
            dto.documento,
            dto.telefono
          );
          if (!cliente) {
            throw new NotFoundException('CLIENTE_NO_ENCONTRADO');
          }

          const saldoAnterior = cliente.saldo;
          const nuevoSaldo = saldoAnterior + dto.valor;

          await this.clientesService.actualizarSaldo(
            cliente._id.toString(),
            nuevoSaldo,
            session
          );

          const transaccion = new this.transactionModel({
            clienteId: cliente._id,
            documento: dto.documento.toUpperCase(),
            tipo: TipoTransaccion.RECARGA,
            valor: dto.valor,
            descripcion: `Recarga de billetera por $${dto.valor.toLocaleString('es-CO')} COP`,
            estado: EstadoTransaccion.COMPLETADA,
            saldoAnterior,
            saldoNuevo: nuevoSaldo,
            hash: this.generateTransactionHash({
              documento: dto.documento,
              valor: dto.valor,
              tipo: TipoTransaccion.RECARGA,
              saldoNuevo: nuevoSaldo,
            }),
          });

          const transaccionGuardada = await transaccion.save({ session });

          return {
            transaccionId: transaccionGuardada._id.toString(),
            valorRecargado: dto.valor,
            saldoAnterior,
            nuevoSaldo,
          };
        },
        {
          readConcern: { level: 'majority' },
          writeConcern: { w: 'majority', j: true },
          maxTimeMS: 10000,
        }
      );

      this.logger.log(
        `Recarga completada exitosamente para cliente: ${dto.documento}`
      );

      return {
        mensaje: 'Recarga exitosa',
        codigo: 'RECARGA_EXITOSA',
        datos: result,
      };
    } catch (error) {
      this.logger.error(
        `Error en recarga para cliente ${dto.documento}:`,
        error
      );

      if (error instanceof NotFoundException) {
        throw error;
      }

      const errorMessage = error.message || error.toString() || '';
      const isTransactionError =
        errorMessage.includes(
          'Transaction numbers are only allowed on a replica set'
        ) ||
        errorMessage.includes('replica set member or mongos') ||
        (error.name === 'MongoServerError' &&
          errorMessage.includes('Transaction numbers'));

      if (isTransactionError) {
        this.logger.warn(
          'Transaction not supported, falling back to non-transactional approach'
        );
        return await this.recargarBilleteraSinTransaccion(dto);
      }

      throw new Error('ERROR_RECARGA');
    } finally {
      await session.endSession();
    }
  }

  private async recargarBilleteraSinTransaccion(
    dto: RecargaBilleteraDto
  ): Promise<{
    mensaje: string;
    codigo: string;
    datos: RecargaBilleteraResponseDto;
  }> {
    try {
      const cliente = await this.clientesService.buscarCliente(
        dto.documento,
        dto.telefono
      );
      if (!cliente) {
        throw new NotFoundException('CLIENTE_NO_ENCONTRADO');
      }

      const saldoAnterior = cliente.saldo;
      const nuevoSaldo = saldoAnterior + dto.valor;

      await this.clientesService.actualizarSaldo(
        cliente._id.toString(),
        nuevoSaldo
      );

      const transaccion = new this.transactionModel({
        clienteId: cliente._id,
        documento: dto.documento.toUpperCase(),
        tipo: TipoTransaccion.RECARGA,
        valor: dto.valor,
        descripcion: `Recarga de billetera por $${dto.valor.toLocaleString('es-CO')} COP`,
        estado: EstadoTransaccion.COMPLETADA,
        saldoAnterior,
        saldoNuevo: nuevoSaldo,
        hash: this.generateTransactionHash({
          documento: dto.documento,
          valor: dto.valor,
          tipo: TipoTransaccion.RECARGA,
          saldoNuevo: nuevoSaldo,
        }),
      });

      const transaccionGuardada = await transaccion.save();

      this.logger.log(
        `Recarga completada exitosamente para cliente: ${dto.documento} (sin transacción)`
      );

      return {
        mensaje: 'Recarga exitosa',
        codigo: 'RECARGA_EXITOSA',
        datos: {
          transaccionId: transaccionGuardada._id.toString(),
          valorRecargado: dto.valor,
          saldoAnterior,
          nuevoSaldo,
        },
      };
    } catch (error) {
      this.logger.error(
        `Error en recarga sin transacción para cliente ${dto.documento}:`,
        error
      );
      throw error;
    }
  }

  async iniciarCompra(dto: IniciarCompraDto): Promise<{
    mensaje: string;
    codigo: string;
    datos: IniciarCompraResponseDto;
  }> {
    this.logger.log(
      `Iniciando compra para cliente: ${dto.documento} - Valor: $${dto.valor}`
    );

    try {
      const cliente = await this.clientesService.buscarCliente(
        dto.documento,
        dto.telefono
      );
      if (!cliente) {
        throw new NotFoundException('CLIENTE_NO_ENCONTRADO');
      }

      if (cliente.saldo < dto.valor) {
        this.logger.warn(
          `Fondos insuficientes para cliente ${dto.documento}. Saldo: $${cliente.saldo}, Compra: $${dto.valor}`
        );
        throw new BadRequestException('FONDOS_INSUFICIENTES');
      }

      const idSesion = uuidv4();
      const tokenConfirmacion = this.generateConfirmationToken();

      const sesion = new this.sessionModel({
        idSesion,
        clienteId: cliente._id,
        documento: dto.documento.toUpperCase(),
        valor: dto.valor,
        descripcion: dto.descripcion,
        tokenConfirmacion,
        estado: EstadoSesion.ACTIVA,
        fechaExpiracion: new Date(Date.now() + 5 * 60 * 1000), // 5 minutes from now
      });

      const sesionGuardada = await sesion.save();

      this.emailService
        .sendConfirmationToken({
          nombres: cliente.nombres,
          token: tokenConfirmacion,
          valor: dto.valor,
          descripcion: dto.descripcion,
          idSesion,
          email: cliente.email,
        })
        .catch(error => {
          this.logger.error(
            `Error enviando token por email a ${cliente.email}:`,
            error
          );
        });

      this.logger.log(
        `Compra iniciada exitosamente para cliente: ${dto.documento}, Sesión: ${idSesion}`
      );

      return {
        mensaje: 'Se ha enviado un correo con el código de confirmación',
        codigo: 'COMPRA_INICIADA',
        datos: {
          idSesion,
          valor: dto.valor,
          descripcion: dto.descripcion,
          expiraEn: sesionGuardada.fechaExpiracion.toISOString(),
        },
      };
    } catch (error) {
      this.logger.error(
        `Error iniciando compra para cliente ${dto.documento}:`,
        error
      );

      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }

      throw new Error('ERROR_INTERNO');
    }
  }

  async confirmarCompra(dto: ConfirmarCompraDto): Promise<{
    mensaje: string;
    codigo: string;
    datos: ConfirmarCompraResponseDto;
  }> {
    this.logger.log(`Confirmando compra - Sesión: ${dto.idSesion}`);

    const session = await this.connection.startSession();

    try {
      const result = await session.withTransaction(
        async () => {
          const sesion = await this.sessionModel
            .findOne({
              idSesion: dto.idSesion,
              estado: EstadoSesion.ACTIVA,
            })
            .session(session);

          if (!sesion) {
            throw new NotFoundException('SESION_NO_ENCONTRADA');
          }

          if (SessionHelpers.isExpired(sesion)) {
            await this.sessionModel.updateOne(
              { _id: sesion._id },
              { estado: EstadoSesion.EXPIRADA },
              { session }
            );
            throw new BadRequestException('TOKEN_EXPIRADO');
          }

          if (!SessionHelpers.canAttemptConfirmation(sesion)) {
            throw new BadRequestException('TOKEN_EXPIRADO');
          }

          if (sesion.tokenConfirmacion !== dto.token) {
            await this.sessionModel.updateOne(
              { _id: sesion._id },
              { $inc: { intentosConfirmacion: 1 } },
              { session }
            );
            throw new BadRequestException('TOKEN_INVALIDO');
          }

          const cliente = await this.clientesService.buscarClientePorId(
            sesion.clienteId.toString()
          );
          if (!cliente) {
            throw new NotFoundException('CLIENTE_NO_ENCONTRADO');
          }

          if (cliente.saldo < sesion.valor) {
            throw new BadRequestException('FONDOS_INSUFICIENTES');
          }

          const saldoAnterior = cliente.saldo;
          const nuevoSaldo = saldoAnterior - sesion.valor;

          await this.clientesService.actualizarSaldo(
            cliente._id.toString(),
            nuevoSaldo,
            session
          );

          const transaccion = new this.transactionModel({
            clienteId: cliente._id,
            documento: cliente.documento,
            tipo: TipoTransaccion.COMPRA,
            valor: sesion.valor,
            descripcion: sesion.descripcion,
            estado: EstadoTransaccion.COMPLETADA,
            idSesion: dto.idSesion,
            tokenConfirmacion: dto.token,
            saldoAnterior,
            saldoNuevo: nuevoSaldo,
            hash: this.generateTransactionHash({
              documento: cliente.documento,
              valor: sesion.valor,
              tipo: TipoTransaccion.COMPRA,
              saldoNuevo: nuevoSaldo,
            }),
          });

          const transaccionGuardada = await transaccion.save({ session });

          await this.sessionModel.updateOne(
            { _id: sesion._id },
            { estado: EstadoSesion.CONFIRMADA },
            { session }
          );

          return {
            transaccionId: transaccionGuardada._id.toString(),
            valor: sesion.valor,
            saldoAnterior,
            nuevoSaldo,
            descripcion: sesion.descripcion,
          };
        },
        {
          readConcern: { level: 'majority' },
          writeConcern: { w: 'majority', j: true },
          maxTimeMS: 10000,
        }
      );

      this.logger.log(
        `Compra confirmada exitosamente - Sesión: ${dto.idSesion}`
      );

      return {
        mensaje: 'Pago confirmado exitosamente',
        codigo: 'PAGO_CONFIRMADO',
        datos: result,
      };
    } catch (error) {
      this.logger.error(
        `Error confirmando compra - Sesión ${dto.idSesion}:`,
        error
      );

      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }

      if (
        error.message &&
        error.message.includes(
          'Transaction numbers are only allowed on a replica set'
        )
      ) {
        this.logger.warn(
          'Transaction not supported, falling back to non-transactional approach'
        );
        return await this.confirmarCompraSinTransaccion(dto);
      }

      if (
        error.name === 'MongoServerError' &&
        error.message &&
        error.message.includes(
          'Transaction numbers are only allowed on a replica set'
        )
      ) {
        this.logger.warn(
          'MongoDB transaction not supported, falling back to non-transactional approach'
        );
        return await this.confirmarCompraSinTransaccion(dto);
      }

      throw new Error('ERROR_INTERNO');
    } finally {
      await session.endSession();
    }
  }

  private async confirmarCompraSinTransaccion(
    dto: ConfirmarCompraDto
  ): Promise<{
    mensaje: string;
    codigo: string;
    datos: ConfirmarCompraResponseDto;
  }> {
    try {
      const sesion = await this.sessionModel.findOne({
        idSesion: dto.idSesion,
        estado: EstadoSesion.ACTIVA,
      });

      if (!sesion) {
        throw new NotFoundException('SESION_NO_ENCONTRADA');
      }

      if (SessionHelpers.isExpired(sesion)) {
        await this.sessionModel.updateOne(
          { _id: sesion._id },
          { estado: EstadoSesion.EXPIRADA }
        );
        throw new BadRequestException('TOKEN_EXPIRADO');
      }

      if (!SessionHelpers.canAttemptConfirmation(sesion)) {
        throw new BadRequestException('TOKEN_EXPIRADO');
      }

      if (sesion.tokenConfirmacion !== dto.token) {
        await this.sessionModel.updateOne(
          { _id: sesion._id },
          { $inc: { intentosConfirmacion: 1 } }
        );
        throw new BadRequestException('TOKEN_INVALIDO');
      }

      const cliente = await this.clientesService.buscarClientePorId(
        sesion.clienteId.toString()
      );
      if (!cliente) {
        throw new NotFoundException('CLIENTE_NO_ENCONTRADO');
      }

      if (cliente.saldo < sesion.valor) {
        throw new BadRequestException('FONDOS_INSUFICIENTES');
      }

      const saldoAnterior = cliente.saldo;
      const nuevoSaldo = saldoAnterior - sesion.valor;

      await this.clientesService.actualizarSaldo(
        cliente._id.toString(),
        nuevoSaldo
      );

      const transaccion = new this.transactionModel({
        clienteId: cliente._id,
        documento: cliente.documento,
        tipo: TipoTransaccion.COMPRA,
        valor: sesion.valor,
        descripcion: sesion.descripcion,
        estado: EstadoTransaccion.COMPLETADA,
        idSesion: dto.idSesion,
        tokenConfirmacion: dto.token,
        saldoAnterior,
        saldoNuevo: nuevoSaldo,
        hash: this.generateTransactionHash({
          documento: cliente.documento,
          valor: sesion.valor,
          tipo: TipoTransaccion.COMPRA,
          saldoNuevo: nuevoSaldo,
        }),
      });

      const transaccionGuardada = await transaccion.save();

      await this.sessionModel.updateOne(
        { _id: sesion._id },
        { estado: EstadoSesion.CONFIRMADA }
      );

      this.logger.log(
        `Compra confirmada exitosamente - Sesión: ${dto.idSesion} (sin transacción)`
      );

      return {
        mensaje: 'Pago confirmado exitosamente',
        codigo: 'PAGO_CONFIRMADO',
        datos: {
          transaccionId: transaccionGuardada._id.toString(),
          valor: sesion.valor,
          saldoAnterior,
          nuevoSaldo,
          descripcion: sesion.descripcion,
        },
      };
    } catch (error) {
      this.logger.error(
        `Error confirmando compra sin transacción - Sesión ${dto.idSesion}:`,
        error
      );
      throw error;
    }
  }

  async consultarSaldo(dto: ConsultarSaldoDto): Promise<{
    mensaje: string;
    codigo: string;
    datos: ConsultarSaldoResponseDto;
  }> {
    this.logger.log(`Consultando saldo para cliente: ${dto.documento}`);

    try {
      const cliente = await this.clientesService.buscarCliente(
        dto.documento,
        dto.telefono
      );
      if (!cliente) {
        throw new NotFoundException('CLIENTE_NO_ENCONTRADO');
      }

      const ultimaTransaccion = await this.transactionModel
        .findOne({
          clienteId: cliente._id,
          estado: EstadoTransaccion.COMPLETADA,
        })
        .sort({ fechaCreacion: -1 })
        .lean();

      const ultimaTransaccionData = ultimaTransaccion
        ? {
            fecha: ultimaTransaccion.fechaCreacion.toISOString(),
            tipo: ultimaTransaccion.tipo,
            valor: ultimaTransaccion.valor,
          }
        : null;

      return {
        mensaje: 'Saldo consultado exitosamente',
        codigo: 'CONSULTA_EXITOSA',
        datos: {
          documento: cliente.documento,
          nombres: cliente.nombres,
          saldo: cliente.saldo,
          ultimaTransaccion: ultimaTransaccionData,
        },
      };
    } catch (error) {
      this.logger.error(
        `Error consultando saldo para cliente ${dto.documento}:`,
        error
      );

      if (error instanceof NotFoundException) {
        throw error;
      }

      throw new Error('ERROR_INTERNO');
    }
  }

  public generateConfirmationToken(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  private generateTransactionHash(data: {
    documento: string;
    valor: number;
    tipo: string;
    saldoNuevo: number;
  }): string {
    const hashData = `${data.documento}:${data.valor}:${data.tipo}:${data.saldoNuevo}:${Date.now()}`;
    return createHash('sha256').update(hashData).digest('hex');
  }

  async getTransactionStats(): Promise<{
    totalTransactions: number;
    completedTransactions: number;
    totalVolume: number;
  }> {
    try {
      const [totalTransactions, completedTransactions, volumeResult] =
        await Promise.all([
          this.transactionModel.countDocuments(),
          this.transactionModel.countDocuments({
            estado: EstadoTransaccion.COMPLETADA,
          }),
          this.transactionModel.aggregate([
            { $match: { estado: EstadoTransaccion.COMPLETADA } },
            { $group: { _id: null, total: { $sum: '$valor' } } },
          ]),
        ]);

      return {
        totalTransactions,
        completedTransactions,
        totalVolume: volumeResult[0]?.total || 0,
      };
    } catch (error) {
      this.logger.error('Error getting transaction stats:', error);
      return {
        totalTransactions: 0,
        completedTransactions: 0,
        totalVolume: 0,
      };
    }
  }

  async getActiveSessions(): Promise<number> {
    try {
      return await this.sessionModel.countDocuments({
        estado: EstadoSesion.ACTIVA,
      });
    } catch (error) {
      this.logger.error('Error getting active sessions count:', error);
      return 0;
    }
  }
}
