import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken, getConnectionToken } from '@nestjs/mongoose';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { BilleteraService } from './billetera.service';
import { Transaction } from './schemas/transaction.schema';
import { Session } from './schemas/session.schema';
import { ClientesService } from '../clientes/clientes.service';
import { EmailService } from '../email/email.service';
import { MockFactory } from '../../../test/helpers/mock-factory';
import { TestDataFactory } from '../../../test/helpers/test-data.factory';

describe('BilleteraService', () => {
  let service: BilleteraService;
  let transactionModel: any;
  let sessionModel: any;
  let connection: any;
  let clientesService: any;
  let emailService: any;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BilleteraService,
        {
          provide: getModelToken(Transaction.name),
          useValue: MockFactory.createMockTransactionModel(),
        },
        {
          provide: getModelToken(Session.name),
          useValue: MockFactory.createMockSessionModel(),
        },
        {
          provide: getConnectionToken(),
          useValue: MockFactory.createMockConnection(),
        },
        {
          provide: ClientesService,
          useValue: MockFactory.createMockClienteService(),
        },
        {
          provide: EmailService,
          useValue: MockFactory.createMockEmailService(),
        },
      ],
    }).compile();

    service = module.get<BilleteraService>(BilleteraService);
    transactionModel = module.get(getModelToken(Transaction.name));
    sessionModel = module.get(getModelToken(Session.name));
    connection = module.get(getConnectionToken());
    clientesService = module.get(ClientesService);
    emailService = module.get(EmailService);
  });

  afterEach(() => {});

  describe('recargarBilletera', () => {
    it('should recharge wallet successfully', async () => {
      // Arrange
      const recargaData = TestDataFactory.createRecarga({ valor: 50000 });
      const mockCliente = MockFactory.createMockClienteDocument({
        documento: recargaData.documento,
        telefono: recargaData.telefono,
        saldo: 25000,
      });
      const mockTransaction = MockFactory.createMockTransactionDocument({
        valor: recargaData.valor,
        tipo: 'RECARGA',
        saldoAnterior: 25000,
        saldoNuevo: 75000,
      });

      clientesService.buscarCliente.mockResolvedValue(mockCliente);
      clientesService.actualizarSaldo.mockImplementation(
        (clienteId, nuevoSaldo, session) => {
          console.log(
            'actualizarSaldo called with:',
            clienteId,
            nuevoSaldo,
            session
          );
          const result = {
            ...mockCliente,
            saldo: nuevoSaldo,
            _id: mockCliente._id,
          };
          console.log('actualizarSaldo returning:', result);
          return Promise.resolve(result);
        }
      );

      // Add debugging to see what's happening when the mock is called
      clientesService.buscarCliente.mockImplementation((doc, tel) => {
        console.log('buscarCliente called with:', doc, tel);
        console.log('Returning mock cliente:', mockCliente);
        return Promise.resolve(mockCliente);
      });

      console.log('Mock cliente:', mockCliente);
      console.log('Mock cliente _id:', mockCliente._id);
      console.log(
        'clientesService.buscarCliente:',
        clientesService.buscarCliente
      );
      console.log(
        'clientesService.buscarCliente.mockResolvedValue:',
        clientesService.buscarCliente.mockResolvedValue
      );

      const mockSession = {
        withTransaction: jest.fn().mockImplementation(async callback => {
          console.log('Inside withTransaction callback');
          const result = await callback();
          console.log('Transaction callback result:', result);
          return result;
        }),
        endSession: jest.fn(),
      };
      connection.startSession.mockResolvedValue(mockSession);

      transactionModel.create.mockImplementation(data => ({
        ...data,
        save: jest.fn().mockResolvedValue(mockTransaction),
      }));

      // Act
      const result = await service.recargarBilletera(recargaData);

      // Assert
      expect(result).toEqual({
        mensaje: 'Recarga exitosa',
        codigo: 'RECARGA_EXITOSA',
        datos: {
          transaccionId: '507f1f77bcf86cd799439011',
          valorRecargado: recargaData.valor,
          saldoAnterior: 25000,
          nuevoSaldo: 75000,
        },
      });

      expect(clientesService.buscarCliente).toHaveBeenCalledWith(
        recargaData.documento,
        recargaData.telefono
      );
      expect(clientesService.actualizarSaldo).toHaveBeenCalledWith(
        mockCliente._id.toString(),
        75000,
        mockSession
      );
      expect(transactionModel).toHaveBeenCalled();
    });

    it('should throw NotFoundException when client not found', async () => {
      // Arrange
      const recargaData = TestDataFactory.createRecarga();
      clientesService.buscarCliente.mockResolvedValue(null);

      const mockSession = {
        withTransaction: jest.fn().mockImplementation(async callback => {
          return await callback();
        }),
        endSession: jest.fn(),
      };
      connection.startSession.mockResolvedValue(mockSession);

      // Act & Assert
      await expect(service.recargarBilletera(recargaData)).rejects.toThrow(
        NotFoundException
      );
    });

    it('should handle transaction errors gracefully', async () => {
      // Arrange
      const recargaData = TestDataFactory.createRecarga();
      clientesService.buscarCliente.mockRejectedValue(
        new Error('Database error')
      );

      const mockSession = {
        withTransaction: jest.fn().mockImplementation(async callback => {
          return await callback();
        }),
        endSession: jest.fn(),
      };
      connection.startSession.mockResolvedValue(mockSession);

      // Act & Assert
      await expect(service.recargarBilletera(recargaData)).rejects.toThrow(
        'ERROR_RECARGA'
      );
    });
  });

  describe('iniciarCompra', () => {
    it('should start purchase successfully', async () => {
      // Arrange
      const compraData = TestDataFactory.createCompra({ valor: 25000 });
      const mockCliente = MockFactory.createMockClienteDocument({
        documento: compraData.documento,
        telefono: compraData.telefono,
        saldo: 100000,
      });
      MockFactory.createMockSessionDocument({
        idSesion: 'uuid-session-id',
        valor: compraData.valor,
        descripcion: compraData.descripcion,
      });

      clientesService.buscarCliente.mockResolvedValue(mockCliente);
      emailService.sendConfirmationToken.mockResolvedValue(true);

      // Act
      const result = await service.iniciarCompra(compraData);

      // Assert
      expect(result.mensaje).toBe(
        'Se ha enviado un correo con el código de confirmación'
      );
      expect(result.codigo).toBe('COMPRA_INICIADA');
      expect(result.datos.valor).toBe(compraData.valor);
      expect(result.datos.descripcion).toBe(compraData.descripcion);
      expect(result.datos.idSesion).toBeDefined();
      expect(result.datos.expiraEn).toBeDefined();
      expect(new Date(result.datos.expiraEn)).toBeInstanceOf(Date);

      expect(clientesService.buscarCliente).toHaveBeenCalledWith(
        compraData.documento,
        compraData.telefono
      );
      expect(sessionModel).toHaveBeenCalled();
      expect(emailService.sendConfirmationToken).toHaveBeenCalled();
    });

    it('should throw NotFoundException when client not found', async () => {
      // Arrange
      const compraData = TestDataFactory.createCompra();
      clientesService.buscarCliente.mockResolvedValue(null);

      // Act & Assert
      await expect(service.iniciarCompra(compraData)).rejects.toThrow(
        NotFoundException
      );
    });

    it('should throw BadRequestException when insufficient funds', async () => {
      // Arrange
      const compraData = TestDataFactory.createCompra({ valor: 200000 });
      const mockCliente = MockFactory.createMockClienteDocument({
        documento: compraData.documento,
        telefono: compraData.telefono,
        saldo: 50000, // Less than purchase amount
      });

      clientesService.buscarCliente.mockResolvedValue(mockCliente);

      // Act & Assert
      await expect(service.iniciarCompra(compraData)).rejects.toThrow(
        BadRequestException
      );
    });

    it('should not block purchase if email fails', async () => {
      // Arrange
      const compraData = TestDataFactory.createCompra({ valor: 25000 });
      const mockCliente = MockFactory.createMockClienteDocument({
        documento: compraData.documento,
        telefono: compraData.telefono,
        saldo: 100000,
      });
      const mockSession = MockFactory.createMockSessionDocument();

      clientesService.buscarCliente.mockResolvedValue(mockCliente);
      sessionModel.create.mockImplementation(data => ({
        ...data,
        save: jest.fn().mockResolvedValue({
          ...mockSession,
          fechaExpiracion: mockSession.fechaExpiracion,
        }),
      }));
      emailService.sendConfirmationToken.mockRejectedValue(
        new Error('Email service down')
      );

      // Act
      const result = await service.iniciarCompra(compraData);

      // Assert
      expect(result.codigo).toBe('COMPRA_INICIADA');
      expect(emailService.sendConfirmationToken).toHaveBeenCalled();
    });
  });

  describe('confirmarCompra', () => {
    it('should confirm purchase successfully', async () => {
      // Arrange
      const confirmacionData = TestDataFactory.createConfirmacion();
      const mockSession = MockFactory.createMockSessionDocument({
        idSesion: confirmacionData.idSesion,
        tokenConfirmacion: confirmacionData.token,
        valor: 25000,
        estado: 'ACTIVA',
      });
      const mockCliente = MockFactory.createMockClienteDocument({
        saldo: 100000,
      });
      const mockTransaction = MockFactory.createMockTransactionDocument({
        tipo: 'COMPRA',
        valor: 25000,
        saldoAnterior: 100000,
        saldoNuevo: 75000,
      });

      sessionModel.findOne.mockReturnValue({
        session: jest.fn().mockResolvedValue(mockSession),
      });
      clientesService.buscarClientePorId.mockResolvedValue(mockCliente);
      clientesService.actualizarSaldo.mockResolvedValue({
        ...mockCliente,
        saldo: 75000,
      });

      const mockSessionTransaction = {
        withTransaction: jest.fn().mockImplementation(async callback => {
          return await callback();
        }),
        endSession: jest.fn(),
      };
      connection.startSession.mockResolvedValue(mockSessionTransaction);

      transactionModel.create.mockImplementation(data => ({
        ...data,
        save: jest.fn().mockResolvedValue(mockTransaction),
      }));
      sessionModel.updateOne.mockResolvedValue({});

      // Act
      const result = await service.confirmarCompra(confirmacionData);

      // Assert
      expect(result).toEqual({
        mensaje: 'Pago confirmado exitosamente',
        codigo: 'PAGO_CONFIRMADO',
        datos: {
          transaccionId: '507f1f77bcf86cd799439011',
          valor: 25000,
          saldoAnterior: 100000,
          nuevoSaldo: 75000,
          descripcion: mockSession.descripcion,
        },
      });

      expect(sessionModel.findOne).toHaveBeenCalledWith({
        idSesion: confirmacionData.idSesion,
        estado: 'ACTIVA',
      });
      expect(clientesService.actualizarSaldo).toHaveBeenCalledWith(
        mockCliente._id.toString(),
        75000,
        mockSessionTransaction
      );
    });

    it('should throw NotFoundException when session not found', async () => {
      // Arrange
      const confirmacionData = TestDataFactory.createConfirmacion();
      sessionModel.findOne.mockReturnValue({
        session: jest.fn().mockResolvedValue(null),
      });

      const mockSessionTransaction = {
        withTransaction: jest.fn().mockImplementation(async callback => {
          return await callback();
        }),
        endSession: jest.fn(),
      };
      connection.startSession.mockResolvedValue(mockSessionTransaction);

      // Act & Assert
      await expect(service.confirmarCompra(confirmacionData)).rejects.toThrow(
        NotFoundException
      );
    });

    it('should throw BadRequestException when token is invalid', async () => {
      // Arrange
      const confirmacionData = TestDataFactory.createConfirmacion({
        token: '999999',
      });
      const mockSession = MockFactory.createMockSessionDocument({
        idSesion: confirmacionData.idSesion,
        tokenConfirmacion: '123456', // Different token
        estado: 'ACTIVA',
      });

      const mockSessionTransaction = {
        withTransaction: jest.fn().mockImplementation(async callback => {
          return await callback();
        }),
        endSession: jest.fn(),
      };
      connection.startSession.mockResolvedValue(mockSessionTransaction);

      sessionModel.findOne.mockReturnValue({
        session: jest.fn().mockResolvedValue(mockSession),
      });
      sessionModel.updateOne.mockResolvedValue({});

      // Act & Assert
      await expect(service.confirmarCompra(confirmacionData)).rejects.toThrow(
        BadRequestException
      );
    });

    it('should throw BadRequestException when insufficient funds during confirmation', async () => {
      // Arrange
      const confirmacionData = TestDataFactory.createConfirmacion();
      const mockSession = MockFactory.createMockSessionDocument({
        idSesion: confirmacionData.idSesion,
        tokenConfirmacion: confirmacionData.token,
        valor: 200000,
        estado: 'ACTIVA',
      });
      const mockCliente = MockFactory.createMockClienteDocument({
        saldo: 50000, // Less than purchase amount
      });

      const mockSessionTransaction = {
        withTransaction: jest.fn().mockImplementation(async callback => {
          return await callback();
        }),
        endSession: jest.fn(),
      };
      connection.startSession.mockResolvedValue(mockSessionTransaction);

      sessionModel.findOne.mockReturnValue({
        session: jest.fn().mockResolvedValue(mockSession),
      });
      clientesService.buscarClientePorId.mockResolvedValue(mockCliente);

      // Act & Assert
      await expect(service.confirmarCompra(confirmacionData)).rejects.toThrow(
        BadRequestException
      );
    });
  });

  describe('consultarSaldo', () => {
    it('should consult balance successfully', async () => {
      // Arrange
      const consultaData = TestDataFactory.createConsultaSaldo();
      const mockCliente = MockFactory.createMockClienteDocument({
        documento: consultaData.documento,
        telefono: consultaData.telefono,
        saldo: 75000,
      });
      const mockTransaction = MockFactory.createMockTransactionDocument({
        tipo: 'COMPRA',
        valor: 25000,
        fechaCreacion: new Date(),
      });

      clientesService.buscarCliente.mockResolvedValue(mockCliente);
      transactionModel.findOne.mockReturnValue({
        sort: jest.fn().mockReturnValue({
          lean: jest.fn().mockResolvedValue(mockTransaction),
        }),
      });

      // Act
      const result = await service.consultarSaldo(consultaData);

      // Assert
      expect(result).toEqual({
        mensaje: 'Saldo consultado exitosamente',
        codigo: 'CONSULTA_EXITOSA',
        datos: {
          documento: mockCliente.documento,
          nombres: mockCliente.nombres,
          saldo: mockCliente.saldo,
          ultimaTransaccion: {
            fecha: mockTransaction.fechaCreacion.toISOString(),
            tipo: mockTransaction.tipo,
            valor: mockTransaction.valor,
          },
        },
      });

      expect(clientesService.buscarCliente).toHaveBeenCalledWith(
        consultaData.documento,
        consultaData.telefono
      );
    });

    it('should return null for last transaction when none exists', async () => {
      // Arrange
      const consultaData = TestDataFactory.createConsultaSaldo();
      const mockCliente = MockFactory.createMockClienteDocument({
        documento: consultaData.documento,
        telefono: consultaData.telefono,
        saldo: 75000,
      });

      clientesService.buscarCliente.mockResolvedValue(mockCliente);
      transactionModel.findOne.mockReturnValue({
        sort: jest.fn().mockReturnValue({
          lean: jest.fn().mockResolvedValue(null),
        }),
      });

      // Act
      const result = await service.consultarSaldo(consultaData);

      // Assert
      expect(result.datos.ultimaTransaccion).toBeNull();
    });

    it('should throw NotFoundException when client not found', async () => {
      // Arrange
      const consultaData = TestDataFactory.createConsultaSaldo();
      clientesService.buscarCliente.mockResolvedValue(null);

      // Act & Assert
      await expect(service.consultarSaldo(consultaData)).rejects.toThrow(
        NotFoundException
      );
    });
  });

  describe('getTransactionStats', () => {
    it('should return transaction statistics', async () => {
      // Arrange
      const mockStats = {
        totalTransactions: 100,
        completedTransactions: 95,
        totalVolume: 5000000,
      };

      transactionModel.countDocuments
        .mockResolvedValueOnce(100) // Total transactions
        .mockResolvedValueOnce(95); // Completed transactions

      transactionModel.aggregate.mockResolvedValue([{ total: 5000000 }]);

      // Act
      const result = await service.getTransactionStats();

      // Assert
      expect(result).toEqual(mockStats);
    });

    it('should return zero stats on error', async () => {
      // Arrange
      transactionModel.countDocuments.mockRejectedValue(
        new Error('Database error')
      );

      // Act
      const result = await service.getTransactionStats();

      // Assert
      expect(result).toEqual({
        totalTransactions: 0,
        completedTransactions: 0,
        totalVolume: 0,
      });
    });
  });

  describe('getActiveSessions', () => {
    it('should return count of active sessions', async () => {
      // Arrange
      const activeSessionsCount = 5;
      sessionModel.countDocuments.mockResolvedValue(activeSessionsCount);

      // Act
      const result = await service.getActiveSessions();

      // Assert
      expect(result).toBe(activeSessionsCount);
      expect(sessionModel.countDocuments).toHaveBeenCalledWith({
        estado: 'ACTIVA',
      });
    });

    it('should return 0 on error', async () => {
      // Arrange
      sessionModel.countDocuments.mockRejectedValue(
        new Error('Database error')
      );

      // Act
      const result = await service.getActiveSessions();

      // Assert
      expect(result).toBe(0);
    });
  });
});
