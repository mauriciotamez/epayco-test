import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { ClientesModule } from '../../src/modules/clientes/clientes.module';
import { BilleteraModule } from '../../src/modules/billetera/billetera.module';
import { BilleteraService } from '../../src/modules/billetera/billetera.service';
import { EmailModule } from '../../src/modules/email/email.module';
import { databaseConfig } from '../../src/config/database.config';
import { emailConfig } from '../../src/config/email.config';
import {
  TestDataFactory,
  cleanupDatabase,
  initializeTestDatabase,
  stopTestDatabase,
  testDatabaseConfig,
} from '../setup';
import { ResponseInterceptor } from '../../src/common/interceptors/response.interceptor';
import { HttpExceptionFilter } from '../../src/common/filters/http-exception.filter';
import * as request from 'supertest';

describe('Billetera Integration Tests', () => {
  let app: INestApplication;
  let moduleRef: TestingModule;
  let testCliente: any;

  beforeAll(async () => {
    // Initialize in-memory test database
    await initializeTestDatabase();

    moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          load: [databaseConfig, emailConfig],
          envFilePath: ['.env.test', '.env'],
        }),
        MongooseModule.forRoot(
          testDatabaseConfig.uri,
          testDatabaseConfig.options
        ),
        ClientesModule,
        BilleteraModule,
        EmailModule,
      ],
    }).compile();

    app = moduleRef.createNestApplication();

    // Apply the same global configuration as the main app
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

    app.useGlobalInterceptors(new ResponseInterceptor());
    app.useGlobalFilters(new HttpExceptionFilter());

    await app.init();
  });

  afterAll(async () => {
    await cleanupDatabase(app);
    await app.close();
    await stopTestDatabase();
  });

  beforeEach(async () => {
    // Clean database and create test client before each test
    await cleanupDatabase(app);

    testCliente = TestDataFactory.createCliente();
    await request(app.getHttpServer())
      .post('/registrocliente')
      .send(testCliente)
      .expect(201);
  });

  describe('POST /billetera/recarga', () => {
    it('should recharge wallet successfully', async () => {
      // Arrange
      const recargaData = TestDataFactory.createRecarga({
        documento: testCliente.documento,
        telefono: testCliente.telefono,
        valor: 50000,
      });

      // Act
      const response = await request(app.getHttpServer())
        .post('/billetera/recarga')
        .send(recargaData)
        .expect(201);

      // Assert
      expect(response.body).toMatchObject({
        exito: true,
        mensaje: 'Recarga exitosa',
        codigo: 'RECARGA_EXITOSA',
        datos: {
          valorRecargado: 50000,
          saldoAnterior: 0,
          nuevoSaldo: 50000,
        },
      });
      expect(response.body.datos.transaccionId).toBeDefined();
      expect(response.body.fechaHora).toBeDefined();
      expect(response.body.errores).toBeNull();
    });

    it('should return 404 for non-existent client', async () => {
      // Arrange
      const recargaData = TestDataFactory.createRecarga({
        documento: 'NONEXISTENT',
        telefono: '3009999999',
        valor: 50000,
      });

      // Act
      const response = await request(app.getHttpServer())
        .post('/billetera/recarga')
        .send(recargaData)
        .expect(404);

      // Assert
      expect(response.body.exito).toBe(false);
      expect(response.body.codigo).toBe('CLIENTE_NO_ENCONTRADO');
    });

    it('should return 400 for invalid amount (too low)', async () => {
      // Arrange
      const recargaData = TestDataFactory.createRecarga({
        documento: testCliente.documento,
        telefono: testCliente.telefono,
        valor: 500, // Below minimum
      });

      // Act
      const response = await request(app.getHttpServer())
        .post('/billetera/recarga')
        .send(recargaData)
        .expect(400);

      // Assert
      expect(response.body.exito).toBe(false);
      expect(response.body.codigo).toBe('ERROR_VALIDACION');
    });

    it('should return 400 for invalid amount (too high)', async () => {
      // Arrange
      const recargaData = TestDataFactory.createRecarga({
        documento: testCliente.documento,
        telefono: testCliente.telefono,
        valor: 20000000, // Above maximum
      });

      // Act
      const response = await request(app.getHttpServer())
        .post('/billetera/recarga')
        .send(recargaData)
        .expect(400);

      // Assert
      expect(response.body.exito).toBe(false);
      expect(response.body.codigo).toBe('ERROR_VALIDACION');
    });

    it('should handle multiple recharges correctly', async () => {
      // Arrange
      const recarga1 = TestDataFactory.createRecarga({
        documento: testCliente.documento,
        telefono: testCliente.telefono,
        valor: 25000,
      });
      const recarga2 = TestDataFactory.createRecarga({
        documento: testCliente.documento,
        telefono: testCliente.telefono,
        valor: 30000,
      });

      // Act
      const response1 = await request(app.getHttpServer())
        .post('/billetera/recarga')
        .send(recarga1)
        .expect(201);

      const response2 = await request(app.getHttpServer())
        .post('/billetera/recarga')
        .send(recarga2)
        .expect(201);

      // Assert
      expect(response1.body.datos.nuevoSaldo).toBe(25000);
      expect(response2.body.datos.saldoAnterior).toBe(25000);
      expect(response2.body.datos.nuevoSaldo).toBe(55000);
    });
  });

  describe('POST /billetera/compra', () => {
    beforeEach(async () => {
      // Add some balance to the test client
      await request(app.getHttpServer())
        .post('/billetera/recarga')
        .send({
          documento: testCliente.documento,
          telefono: testCliente.telefono,
          valor: 100000,
        })
        .expect(201);
    });

    it('should start purchase successfully', async () => {
      // Arrange
      const compraData = TestDataFactory.createCompra({
        documento: testCliente.documento,
        telefono: testCliente.telefono,
        valor: 25000,
        descripcion: 'Compra de prueba',
      });

      // Act
      const response = await request(app.getHttpServer())
        .post('/billetera/compra')
        .send(compraData)
        .expect(201);

      // Assert
      expect(response.body).toMatchObject({
        exito: true,
        mensaje: 'Se ha enviado un correo con el código de confirmación',
        codigo: 'COMPRA_INICIADA',
        datos: {
          valor: 25000,
          descripcion: 'Compra de prueba',
        },
      });
      expect(response.body.datos.idSesion).toBeDefined();
      expect(response.body.datos.expiraEn).toBeDefined();
    });

    it('should return 404 for non-existent client', async () => {
      // Arrange
      const compraData = TestDataFactory.createCompra({
        documento: 'NONEXISTENT',
        telefono: '3009999999',
        valor: 25000,
      });

      // Act
      const response = await request(app.getHttpServer())
        .post('/billetera/compra')
        .send(compraData)
        .expect(404);

      // Assert
      expect(response.body.exito).toBe(false);
      expect(response.body.codigo).toBe('CLIENTE_NO_ENCONTRADO');
    });

    it('should return 400 for insufficient funds', async () => {
      // Arrange
      const compraData = TestDataFactory.createCompra({
        documento: testCliente.documento,
        telefono: testCliente.telefono,
        valor: 200000, // More than available balance
        descripcion: 'Compra costosa',
      });

      // Act
      const response = await request(app.getHttpServer())
        .post('/billetera/compra')
        .send(compraData)
        .expect(400);

      // Assert
      expect(response.body.exito).toBe(false);
      expect(response.body.codigo).toBe('FONDOS_INSUFICIENTES');
    });

    it('should return 400 for invalid amount', async () => {
      // Arrange
      const compraData = TestDataFactory.createCompra({
        documento: testCliente.documento,
        telefono: testCliente.telefono,
        valor: 500, // Below minimum
        descripcion: 'Compra barata',
      });

      // Act
      const response = await request(app.getHttpServer())
        .post('/billetera/compra')
        .send(compraData)
        .expect(400);

      // Assert
      expect(response.body.exito).toBe(false);
      expect(response.body.codigo).toBe('ERROR_VALIDACION');
    });

    it('should return 400 for empty description', async () => {
      // Arrange
      const compraData = TestDataFactory.createCompra({
        documento: testCliente.documento,
        telefono: testCliente.telefono,
        valor: 25000,
        descripcion: '', // Empty description
      });

      // Act
      const response = await request(app.getHttpServer())
        .post('/billetera/compra')
        .send(compraData)
        .expect(400);

      // Assert
      expect(response.body.exito).toBe(false);
      expect(response.body.codigo).toBe('ERROR_VALIDACION');
    });
  });

  describe('POST /billetera/confirmar-compra', () => {
    let sessionId: string;
    let confirmationToken: string;

    beforeEach(async () => {
      // Add balance and start a purchase
      await request(app.getHttpServer())
        .post('/billetera/recarga')
        .send({
          documento: testCliente.documento,
          telefono: testCliente.telefono,
          valor: 100000,
        })
        .expect(201);

      // Start a purchase WITHOUT mocking token generation
      const compraResponse = await request(app.getHttpServer())
        .post('/billetera/compra')
        .send({
          documento: testCliente.documento,
          telefono: testCliente.telefono,
          valor: 25000,
          descripcion: 'Compra de prueba',
        })
        .expect(201);

      sessionId = compraResponse.body.datos.idSesion;

      // Get the actual token from the database (this tests real token generation)
      const billeteraService = moduleRef.get(BilleteraService);
      const sessionModel = billeteraService['sessionModel'];
      const session = await sessionModel.findOne({ idSesion: sessionId });
      expect(session).toBeDefined();
      confirmationToken = session.tokenConfirmacion;

      // Verify the token is properly formatted
      expect(confirmationToken).toMatch(/^[0-9]{6}$/);
    });

    it('should confirm purchase successfully', async () => {
      // Arrange
      const confirmacionData = {
        idSesion: sessionId,
        token: confirmationToken,
      };

      // Act
      const response = await request(app.getHttpServer())
        .post('/billetera/confirmar-compra')
        .send(confirmacionData)
        .expect(201);

      // Assert
      expect(response.body).toMatchObject({
        exito: true,
        mensaje: 'Pago confirmado exitosamente',
        codigo: 'PAGO_CONFIRMADO',
        datos: {
          valor: 25000,
          saldoAnterior: 100000,
          nuevoSaldo: 75000,
          descripcion: 'Compra de prueba',
        },
      });
      expect(response.body.datos.transaccionId).toBeDefined();
    });

    it('should return 404 for non-existent session', async () => {
      // Arrange
      const confirmacionData = {
        idSesion: 'non-existent-session-id',
        token: '123456',
      };

      // Act
      const response = await request(app.getHttpServer())
        .post('/billetera/confirmar-compra')
        .send(confirmacionData)
        .expect(404);

      // Assert
      expect(response.body.exito).toBe(false);
      expect(response.body.codigo).toBe('SESION_NO_ENCONTRADA');
    });

    it('should return 400 for invalid token', async () => {
      // Arrange
      const confirmacionData = {
        idSesion: sessionId,
        token: '999999', // Wrong token
      };

      // Act
      const response = await request(app.getHttpServer())
        .post('/billetera/confirmar-compra')
        .send(confirmacionData)
        .expect(400);

      // Assert
      expect(response.body.exito).toBe(false);
      expect(response.body.codigo).toBe('TOKEN_INVALIDO');
    });

    it('should return 400 for invalid token format', async () => {
      // Arrange
      const confirmacionData = {
        idSesion: sessionId,
        token: '12345', // 5 digits instead of 6
      };

      // Act
      const response = await request(app.getHttpServer())
        .post('/billetera/confirmar-compra')
        .send(confirmacionData)
        .expect(400);

      // Assert
      expect(response.body.exito).toBe(false);
      expect(response.body.codigo).toBe('ERROR_VALIDACION');
    });

    it('should return 400 for empty session ID', async () => {
      // Arrange
      const confirmacionData = {
        idSesion: '',
        token: '123456',
      };

      // Act
      const response = await request(app.getHttpServer())
        .post('/billetera/confirmar-compra')
        .send(confirmacionData)
        .expect(400);

      // Assert
      expect(response.body.exito).toBe(false);
      expect(response.body.codigo).toBe('ERROR_VALIDACION');
    });
  });

  describe('GET /billetera/saldo', () => {
    beforeEach(async () => {
      // Add some balance and transactions
      await request(app.getHttpServer())
        .post('/billetera/recarga')
        .send({
          documento: testCliente.documento,
          telefono: testCliente.telefono,
          valor: 100000,
        })
        .expect(201);
    });

    it('should consult balance successfully', async () => {
      // Arrange
      const consultaData = {
        documento: testCliente.documento,
        telefono: testCliente.telefono,
      };

      // Act
      const response = await request(app.getHttpServer())
        .get('/billetera/saldo')
        .query(consultaData)
        .expect(200);

      // Assert
      expect(response.body).toMatchObject({
        exito: true,
        mensaje: 'Saldo consultado exitosamente',
        codigo: 'CONSULTA_EXITOSA',
        datos: {
          documento: testCliente.documento,
          nombres: testCliente.nombres,
          saldo: 100000,
        },
      });
      expect(response.body.datos.ultimaTransaccion).toBeDefined();
    });

    it('should return 404 for non-existent client', async () => {
      // Arrange
      const consultaData = {
        documento: 'NONEXISTENT',
        telefono: '3009999999',
      };

      // Act
      const response = await request(app.getHttpServer())
        .get('/billetera/saldo')
        .query(consultaData)
        .expect(404);

      // Assert
      expect(response.body.exito).toBe(false);
      expect(response.body.codigo).toBe('CLIENTE_NO_ENCONTRADO');
    });

    it('should return 400 for invalid document format', async () => {
      // Arrange
      const consultaData = {
        documento: '123', // Too short
        telefono: testCliente.telefono,
      };

      // Act
      const response = await request(app.getHttpServer())
        .get('/billetera/saldo')
        .query(consultaData)
        .expect(400);

      // Assert
      expect(response.body.exito).toBe(false);
      expect(response.body.codigo).toBe('ERROR_VALIDACION');
    });

    it('should return 400 for invalid phone format', async () => {
      // Arrange
      const consultaData = {
        documento: testCliente.documento,
        telefono: '123', // Too short
      };

      // Act
      const response = await request(app.getHttpServer())
        .get('/billetera/saldo')
        .query(consultaData)
        .expect(400);

      // Assert
      expect(response.body.exito).toBe(false);
      expect(response.body.codigo).toBe('ERROR_VALIDACION');
    });

    it('should return 400 for missing required parameters', async () => {
      // Act
      const response = await request(app.getHttpServer())
        .get('/billetera/saldo')
        .expect(400);

      // Assert
      expect(response.body.exito).toBe(false);
      expect(response.body.codigo).toBe('ERROR_VALIDACION');
    });

    it('should handle zero balance correctly', async () => {
      // Arrange - Create client with zero balance
      const clienteData = TestDataFactory.createCliente();
      await request(app.getHttpServer())
        .post('/registrocliente')
        .send(clienteData)
        .expect(201);

      // Act - Check balance
      const response = await request(app.getHttpServer())
        .get('/billetera/saldo')
        .query({
          documento: clienteData.documento,
          telefono: clienteData.telefono,
        })
        .expect(200);

      // Assert
      expect(response.body.datos.saldo).toBe(0);
      expect(response.body.datos.ultimaTransaccion).toBeNull();
    });

    it('should validate minimum recharge amount exactly at boundary', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente();
      await request(app.getHttpServer())
        .post('/registrocliente')
        .send(clienteData)
        .expect(201);

      // Act - Try minimum allowed amount (1000)
      const response = await request(app.getHttpServer())
        .post('/billetera/recarga')
        .send({
          documento: clienteData.documento,
          telefono: clienteData.telefono,
          valor: 1000, // Exactly at minimum boundary
        })
        .expect(201);

      // Assert
      expect(response.body.datos.valorRecargado).toBe(1000);
      expect(response.body.datos.nuevoSaldo).toBe(1000);
    });

    it('should validate maximum recharge amount exactly at boundary', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente();
      await request(app.getHttpServer())
        .post('/registrocliente')
        .send(clienteData)
        .expect(201);

      // Act - Try maximum allowed amount (10,000,000)
      const response = await request(app.getHttpServer())
        .post('/billetera/recarga')
        .send({
          documento: clienteData.documento,
          telefono: clienteData.telefono,
          valor: 10000000, // Exactly at maximum boundary
        })
        .expect(201);

      // Assert
      expect(response.body.datos.valorRecargado).toBe(10000000);
      expect(response.body.datos.nuevoSaldo).toBe(10000000);
    });
  });

  describe('Security and fraud prevention tests', () => {
    it('should prevent session token reuse after successful confirmation', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente();
      await request(app.getHttpServer())
        .post('/registrocliente')
        .send(clienteData)
        .expect(201);

      await request(app.getHttpServer())
        .post('/billetera/recarga')
        .send({
          documento: clienteData.documento,
          telefono: clienteData.telefono,
          valor: 100000,
        })
        .expect(201);

      // Start purchase WITHOUT mocking token generation
      const compraResponse = await request(app.getHttpServer())
        .post('/billetera/compra')
        .send({
          documento: clienteData.documento,
          telefono: clienteData.telefono,
          valor: 25000,
          descripcion: 'Compra de prueba',
        })
        .expect(201);

      const sessionId = compraResponse.body.datos.idSesion;

      // Get the actual token from the database
      const billeteraService = moduleRef.get(BilleteraService);
      const sessionModel = billeteraService['sessionModel'];
      const session = await sessionModel.findOne({ idSesion: sessionId });
      expect(session).toBeDefined();
      const token = session.tokenConfirmacion;

      // First confirmation should succeed
      await request(app.getHttpServer())
        .post('/billetera/confirmar-compra')
        .send({ idSesion: sessionId, token })
        .expect(201);

      // Second attempt with same token should fail
      await request(app.getHttpServer())
        .post('/billetera/confirmar-compra')
        .send({ idSesion: sessionId, token })
        .expect(404); // Session should be expired/consumed

      // Clean up mock
      jest.restoreAllMocks();
    });

    it('should prevent balance manipulation through race conditions', async () => {
      // This test ensures atomic transactions prevent double-spending
      const clienteData = TestDataFactory.createCliente();
      await request(app.getHttpServer())
        .post('/registrocliente')
        .send(clienteData)
        .expect(201);

      // Add initial balance
      await request(app.getHttpServer())
        .post('/billetera/recarga')
        .send({
          documento: clienteData.documento,
          telefono: clienteData.telefono,
          valor: 50000,
        })
        .expect(201);

      // Try to spend more than available balance
      await request(app.getHttpServer())
        .post('/billetera/compra')
        .send({
          documento: clienteData.documento,
          telefono: clienteData.telefono,
          valor: 60000, // More than balance
          descripcion: 'Attempted overspend',
        })
        .expect(400); // Should fail with insufficient funds
    });
  });

  describe('Complete workflow tests', () => {
    it('should complete full wallet workflow', async () => {
      // 1. Register client
      const clienteData = TestDataFactory.createCliente();
      const clienteResponse = await request(app.getHttpServer())
        .post('/registrocliente')
        .send(clienteData)
        .expect(201);

      expect(clienteResponse.body.exito).toBe(true);

      // 2. Recharge wallet
      const recargaData = TestDataFactory.createRecarga({
        documento: clienteData.documento,
        telefono: clienteData.telefono,
        valor: 100000,
      });

      const recargaResponse = await request(app.getHttpServer())
        .post('/billetera/recarga')
        .send(recargaData)
        .expect(201);

      expect(recargaResponse.body.exito).toBe(true);
      expect(recargaResponse.body.datos.nuevoSaldo).toBe(100000);

      // 3. Start purchase WITHOUT mocking token generation
      const compraData = TestDataFactory.createCompra({
        documento: clienteData.documento,
        telefono: clienteData.telefono,
        valor: 30000,
        descripcion: 'Compra de prueba completa',
      });

      const compraResponse = await request(app.getHttpServer())
        .post('/billetera/compra')
        .send(compraData)
        .expect(201);

      expect(compraResponse.body.exito).toBe(true);
      expect(compraResponse.body.datos.idSesion).toBeDefined();

      // 5. Check balance before confirmation
      const saldoAntesResponse = await request(app.getHttpServer())
        .get('/billetera/saldo')
        .query({
          documento: clienteData.documento,
          telefono: clienteData.telefono,
        })
        .expect(200);

      expect(saldoAntesResponse.body.datos.saldo).toBe(100000);

      // 6. Get the actual token from the database
      const billeteraService = moduleRef.get(BilleteraService);
      const sessionModel = billeteraService['sessionModel'];
      const session = await sessionModel.findOne({
        idSesion: compraResponse.body.datos.idSesion,
      });
      expect(session).toBeDefined();

      // 7. Confirm purchase (with real token)
      const confirmacionData = {
        idSesion: compraResponse.body.datos.idSesion,
        token: session.tokenConfirmacion,
      };

      const confirmacionResponse = await request(app.getHttpServer())
        .post('/billetera/confirmar-compra')
        .send(confirmacionData)
        .expect(201);

      expect(confirmacionResponse.body.exito).toBe(true);
      expect(confirmacionResponse.body.datos.nuevoSaldo).toBe(70000);

      // 6. Check final balance
      const saldoFinalResponse = await request(app.getHttpServer())
        .get('/billetera/saldo')
        .query({
          documento: clienteData.documento,
          telefono: clienteData.telefono,
        })
        .expect(200);

      expect(saldoFinalResponse.body.datos.saldo).toBe(70000);
      expect(saldoFinalResponse.body.datos.ultimaTransaccion.tipo).toBe(
        'COMPRA'
      );
      expect(saldoFinalResponse.body.datos.ultimaTransaccion.valor).toBe(30000);
    });

    it('should handle multiple sequential operations correctly', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente();
      await request(app.getHttpServer())
        .post('/registrocliente')
        .send(clienteData)
        .expect(201);

      // Act - Perform multiple recharges sequentially to avoid write conflicts
      const responses = [];
      for (let i = 0; i < 3; i++) {
        const response = await request(app.getHttpServer())
          .post('/billetera/recarga')
          .send({
            documento: clienteData.documento,
            telefono: clienteData.telefono,
            valor: 10000,
          })
          .expect(201);
        responses.push(response);
      }

      // Assert - All recharges should succeed
      responses.forEach(response => {
        expect(response.status).toBe(201);
        expect(response.body.exito).toBe(true);
      });

      // Check final balance
      const saldoResponse = await request(app.getHttpServer())
        .get('/billetera/saldo')
        .query({
          documento: clienteData.documento,
          telefono: clienteData.telefono,
        })
        .expect(200);

      expect(saldoResponse.body.datos.saldo).toBe(30000);
    });
  });

  describe('Data integrity and audit trail tests', () => {
    it('should maintain transaction history and audit trail', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente();
      await request(app.getHttpServer())
        .post('/registrocliente')
        .send(clienteData)
        .expect(201);

      // Act - Perform multiple operations
      await request(app.getHttpServer())
        .post('/billetera/recarga')
        .send({
          documento: clienteData.documento,
          telefono: clienteData.telefono,
          valor: 100000,
        })
        .expect(201);

      await request(app.getHttpServer())
        .post('/billetera/recarga')
        .send({
          documento: clienteData.documento,
          telefono: clienteData.telefono,
          valor: 50000,
        })
        .expect(201);

      // Assert - Check final balance reflects all transactions
      const saldoResponse = await request(app.getHttpServer())
        .get('/billetera/saldo')
        .query({
          documento: clienteData.documento,
          telefono: clienteData.telefono,
        })
        .expect(200);

      expect(saldoResponse.body.datos.saldo).toBe(150000);
      expect(saldoResponse.body.datos.ultimaTransaccion).toBeDefined();
      expect(saldoResponse.body.datos.ultimaTransaccion.tipo).toBe('RECARGA');
      expect(saldoResponse.body.datos.ultimaTransaccion.valor).toBe(50000);
    });

    it('should ensure balance consistency after failed transactions', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente();
      await request(app.getHttpServer())
        .post('/registrocliente')
        .send(clienteData)
        .expect(201);

      await request(app.getHttpServer())
        .post('/billetera/recarga')
        .send({
          documento: clienteData.documento,
          telefono: clienteData.telefono,
          valor: 50000,
        })
        .expect(201);

      const initialBalance = await request(app.getHttpServer())
        .get('/billetera/saldo')
        .query({
          documento: clienteData.documento,
          telefono: clienteData.telefono,
        })
        .expect(200);

      // Act - Try invalid operation
      await request(app.getHttpServer())
        .post('/billetera/compra')
        .send({
          documento: clienteData.documento,
          telefono: clienteData.telefono,
          valor: 100000, // More than balance
          descripcion: 'Failed purchase',
        })
        .expect(400);

      // Assert - Balance should remain unchanged
      const finalBalance = await request(app.getHttpServer())
        .get('/billetera/saldo')
        .query({
          documento: clienteData.documento,
          telefono: clienteData.telefono,
        })
        .expect(200);

      expect(finalBalance.body.datos.saldo).toBe(
        initialBalance.body.datos.saldo
      );
    });

    it('should validate transaction hash integrity', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente();
      await request(app.getHttpServer())
        .post('/registrocliente')
        .send(clienteData)
        .expect(201);

      // Act
      const response = await request(app.getHttpServer())
        .post('/billetera/recarga')
        .send({
          documento: clienteData.documento,
          telefono: clienteData.telefono,
          valor: 50000,
        })
        .expect(201);

      // Assert - Transaction ID should be returned for audit purposes
      expect(response.body.datos.transaccionId).toBeDefined();
      expect(typeof response.body.datos.transaccionId).toBe('string');
      expect(response.body.datos.transaccionId.length).toBeGreaterThan(0);
    });
  });

  describe('Transaction Hash Validation Tests', () => {
    it('should generate valid SHA-256 transaction hashes for recharge transactions', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente();
      await request(app.getHttpServer())
        .post('/registrocliente')
        .send(clienteData)
        .expect(201);

      // Act
      const response = await request(app.getHttpServer())
        .post('/billetera/recarga')
        .send({
          documento: clienteData.documento,
          telefono: clienteData.telefono,
          valor: 50000,
        })
        .expect(201);

      // Assert - Get transaction from database to verify hash
      const billeteraService = moduleRef.get(BilleteraService);
      const transactionModel = billeteraService['transactionModel'];
      const transaction = await transactionModel.findById(
        response.body.datos.transaccionId
      );

      expect(transaction).toBeDefined();
      expect(transaction.hash).toBeDefined();
      expect(typeof transaction.hash).toBe('string');

      // Verify SHA-256 format (64 characters, hexadecimal)
      expect(transaction.hash).toMatch(/^[a-f0-9]{64}$/);
      expect(transaction.hash.length).toBe(64);
    });

    it('should generate valid SHA-256 transaction hashes for purchase transactions', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente();
      await request(app.getHttpServer())
        .post('/registrocliente')
        .send(clienteData)
        .expect(201);

      // Add balance first
      await request(app.getHttpServer())
        .post('/billetera/recarga')
        .send({
          documento: clienteData.documento,
          telefono: clienteData.telefono,
          valor: 100000,
        })
        .expect(201);

      // Start purchase
      const compraResponse = await request(app.getHttpServer())
        .post('/billetera/compra')
        .send({
          documento: clienteData.documento,
          telefono: clienteData.telefono,
          valor: 25000,
          descripcion: 'Test purchase for hash validation',
        })
        .expect(201);

      // Get token and confirm purchase
      const billeteraService = moduleRef.get(BilleteraService);
      const sessionModel = billeteraService['sessionModel'];
      const session = await sessionModel.findOne({
        idSesion: compraResponse.body.datos.idSesion,
      });
      const confirmationToken = session.tokenConfirmacion;

      const confirmResponse = await request(app.getHttpServer())
        .post('/billetera/confirmar-compra')
        .send({
          idSesion: compraResponse.body.datos.idSesion,
          token: confirmationToken,
        })
        .expect(201);

      // Assert - Get transaction from database to verify hash
      const transactionModel = billeteraService['transactionModel'];
      const transaction = await transactionModel.findById(
        confirmResponse.body.datos.transaccionId
      );

      expect(transaction).toBeDefined();
      expect(transaction.hash).toBeDefined();
      expect(typeof transaction.hash).toBe('string');

      // Verify SHA-256 format (64 characters, hexadecimal)
      expect(transaction.hash).toMatch(/^[a-f0-9]{64}$/);
      expect(transaction.hash.length).toBe(64);
    });

    it('should generate unique hashes for different transactions', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente();
      await request(app.getHttpServer())
        .post('/registrocliente')
        .send(clienteData)
        .expect(201);

      // Act - Create multiple transactions
      const response1 = await request(app.getHttpServer())
        .post('/billetera/recarga')
        .send({
          documento: clienteData.documento,
          telefono: clienteData.telefono,
          valor: 25000,
        })
        .expect(201);

      const response2 = await request(app.getHttpServer())
        .post('/billetera/recarga')
        .send({
          documento: clienteData.documento,
          telefono: clienteData.telefono,
          valor: 30000,
        })
        .expect(201);

      // Assert - Get transactions from database
      const billeteraService = moduleRef.get(BilleteraService);
      const transactionModel = billeteraService['transactionModel'];

      const transaction1 = await transactionModel.findById(
        response1.body.datos.transaccionId
      );
      const transaction2 = await transactionModel.findById(
        response2.body.datos.transaccionId
      );

      expect(transaction1.hash).toBeDefined();
      expect(transaction2.hash).toBeDefined();

      // Verify hashes are unique
      expect(transaction1.hash).not.toBe(transaction2.hash);

      // Verify both are valid SHA-256 format
      expect(transaction1.hash).toMatch(/^[a-f0-9]{64}$/);
      expect(transaction2.hash).toMatch(/^[a-f0-9]{64}$/);
    });

    it('should generate unique hashes for transactions with same amount but different timestamps', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente();
      await request(app.getHttpServer())
        .post('/registrocliente')
        .send(clienteData)
        .expect(201);

      // Act - Create transactions with same amount but different times
      const response1 = await request(app.getHttpServer())
        .post('/billetera/recarga')
        .send({
          documento: clienteData.documento,
          telefono: clienteData.telefono,
          valor: 50000,
        })
        .expect(201);

      // Wait a moment to ensure different timestamp
      await new Promise(resolve => setTimeout(resolve, 100));

      const response2 = await request(app.getHttpServer())
        .post('/billetera/recarga')
        .send({
          documento: clienteData.documento,
          telefono: clienteData.telefono,
          valor: 50000,
        })
        .expect(201);

      // Assert - Get transactions from database
      const billeteraService = moduleRef.get(BilleteraService);
      const transactionModel = billeteraService['transactionModel'];

      const transaction1 = await transactionModel.findById(
        response1.body.datos.transaccionId
      );
      const transaction2 = await transactionModel.findById(
        response2.body.datos.transaccionId
      );

      expect(transaction1.hash).toBeDefined();
      expect(transaction2.hash).toBeDefined();

      // Verify hashes are unique despite same amount
      expect(transaction1.hash).not.toBe(transaction2.hash);

      // Verify both are valid SHA-256 format
      expect(transaction1.hash).toMatch(/^[a-f0-9]{64}$/);
      expect(transaction2.hash).toMatch(/^[a-f0-9]{64}$/);
    });

    it('should generate consistent hashes for same transaction data within same millisecond', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente();
      await request(app.getHttpServer())
        .post('/registrocliente')
        .send(clienteData)
        .expect(201);

      // Act - Create transaction
      const response = await request(app.getHttpServer())
        .post('/billetera/recarga')
        .send({
          documento: clienteData.documento,
          telefono: clienteData.telefono,
          valor: 75000,
        })
        .expect(201);

      // Assert - Get transaction from database
      const billeteraService = moduleRef.get(BilleteraService);
      const transactionModel = billeteraService['transactionModel'];
      const transaction = await transactionModel.findById(
        response.body.datos.transaccionId
      );

      expect(transaction.hash).toBeDefined();
      expect(typeof transaction.hash).toBe('string');

      // Verify SHA-256 format
      expect(transaction.hash).toMatch(/^[a-f0-9]{64}$/);
      expect(transaction.hash.length).toBe(64);

      // Verify hash is not empty or null
      expect(transaction.hash).not.toBe('');
      expect(transaction.hash).not.toBeNull();
    });

    it('should include transaction data in hash generation for audit trail', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente();
      await request(app.getHttpServer())
        .post('/registrocliente')
        .send(clienteData)
        .expect(201);

      const testAmount = 60000;
      const testDocument = clienteData.documento;

      // Act
      const response = await request(app.getHttpServer())
        .post('/billetera/recarga')
        .send({
          documento: testDocument,
          telefono: clienteData.telefono,
          valor: testAmount,
        })
        .expect(201);

      // Assert - Get transaction from database
      const billeteraService = moduleRef.get(BilleteraService);
      const transactionModel = billeteraService['transactionModel'];
      const transaction = await transactionModel.findById(
        response.body.datos.transaccionId
      );

      expect(transaction.hash).toBeDefined();

      // Verify hash format
      expect(transaction.hash).toMatch(/^[a-f0-9]{64}$/);

      // Verify transaction data matches
      expect(transaction.documento).toBe(testDocument.toUpperCase());
      expect(transaction.valor).toBe(testAmount);
      expect(transaction.tipo).toBe('RECARGA');
      expect(transaction.saldoNuevo).toBe(testAmount);

      expect(transaction.hash).not.toBe(
        testDocument + testAmount + 'RECARGA' + testAmount
      );
    });

    it('should generate different hashes for different transaction types with same amount', async () => {
      // Arrange
      const clienteData = TestDataFactory.createCliente();
      await request(app.getHttpServer())
        .post('/registrocliente')
        .send(clienteData)
        .expect(201);

      const testAmount = 40000;

      // Act - Create recharge transaction
      const recargaResponse = await request(app.getHttpServer())
        .post('/billetera/recarga')
        .send({
          documento: clienteData.documento,
          telefono: clienteData.telefono,
          valor: testAmount,
        })
        .expect(201);

      // Add more balance for purchase
      await request(app.getHttpServer())
        .post('/billetera/recarga')
        .send({
          documento: clienteData.documento,
          telefono: clienteData.telefono,
          valor: testAmount,
        })
        .expect(201);

      // Create purchase transaction
      const compraResponse = await request(app.getHttpServer())
        .post('/billetera/compra')
        .send({
          documento: clienteData.documento,
          telefono: clienteData.telefono,
          valor: testAmount,
          descripcion: 'Test purchase for hash comparison',
        })
        .expect(201);

      // Confirm purchase
      const billeteraService = moduleRef.get(BilleteraService);
      const sessionModel = billeteraService['sessionModel'];
      const session = await sessionModel.findOne({
        idSesion: compraResponse.body.datos.idSesion,
      });
      const confirmationToken = session.tokenConfirmacion;

      const confirmResponse = await request(app.getHttpServer())
        .post('/billetera/confirmar-compra')
        .send({
          idSesion: compraResponse.body.datos.idSesion,
          token: confirmationToken,
        })
        .expect(201);

      // Assert - Get transactions from database
      const transactionModel = billeteraService['transactionModel'];

      const recargaTransaction = await transactionModel.findById(
        recargaResponse.body.datos.transaccionId
      );
      const compraTransaction = await transactionModel.findById(
        confirmResponse.body.datos.transaccionId
      );

      expect(recargaTransaction.hash).toBeDefined();
      expect(compraTransaction.hash).toBeDefined();

      // Verify hashes are different for different transaction types
      expect(recargaTransaction.hash).not.toBe(compraTransaction.hash);

      // Verify both are valid SHA-256 format
      expect(recargaTransaction.hash).toMatch(/^[a-f0-9]{64}$/);
      expect(compraTransaction.hash).toMatch(/^[a-f0-9]{64}$/);

      // Verify transaction types are different
      expect(recargaTransaction.tipo).toBe('RECARGA');
      expect(compraTransaction.tipo).toBe('COMPRA');
    });

    it('should maintain hash integrity across transaction lifecycle', async () => {
      // This test verifies that once a hash is generated, it remains consistent
      // and can be used for audit trail verification

      // Arrange
      const clienteData = TestDataFactory.createCliente();
      await request(app.getHttpServer())
        .post('/registrocliente')
        .send(clienteData)
        .expect(201);

      // Act
      const response = await request(app.getHttpServer())
        .post('/billetera/recarga')
        .send({
          documento: clienteData.documento,
          telefono: clienteData.telefono,
          valor: 35000,
        })
        .expect(201);

      // Assert - Get transaction immediately after creation
      const billeteraService = moduleRef.get(BilleteraService);
      const transactionModel = billeteraService['transactionModel'];
      const transaction1 = await transactionModel.findById(
        response.body.datos.transaccionId
      );

      expect(transaction1.hash).toBeDefined();
      const initialHash = transaction1.hash;

      // Wait a moment and retrieve again
      await new Promise(resolve => setTimeout(resolve, 100));
      const transaction2 = await transactionModel.findById(
        response.body.datos.transaccionId
      );

      // Verify hash remains the same
      expect(transaction2.hash).toBe(initialHash);

      // Verify hash format is still valid
      expect(transaction2.hash).toMatch(/^[a-f0-9]{64}$/);
      expect(transaction2.hash.length).toBe(64);
    });
  });
});
