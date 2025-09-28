import { Injectable, ConflictException, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Cliente, ClienteDocument } from './schemas/cliente.schema';
import {
  RegistroClienteDto,
  RegistroClienteResponseDto,
} from './dto/registro-cliente.dto';
import { EmailService } from '../email/email.service';

@Injectable()
export class ClientesService {
  private readonly logger = new Logger(ClientesService.name);

  constructor(
    @InjectModel(Cliente.name) private clienteModel: Model<ClienteDocument>,
    private emailService: EmailService
  ) {}

  async registrarCliente(dto: RegistroClienteDto): Promise<{
    mensaje: string;
    codigo: string;
    datos: RegistroClienteResponseDto;
  }> {
    this.logger.log(`Iniciando registro de cliente: ${dto.documento}`);

    try {
      const clienteExistente = await this.clienteModel.findOne({
        $or: [{ documento: dto.documento }, { email: dto.email.toLowerCase() }],
      });

      if (clienteExistente) {
        if (clienteExistente.documento === dto.documento) {
          this.logger.warn(`Cliente ya existe con documento: ${dto.documento}`);
          throw new ConflictException('CLIENTE_YA_EXISTE');
        }
        if (clienteExistente.email === dto.email.toLowerCase()) {
          this.logger.warn(`Cliente ya existe con email: ${dto.email}`);
          throw new ConflictException('CLIENTE_YA_EXISTE');
        }
      }

      const now = new Date();
      const nuevoCliente = new this.clienteModel({
        documento: dto.documento.toUpperCase(),
        nombres: dto.nombres.trim(),
        email: dto.email.toLowerCase().trim(),
        telefono: dto.telefono.trim(),
        saldo: 0.0,
        fechaCreacion: now,
        fechaActualizacion: now,
      });

      const clienteGuardado = await nuevoCliente.save();

      this.emailService
        .sendWelcomeEmail(clienteGuardado.email, clienteGuardado.nombres)
        .catch(error => {
          this.logger.error(
            `Error enviando email de bienvenida a ${clienteGuardado.email}:`,
            error
          );
        });

      this.logger.log(
        `Cliente registrado exitosamente: ${clienteGuardado.documento}`
      );

      return {
        mensaje: 'Cliente registrado exitosamente',
        codigo: 'CLIENTE_REGISTRADO',
        datos: {
          documento: clienteGuardado.documento,
          nombres: clienteGuardado.nombres,
          email: clienteGuardado.email,
          saldoInicial: clienteGuardado.saldo,
        },
      };
    } catch (error) {
      if (error instanceof ConflictException) {
        throw error;
      }

      if (error.code === 11000) {
        const field = Object.keys(error.keyPattern)[0];
        this.logger.error(`Duplicate key error on field: ${field}`, error);
        throw new ConflictException('CLIENTE_YA_EXISTE');
      }

      this.logger.error(`Error registrando cliente ${dto.documento}:`, error);
      throw new Error('ERROR_INTERNO');
    }
  }

  async buscarCliente(
    documento: string,
    telefono: string
  ): Promise<ClienteDocument | null> {
    try {
      const cliente = await this.clienteModel.findOne({
        documento: documento.toUpperCase(),
        telefono: telefono.trim(),
      });

      return cliente;
    } catch (error) {
      this.logger.error(`Error buscando cliente ${documento}:`, error);
      return null;
    }
  }

  async buscarClientePorId(clienteId: string): Promise<ClienteDocument | null> {
    try {
      const cliente = await this.clienteModel.findById(clienteId);
      return cliente;
    } catch (error) {
      this.logger.error(`Error buscando cliente por ID ${clienteId}:`, error);
      return null;
    }
  }

  async actualizarSaldo(
    clienteId: string,
    nuevoSaldo: number,
    session?: any
  ): Promise<ClienteDocument> {
    try {
      const options = session ? { session, new: true } : { new: true };

      const clienteActualizado = await this.clienteModel.findByIdAndUpdate(
        clienteId,
        {
          saldo: nuevoSaldo,
          fechaActualizacion: new Date(),
        },
        options
      );

      if (!clienteActualizado) {
        throw new Error('CLIENTE_NO_ENCONTRADO');
      }

      return clienteActualizado;
    } catch (error) {
      this.logger.error(
        `Error actualizando saldo del cliente ${clienteId}:`,
        error
      );

      if (
        error.message &&
        error.message.includes(
          'Transaction numbers are only allowed on a replica set'
        )
      ) {
        this.logger.warn(
          'Transaction not supported, falling back to non-transactional approach'
        );
        const clienteActualizado = await this.clienteModel.findByIdAndUpdate(
          clienteId,
          {
            saldo: nuevoSaldo,
            fechaActualizacion: new Date(),
          },
          { new: true }
        );

        if (!clienteActualizado) {
          throw new Error('CLIENTE_NO_ENCONTRADO');
        }

        return clienteActualizado;
      }

      throw error;
    }
  }

  async getClientesCount(): Promise<number> {
    try {
      return await this.clienteModel.countDocuments();
    } catch (error) {
      this.logger.error('Error getting clients count:', error);
      return 0;
    }
  }

  async getClientesWithBalance(): Promise<number> {
    try {
      return await this.clienteModel.countDocuments({ saldo: { $gt: 0 } });
    } catch (error) {
      this.logger.error('Error getting clients with balance:', error);
      return 0;
    }
  }
}
