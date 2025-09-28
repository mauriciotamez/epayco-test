import { Test, TestingModule } from '@nestjs/testing';
import { ValidationPipe } from '@nestjs/common';
import { ClientesController } from './clientes.controller';
import { ClientesService } from './clientes.service';
import { ConflictException } from '@nestjs/common';
import { HttpExceptionFilter } from '../../common/filters/http-exception.filter';
import { MockFactory } from '../../../test/helpers/mock-factory';
import { TestDataFactory } from '../../../test/helpers/test-data.factory';
import * as request from 'supertest';

describe('ClientesController', () => {
  let app: any;
  let controller: ClientesController;
  let clientesService: any;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ClientesController],
      providers: [
        {
          provide: ClientesService,
          useValue: MockFactory.createMockClienteService(),
        },
      ],
    }).compile();

    // Apply the same validation pipe as in main.ts
    app = module.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: {
          enableImplicitConversion: true,
        },
      })
    );
    app.useGlobalFilters(new HttpExceptionFilter());
    app.setGlobalPrefix('api');
    await app.init();

    controller = module.get<ClientesController>(ClientesController);
    clientesService = module.get(ClientesService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  describe('registrarCliente', () => {
    it('should register a new client successfully', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente();
      const expectedResponse = {
        mensaje: 'Cliente registrado exitosamente',
        codigo: 'CLIENTE_REGISTRADO',
        datos: {
          documento: clienteData.documento,
          nombres: clienteData.nombres,
          email: clienteData.email,
          saldoInicial: 0,
        },
      };

      clientesService.registrarCliente.mockResolvedValue(expectedResponse);

      // Act
      const result = await controller.registrarCliente(clienteData);

      // Assert
      expect(result).toEqual(expectedResponse);
      expect(clientesService.registrarCliente).toHaveBeenCalledWith(
        clienteData
      );
    });

    it('should handle validation errors', async () => {
      // Arrange
      const invalidClienteData = {
        documento: '123', // Too short
        nombres: '',
        email: 'invalid-email',
        telefono: '123',
      };

      // Act
      const response = await request(app.getHttpServer())
        .post('/api/registrocliente')
        .send(invalidClienteData)
        .expect(400);

      // Assert
      expect(response.body.exito).toBe(false);
      expect(response.body.codigo).toBe('ERROR_VALIDACION');
    });

    it('should handle service conflicts', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente();
      const conflictError = new ConflictException('CLIENTE_YA_EXISTE');

      clientesService.registrarCliente.mockRejectedValue(conflictError);

      // Act & Assert
      await expect(controller.registrarCliente(clienteData)).rejects.toThrow(
        ConflictException
      );
    });

    it('should handle service errors', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente();
      const serviceError = new Error('Database connection failed');

      clientesService.registrarCliente.mockRejectedValue(serviceError);

      // Act & Assert
      await expect(controller.registrarCliente(clienteData)).rejects.toThrow(
        'Database connection failed'
      );
    });

    it('should handle edge case with minimum valid data', async () => {
      // Arrange
      const minValidCliente =
        TestDataFactory.createEdgeCaseData().minValidCliente;
      const expectedResponse = {
        mensaje: 'Cliente registrado exitosamente',
        codigo: 'CLIENTE_REGISTRADO',
        datos: {
          documento: minValidCliente.documento,
          nombres: minValidCliente.nombres,
          email: minValidCliente.email,
          saldoInicial: 0,
        },
      };

      clientesService.registrarCliente.mockResolvedValue(expectedResponse);

      // Act
      const result = await controller.registrarCliente(minValidCliente);

      // Assert
      expect(result).toEqual(expectedResponse);
    });

    it('should handle edge case with maximum valid data', async () => {
      // Arrange
      const maxValidCliente =
        TestDataFactory.createEdgeCaseData().maxValidCliente;
      const expectedResponse = {
        mensaje: 'Cliente registrado exitosamente',
        codigo: 'CLIENTE_REGISTRADO',
        datos: {
          documento: maxValidCliente.documento,
          nombres: maxValidCliente.nombres,
          email: maxValidCliente.email,
          saldoInicial: 0,
        },
      };

      clientesService.registrarCliente.mockResolvedValue(expectedResponse);

      // Act
      const result = await controller.registrarCliente(maxValidCliente);

      // Assert
      expect(result).toEqual(expectedResponse);
    });

    it('should handle duplicate document error', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente();
      const duplicateError = new ConflictException('CLIENTE_YA_EXISTE');

      clientesService.registrarCliente.mockRejectedValue(duplicateError);

      // Act & Assert
      await expect(controller.registrarCliente(clienteData)).rejects.toThrow(
        ConflictException
      );
    });

    it('should handle duplicate email error', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente();
      const duplicateError = new ConflictException('CLIENTE_YA_EXISTE');

      clientesService.registrarCliente.mockRejectedValue(duplicateError);

      // Act & Assert
      await expect(controller.registrarCliente(clienteData)).rejects.toThrow(
        ConflictException
      );
    });

    it('should handle internal server error', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente();
      const internalError = new Error('ERROR_INTERNO');

      clientesService.registrarCliente.mockRejectedValue(internalError);

      // Act & Assert
      await expect(controller.registrarCliente(clienteData)).rejects.toThrow(
        'ERROR_INTERNO'
      );
    });

    it('should handle multiple clients registration', async () => {
      const multipleClientes = [
        {
          documento: 'CLIENTE1',
          nombres: 'Juan Pérez',
          email: 'juan@test.com',
          telefono: '3001234567',
        },
        {
          documento: 'CLIENTE2',
          nombres: 'María García',
          email: 'maria@test.com',
          telefono: '3001234568',
        },
        {
          documento: 'CLIENTE3',
          nombres: 'Carlos López',
          email: 'carlos@test.com',
          telefono: '3001234569',
        },
        {
          documento: 'CLIENTE4',
          nombres: 'Ana Martínez',
          email: 'ana@test.com',
          telefono: '3001234570',
        },
        {
          documento: 'CLIENTE5',
          nombres: 'Luis Rodríguez',
          email: 'luis@test.com',
          telefono: '3001234571',
        },
      ];

      const expectedResponses = multipleClientes.map(cliente => ({
        mensaje: 'Cliente registrado exitosamente',
        codigo: 'CLIENTE_REGISTRADO',
        datos: {
          documento: cliente.documento,
          nombres: cliente.nombres,
          email: cliente.email,
          saldoInicial: 0,
        },
      }));

      // Mock the service to return different responses for each call
      clientesService.registrarCliente
        .mockResolvedValueOnce(expectedResponses[0])
        .mockResolvedValueOnce(expectedResponses[1])
        .mockResolvedValueOnce(expectedResponses[2])
        .mockResolvedValueOnce(expectedResponses[3])
        .mockResolvedValueOnce(expectedResponses[4]);

      // Act & Assert
      for (let i = 0; i < multipleClientes.length; i++) {
        const result = await controller.registrarCliente(multipleClientes[i]);
        expect(result).toEqual(expectedResponses[i]);
      }

      expect(clientesService.registrarCliente).toHaveBeenCalledTimes(5);
    });

    it('should handle special characters in names', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente({
        nombres: "José María O'Connor-García",
      });
      const expectedResponse = {
        mensaje: 'Cliente registrado exitosamente',
        codigo: 'CLIENTE_REGISTRADO',
        datos: {
          documento: clienteData.documento,
          nombres: clienteData.nombres,
          email: clienteData.email,
          saldoInicial: 0,
        },
      };

      clientesService.registrarCliente.mockResolvedValue(expectedResponse);

      // Act
      const result = await controller.registrarCliente(clienteData);

      // Assert
      expect(result).toEqual(expectedResponse);
    });

    it('should handle international phone numbers', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente({
        telefono: '+57 300 123 4567',
      });
      const expectedResponse = {
        mensaje: 'Cliente registrado exitosamente',
        codigo: 'CLIENTE_REGISTRADO',
        datos: {
          documento: clienteData.documento,
          nombres: clienteData.nombres,
          email: clienteData.email,
          saldoInicial: 0,
        },
      };

      clientesService.registrarCliente.mockResolvedValue(expectedResponse);

      // Act
      const result = await controller.registrarCliente(clienteData);

      // Assert
      expect(result).toEqual(expectedResponse);
    });
  });
});
