import { Test, TestingModule } from '@nestjs/testing';
import { ValidationPipe } from '@nestjs/common';
import { BilleteraController } from './billetera.controller';
import { BilleteraService } from './billetera.service';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { HttpExceptionFilter } from '../../common/filters/http-exception.filter';
import { MockFactory } from '../../../test/helpers/mock-factory';
import { TestDataFactory } from '../../../test/helpers/test-data.factory';
import * as request from 'supertest';

describe('BilleteraController', () => {
  let app: any;
  let controller: BilleteraController;
  let billeteraService: any;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [BilleteraController],
      providers: [
        {
          provide: BilleteraService,
          useValue: MockFactory.createMockBilleteraService(),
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

    controller = module.get<BilleteraController>(BilleteraController);
    billeteraService = module.get(BilleteraService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  describe('recargarBilletera', () => {
    it('should recharge wallet successfully', async () => {
      // Arrange
      const recargaData = TestDataFactory.createRecarga();
      const expectedResponse = MockFactory.createSuccessfulRecargaResponse();

      billeteraService.recargarBilletera.mockResolvedValue(expectedResponse);

      // Act
      const result = await controller.recargarBilletera(recargaData);

      // Assert
      expect(result).toEqual(expectedResponse);
      expect(billeteraService.recargarBilletera).toHaveBeenCalledWith(
        recargaData
      );
    });

    it('should handle client not found error', async () => {
      // Arrange
      const recargaData = TestDataFactory.createRecarga();
      const notFoundError = new NotFoundException('CLIENTE_NO_ENCONTRADO');

      billeteraService.recargarBilletera.mockRejectedValue(notFoundError);

      // Act & Assert
      await expect(controller.recargarBilletera(recargaData)).rejects.toThrow(
        NotFoundException
      );
    });

    it('should handle validation errors', async () => {
      // Arrange
      const invalidRecargaData = {
        documento: '123', // Too short
        telefono: '123', // Too short
        valor: 500, // Below minimum
      };

      // Act
      const response = await request(app.getHttpServer())
        .post('/api/billetera/recarga')
        .send(invalidRecargaData)
        .expect(400);

      // Assert
      expect(response.body.exito).toBe(false);
      expect(response.body.codigo).toBe('ERROR_VALIDACION');
    });

    it('should handle edge case with minimum valid amount', async () => {
      // Arrange
      const recargaData = TestDataFactory.createRecarga({ valor: 1000 });
      const expectedResponse = MockFactory.createSuccessfulRecargaResponse();

      billeteraService.recargarBilletera.mockResolvedValue(expectedResponse);

      // Act
      const result = await controller.recargarBilletera(recargaData);

      // Assert
      expect(result).toEqual(expectedResponse);
    });

    it('should handle edge case with maximum valid amount', async () => {
      // Arrange
      const recargaData = TestDataFactory.createRecarga({ valor: 10000000 });
      const expectedResponse = MockFactory.createSuccessfulRecargaResponse();

      billeteraService.recargarBilletera.mockResolvedValue(expectedResponse);

      // Act
      const result = await controller.recargarBilletera(recargaData);

      // Assert
      expect(result).toEqual(expectedResponse);
    });

    it('should handle service errors', async () => {
      // Arrange
      const recargaData = TestDataFactory.createRecarga();
      const serviceError = new Error('ERROR_RECARGA');

      billeteraService.recargarBilletera.mockRejectedValue(serviceError);

      // Act & Assert
      await expect(controller.recargarBilletera(recargaData)).rejects.toThrow(
        'ERROR_RECARGA'
      );
    });
  });

  describe('iniciarCompra', () => {
    it('should start purchase successfully', async () => {
      // Arrange
      const compraData = TestDataFactory.createCompra();
      const expectedResponse = MockFactory.createSuccessfulCompraResponse();

      billeteraService.iniciarCompra.mockResolvedValue(expectedResponse);

      // Act
      const result = await controller.iniciarCompra(compraData);

      // Assert
      expect(result).toEqual(expectedResponse);
      expect(billeteraService.iniciarCompra).toHaveBeenCalledWith(compraData);
    });

    it('should handle client not found error', async () => {
      // Arrange
      const compraData = TestDataFactory.createCompra();
      const notFoundError = new NotFoundException('CLIENTE_NO_ENCONTRADO');

      billeteraService.iniciarCompra.mockRejectedValue(notFoundError);

      // Act & Assert
      await expect(controller.iniciarCompra(compraData)).rejects.toThrow(
        NotFoundException
      );
    });

    it('should handle insufficient funds error', async () => {
      // Arrange
      const compraData = TestDataFactory.createCompra();
      const insufficientFundsError = new BadRequestException(
        'FONDOS_INSUFICIENTES'
      );

      billeteraService.iniciarCompra.mockRejectedValue(insufficientFundsError);

      // Act & Assert
      await expect(controller.iniciarCompra(compraData)).rejects.toThrow(
        BadRequestException
      );
    });

    it('should handle validation errors', async () => {
      // Arrange
      const invalidCompraData = {
        documento: '123', // Too short
        telefono: '123', // Too short
        valor: 500, // Below minimum
        descripcion: '', // Empty description
      };

      // Act
      const response = await request(app.getHttpServer())
        .post('/api/billetera/compra')
        .send(invalidCompraData)
        .expect(400);

      // Assert
      expect(response.body.exito).toBe(false);
      expect(response.body.codigo).toBe('ERROR_VALIDACION');
    });

    it('should handle service errors', async () => {
      // Arrange
      const compraData = TestDataFactory.createCompra();
      const serviceError = new Error('ERROR_INTERNO');

      billeteraService.iniciarCompra.mockRejectedValue(serviceError);

      // Act & Assert
      await expect(controller.iniciarCompra(compraData)).rejects.toThrow(
        'ERROR_INTERNO'
      );
    });

    it('should handle long descriptions', async () => {
      // Arrange
      const compraData = TestDataFactory.createCompra({
        descripcion: 'A'.repeat(500), // Maximum length description
      });
      const expectedResponse = MockFactory.createSuccessfulCompraResponse();

      billeteraService.iniciarCompra.mockResolvedValue(expectedResponse);

      // Act
      const result = await controller.iniciarCompra(compraData);

      // Assert
      expect(result).toEqual(expectedResponse);
    });
  });

  describe('confirmarCompra', () => {
    it('should confirm purchase successfully', async () => {
      // Arrange
      const confirmacionData = TestDataFactory.createConfirmacion();
      const expectedResponse =
        MockFactory.createSuccessfulConfirmacionResponse();

      billeteraService.confirmarCompra.mockResolvedValue(expectedResponse);

      // Act
      const result = await controller.confirmarCompra(confirmacionData);

      // Assert
      expect(result).toEqual(expectedResponse);
      expect(billeteraService.confirmarCompra).toHaveBeenCalledWith(
        confirmacionData
      );
    });

    it('should handle session not found error', async () => {
      // Arrange
      const confirmacionData = TestDataFactory.createConfirmacion();
      const notFoundError = new NotFoundException('SESION_NO_ENCONTRADA');

      billeteraService.confirmarCompra.mockRejectedValue(notFoundError);

      // Act & Assert
      await expect(
        controller.confirmarCompra(confirmacionData)
      ).rejects.toThrow(NotFoundException);
    });

    it('should handle invalid token error', async () => {
      // Arrange
      const confirmacionData = TestDataFactory.createConfirmacion();
      const invalidTokenError = new BadRequestException('TOKEN_INVALIDO');

      billeteraService.confirmarCompra.mockRejectedValue(invalidTokenError);

      // Act & Assert
      await expect(
        controller.confirmarCompra(confirmacionData)
      ).rejects.toThrow(BadRequestException);
    });

    it('should handle expired token error', async () => {
      // Arrange
      const confirmacionData = TestDataFactory.createConfirmacion();
      const expiredTokenError = new BadRequestException('TOKEN_EXPIRADO');

      billeteraService.confirmarCompra.mockRejectedValue(expiredTokenError);

      // Act & Assert
      await expect(
        controller.confirmarCompra(confirmacionData)
      ).rejects.toThrow(BadRequestException);
    });

    it('should handle insufficient funds during confirmation', async () => {
      // Arrange
      const confirmacionData = TestDataFactory.createConfirmacion();
      const insufficientFundsError = new BadRequestException(
        'FONDOS_INSUFICIENTES'
      );

      billeteraService.confirmarCompra.mockRejectedValue(
        insufficientFundsError
      );

      // Act & Assert
      await expect(
        controller.confirmarCompra(confirmacionData)
      ).rejects.toThrow(BadRequestException);
    });

    it('should handle validation errors', async () => {
      // Arrange
      const invalidConfirmacionData = {
        idSesion: '', // Empty session ID
        token: '123', // Too short token
      };

      // Act
      const response = await request(app.getHttpServer())
        .post('/api/billetera/confirmar-compra')
        .send(invalidConfirmacionData)
        .expect(400);

      // Assert
      expect(response.body.exito).toBe(false);
      expect(response.body.codigo).toBe('ERROR_VALIDACION');
    });

    it('should handle service errors', async () => {
      // Arrange
      const confirmacionData = TestDataFactory.createConfirmacion();
      const serviceError = new Error('ERROR_INTERNO');

      billeteraService.confirmarCompra.mockRejectedValue(serviceError);

      // Act & Assert
      await expect(
        controller.confirmarCompra(confirmacionData)
      ).rejects.toThrow('ERROR_INTERNO');
    });

    it('should handle invalid token format', async () => {
      // Arrange
      const confirmacionData = TestDataFactory.createConfirmacion({
        token: '12345', // 5 digits instead of 6
      });

      // Act
      const response = await request(app.getHttpServer())
        .post('/api/billetera/confirmar-compra')
        .send(confirmacionData)
        .expect(400);

      // Assert
      expect(response.body.exito).toBe(false);
      expect(response.body.codigo).toBe('ERROR_VALIDACION');
    });
  });

  describe('consultarSaldo', () => {
    it('should consult balance successfully', async () => {
      // Arrange
      const consultaData = TestDataFactory.createConsultaSaldo();
      const expectedResponse = MockFactory.createSuccessfulSaldoResponse();

      billeteraService.consultarSaldo.mockResolvedValue(expectedResponse);

      // Act
      const result = await controller.consultarSaldo(consultaData);

      // Assert
      expect(result).toEqual(expectedResponse);
      expect(billeteraService.consultarSaldo).toHaveBeenCalledWith(
        consultaData
      );
    });

    it('should handle client not found error', async () => {
      // Arrange
      const consultaData = TestDataFactory.createConsultaSaldo();
      const notFoundError = new NotFoundException('CLIENTE_NO_ENCONTRADO');

      billeteraService.consultarSaldo.mockRejectedValue(notFoundError);

      // Act & Assert
      await expect(controller.consultarSaldo(consultaData)).rejects.toThrow(
        NotFoundException
      );
    });

    it('should handle validation errors', async () => {
      // Arrange
      const invalidConsultaData = {
        documento: '123', // Too short
        telefono: '123', // Too short
      };

      // Act
      const response = await request(app.getHttpServer())
        .get('/api/billetera/saldo')
        .query(invalidConsultaData)
        .expect(400);

      // Assert
      expect(response.body.exito).toBe(false);
      expect(response.body.codigo).toBe('ERROR_VALIDACION');
    });

    it('should handle service errors', async () => {
      // Arrange
      const consultaData = TestDataFactory.createConsultaSaldo();
      const serviceError = new Error('ERROR_INTERNO');

      billeteraService.consultarSaldo.mockRejectedValue(serviceError);

      // Act & Assert
      await expect(controller.consultarSaldo(consultaData)).rejects.toThrow(
        'ERROR_INTERNO'
      );
    });

    it('should handle query parameters correctly', async () => {
      // Arrange
      const consultaData = TestDataFactory.createConsultaSaldo();
      const expectedResponse = MockFactory.createSuccessfulSaldoResponse();

      billeteraService.consultarSaldo.mockResolvedValue(expectedResponse);

      // Act
      const result = await controller.consultarSaldo(consultaData);

      // Assert
      expect(result).toEqual(expectedResponse);
      expect(billeteraService.consultarSaldo).toHaveBeenCalledWith(
        consultaData
      );
    });
  });

  describe('edge cases and error handling', () => {
    it('should handle concurrent requests', async () => {
      // Arrange
      const recargaData = TestDataFactory.createRecarga();
      const expectedResponse = MockFactory.createSuccessfulRecargaResponse();

      billeteraService.recargarBilletera.mockResolvedValue(expectedResponse);

      // Act - Simulate concurrent requests
      const promises = Array(5)
        .fill(null)
        .map(() => controller.recargarBilletera(recargaData));
      const results = await Promise.all(promises);

      // Assert
      expect(results).toHaveLength(5);
      results.forEach(result => {
        expect(result).toEqual(expectedResponse);
      });
      expect(billeteraService.recargarBilletera).toHaveBeenCalledTimes(5);
    });

    it('should handle rapid successive requests', async () => {
      // Arrange
      const compraData = TestDataFactory.createCompra();
      const expectedResponse = MockFactory.createSuccessfulCompraResponse();

      billeteraService.iniciarCompra.mockResolvedValue(expectedResponse);

      // Act - Simulate rapid successive requests
      const results = [];
      for (let i = 0; i < 3; i++) {
        const result = await controller.iniciarCompra(compraData);
        results.push(result);
      }

      // Assert
      expect(results).toHaveLength(3);
      results.forEach(result => {
        expect(result).toEqual(expectedResponse);
      });
    });

    it('should handle malformed request data', async () => {
      // Arrange
      const malformedData = {
        documento: null,
        telefono: undefined,
        valor: 'not-a-number',
      };

      // Act
      const response = await request(app.getHttpServer())
        .post('/api/billetera/recarga')
        .send(malformedData)
        .expect(400);

      // Assert
      expect(response.body.exito).toBe(false);
      expect(response.body.codigo).toBe('ERROR_VALIDACION');
    });

    it('should handle empty request body', async () => {
      // Arrange
      const emptyData = {};

      // Act
      const response = await request(app.getHttpServer())
        .post('/api/billetera/recarga')
        .send(emptyData)
        .expect(400);

      // Assert
      expect(response.body.exito).toBe(false);
      expect(response.body.codigo).toBe('ERROR_VALIDACION');
    });
  });
});
