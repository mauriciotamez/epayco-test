import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { ConflictException } from '@nestjs/common';
import { ClientesService } from './clientes.service';
import { Cliente } from './schemas/cliente.schema';
import { EmailService } from '../email/email.service';
import { MockFactory } from '../../../test/helpers/mock-factory';
import { TestDataFactory } from '../../../test/helpers/test-data.factory';

describe('ClientesService', () => {
  let service: ClientesService;
  let clienteModel: any;
  let emailService: any;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ClientesService,
        {
          provide: getModelToken(Cliente.name),
          useValue: MockFactory.createMockClienteModel(),
        },
        {
          provide: EmailService,
          useValue: MockFactory.createMockEmailService(),
        },
      ],
    }).compile();

    service = module.get<ClientesService>(ClientesService);
    clienteModel = module.get(getModelToken(Cliente.name));
    emailService = module.get(EmailService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('registrarCliente', () => {
    it('should register a new client successfully', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente();
      const mockCliente = MockFactory.createMockClienteDocument({
        ...clienteData,
        saldo: 0, // New clients always start with 0 balance
      });

      clienteModel.findOne.mockResolvedValue(null); // No existing client

      // Mock the constructor and save method
      const mockInstance = {
        save: jest.fn().mockResolvedValue(mockCliente),
      };
      clienteModel.mockImplementation(() => mockInstance);

      emailService.sendWelcomeEmail.mockResolvedValue(true);

      // Act
      const result = await service.registrarCliente(clienteData);

      // Assert
      expect(result).toEqual({
        mensaje: 'Cliente registrado exitosamente',
        codigo: 'CLIENTE_REGISTRADO',
        datos: {
          documento: mockCliente.documento,
          nombres: mockCliente.nombres,
          email: mockCliente.email,
          saldoInicial: 0, // New clients always start with 0 balance
        },
      });

      expect(clienteModel.findOne).toHaveBeenCalledWith({
        $or: [
          { documento: clienteData.documento },
          { email: clienteData.email.toLowerCase() },
        ],
      });
      expect(emailService.sendWelcomeEmail).toHaveBeenCalledWith(
        mockCliente.email,
        mockCliente.nombres
      );
    });

    it('should throw ConflictException when client with same document exists', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente();
      const existingCliente = MockFactory.createMockClienteDocument({
        documento: clienteData.documento,
      });

      clienteModel.findOne.mockResolvedValue(existingCliente);

      // Act & Assert
      await expect(service.registrarCliente(clienteData)).rejects.toThrow(
        ConflictException
      );

      expect(clienteModel.findOne).toHaveBeenCalledWith({
        $or: [
          { documento: clienteData.documento },
          { email: clienteData.email.toLowerCase() },
        ],
      });
    });

    it('should throw ConflictException when client with same email exists', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente();
      const existingCliente = MockFactory.createMockClienteDocument({
        email: clienteData.email.toLowerCase(),
      });

      clienteModel.findOne.mockResolvedValue(existingCliente);

      // Act & Assert
      await expect(service.registrarCliente(clienteData)).rejects.toThrow(
        ConflictException
      );
    });

    it('should handle MongoDB duplicate key error', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente();
      const duplicateKeyError = {
        code: 11000,
        keyPattern: { documento: 1 },
      };

      clienteModel.findOne.mockResolvedValue(null);
      clienteModel.mockImplementation(() => ({
        save: jest.fn().mockRejectedValue(duplicateKeyError),
      }));

      // Act & Assert
      await expect(service.registrarCliente(clienteData)).rejects.toThrow(
        ConflictException
      );
    });

    it('should handle general errors gracefully', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente();
      clienteModel.findOne.mockRejectedValue(
        new Error('Database connection failed')
      );

      // Act & Assert
      await expect(service.registrarCliente(clienteData)).rejects.toThrow(
        'ERROR_INTERNO'
      );
    });

    it('should not block registration if welcome email fails', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente();
      const mockCliente = MockFactory.createMockClienteDocument(clienteData);

      clienteModel.findOne.mockResolvedValue(null);
      clienteModel.create.mockReturnValue({
        save: jest.fn().mockResolvedValue(mockCliente),
      });
      emailService.sendWelcomeEmail.mockRejectedValue(
        new Error('Email service down')
      );

      // Act
      const result = await service.registrarCliente(clienteData);

      // Assert
      expect(result.codigo).toBe('CLIENTE_REGISTRADO');
      expect(emailService.sendWelcomeEmail).toHaveBeenCalled();
    });
  });

  describe('buscarCliente', () => {
    it('should find client by document and phone', async () => {
      // Arrange
      const documento = '12345678';
      const telefono = '3001234567';
      const mockCliente = MockFactory.createMockClienteDocument({
        documento,
        telefono,
      });

      clienteModel.findOne.mockResolvedValue(mockCliente);

      // Act
      const result = await service.buscarCliente(documento, telefono);

      // Assert
      expect(result).toEqual(mockCliente);
      expect(clienteModel.findOne).toHaveBeenCalledWith({
        documento: documento.toUpperCase(),
        telefono: telefono.trim(),
      });
    });

    it('should return null when client not found', async () => {
      // Arrange
      const documento = '99999999';
      const telefono = '3009999999';

      clienteModel.findOne.mockResolvedValue(null);

      // Act
      const result = await service.buscarCliente(documento, telefono);

      // Assert
      expect(result).toBeNull();
    });

    it('should handle database errors gracefully', async () => {
      // Arrange
      const documento = '12345678';
      const telefono = '3001234567';

      clienteModel.findOne.mockRejectedValue(new Error('Database error'));

      // Act
      const result = await service.buscarCliente(documento, telefono);

      // Assert
      expect(result).toBeNull();
    });
  });

  describe('buscarClientePorId', () => {
    it('should find client by ID', async () => {
      // Arrange
      const clienteId = '507f1f77bcf86cd799439011';
      const mockCliente = MockFactory.createMockClienteDocument({
        _id: clienteId,
      });

      clienteModel.findById.mockResolvedValue(mockCliente);

      // Act
      const result = await service.buscarClientePorId(clienteId);

      // Assert
      expect(result).toEqual(mockCliente);
      expect(clienteModel.findById).toHaveBeenCalledWith(clienteId);
    });

    it('should return null when client not found by ID', async () => {
      // Arrange
      const clienteId = '507f1f77bcf86cd799439999';

      clienteModel.findById.mockResolvedValue(null);

      // Act
      const result = await service.buscarClientePorId(clienteId);

      // Assert
      expect(result).toBeNull();
    });
  });

  describe('actualizarSaldo', () => {
    it('should update client balance successfully', async () => {
      // Arrange
      const clienteId = '507f1f77bcf86cd799439011';
      const nuevoSaldo = 150000;
      const mockCliente = MockFactory.createMockClienteDocument({
        _id: clienteId,
        saldo: nuevoSaldo,
      });

      clienteModel.findByIdAndUpdate.mockResolvedValue(mockCliente);

      // Act
      const result = await service.actualizarSaldo(clienteId, nuevoSaldo);

      // Assert
      expect(result).toEqual(mockCliente);
      expect(clienteModel.findByIdAndUpdate).toHaveBeenCalledWith(
        clienteId,
        {
          saldo: nuevoSaldo,
          fechaActualizacion: expect.any(Date),
        },
        { new: true }
      );
    });

    it('should update client balance with session', async () => {
      // Arrange
      const clienteId = '507f1f77bcf86cd799439011';
      const nuevoSaldo = 150000;
      const session = { session: true };
      const mockCliente = MockFactory.createMockClienteDocument({
        _id: clienteId,
        saldo: nuevoSaldo,
      });

      clienteModel.findByIdAndUpdate.mockResolvedValue(mockCliente);

      // Act
      const result = await service.actualizarSaldo(
        clienteId,
        nuevoSaldo,
        session
      );

      // Assert
      expect(result).toEqual(mockCliente);
      expect(clienteModel.findByIdAndUpdate).toHaveBeenCalledWith(
        clienteId,
        {
          saldo: nuevoSaldo,
          fechaActualizacion: expect.any(Date),
        },
        { session, new: true }
      );
    });

    it('should throw error when client not found for update', async () => {
      // Arrange
      const clienteId = '507f1f77bcf86cd799439999';
      const nuevoSaldo = 150000;

      clienteModel.findByIdAndUpdate.mockResolvedValue(null);

      // Act & Assert
      await expect(
        service.actualizarSaldo(clienteId, nuevoSaldo)
      ).rejects.toThrow('CLIENTE_NO_ENCONTRADO');
    });
  });

  describe('getClientesCount', () => {
    it('should return total client count', async () => {
      // Arrange
      const expectedCount = 25;
      clienteModel.countDocuments.mockResolvedValue(expectedCount);

      // Act
      const result = await service.getClientesCount();

      // Assert
      expect(result).toBe(expectedCount);
      expect(clienteModel.countDocuments).toHaveBeenCalledWith();
    });

    it('should return 0 on error', async () => {
      // Arrange
      clienteModel.countDocuments.mockRejectedValue(
        new Error('Database error')
      );

      // Act
      const result = await service.getClientesCount();

      // Assert
      expect(result).toBe(0);
    });
  });

  describe('getClientesWithBalance', () => {
    it('should return count of clients with balance > 0', async () => {
      // Arrange
      const expectedCount = 15;
      clienteModel.countDocuments.mockResolvedValue(expectedCount);

      // Act
      const result = await service.getClientesWithBalance();

      // Assert
      expect(result).toBe(expectedCount);
      expect(clienteModel.countDocuments).toHaveBeenCalledWith({
        saldo: { $gt: 0 },
      });
    });

    it('should return 0 on error', async () => {
      // Arrange
      clienteModel.countDocuments.mockRejectedValue(
        new Error('Database error')
      );

      // Act
      const result = await service.getClientesWithBalance();

      // Assert
      expect(result).toBe(0);
    });
  });
});
