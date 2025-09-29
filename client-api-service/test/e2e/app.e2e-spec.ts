import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { AppModule } from '../../src/app.module';
import { DatabaseService } from '../../src/modules/database/database.service';
import { TestDataFactory, MockFactory, cleanupMocks } from './setup';
import { AllExceptionsFilter } from '../../src/common/filters/all-exceptions.filter';
import * as request from 'supertest';

describe('ePayco Client API E2E Tests', () => {
  let app: INestApplication;
  let moduleRef: TestingModule;
  let databaseService: jest.Mocked<DatabaseService>;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(DatabaseService)
      .useValue(MockFactory.createMockDatabaseService())
      .compile();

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

    app.useGlobalFilters(new AllExceptionsFilter());

    await app.init();

    databaseService = moduleRef.get(DatabaseService);
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    await cleanupMocks();
  });

  describe('Complete User Journey Tests', () => {
    it('should complete full user registration and wallet usage journey', async () => {
      // Step 1: Register a new client
      const clienteData = TestDataFactory.createCliente({
        documento: '12345678',
        nombres: 'Juan Carlos Pérez',
        email: 'juan.perez@test.com',
        telefono: '3001234567',
      });

      const registroResponse =
        MockFactory.createSuccessfulRegistroClienteResponse();
      databaseService.registrarCliente.mockResolvedValue(registroResponse);

      const registroResult = await request(app.getHttpServer())
        .post('/api/registrocliente')
        .send(clienteData)
        .expect(200);

      expect(registroResult.body).toMatchObject({
        exito: true,
        mensaje: 'Cliente registrado exitosamente',
        codigo: 'CLIENTE_REGISTRADO',
        datos: {
          documento: '12345678',
          nombres: 'Juan Carlos Pérez',
          email: 'juan.perez@test.com',
          saldoInicial: 0,
        },
      });

      // Step 2: First wallet recharge
      const primeraRecarga = {
        ...MockFactory.createSuccessfulRecargaResponse(),
        datos: {
          ...MockFactory.createSuccessfulRecargaResponse().datos,
          valorRecargado: 100000,
          saldoAnterior: 0,
          nuevoSaldo: 100000,
        },
      };
      databaseService.recargarBilletera.mockResolvedValue(primeraRecarga);

      const recargaResult = await request(app.getHttpServer())
        .post('/api/billetera/recarga')
        .send({
          documento: '12345678',
          telefono: '3001234567',
          valor: 100000,
        })
        .expect(200);

      expect(recargaResult.body).toMatchObject({
        exito: true,
        mensaje: 'Recarga exitosa',
        codigo: 'RECARGA_EXITOSA',
        datos: {
          valorRecargado: 100000,
          saldoAnterior: 0,
          nuevoSaldo: 100000,
        },
      });

      // Step 3: Check balance after recharge
      const saldoResponse = {
        ...MockFactory.createSuccessfulSaldoResponse(),
        datos: {
          ...MockFactory.createSuccessfulSaldoResponse().datos,
          saldo: 100000,
          ultimaTransaccion: {
            fecha: new Date().toISOString(),
            tipo: 'RECARGA',
            valor: 100000,
          },
        },
      };
      databaseService.consultarSaldo.mockResolvedValue(saldoResponse);

      const saldoDespuesRecarga = await request(app.getHttpServer())
        .get('/api/billetera/saldo')
        .query({
          documento: '12345678',
          telefono: '3001234567',
        })
        .expect(200);

      expect(saldoDespuesRecarga.body.datos.saldo).toBe(100000);
      expect(saldoDespuesRecarga.body.datos.ultimaTransaccion.tipo).toBe(
        'RECARGA'
      );

      // Step 4: Start first purchase
      const primeraCompra = {
        ...MockFactory.createSuccessfulCompraResponse(),
        datos: {
          ...MockFactory.createSuccessfulCompraResponse().datos,
          descripcion: 'Compra en supermercado',
        },
      };
      databaseService.iniciarCompra.mockResolvedValue(primeraCompra);

      const compraResult = await request(app.getHttpServer())
        .post('/api/billetera/compra')
        .send({
          documento: '12345678',
          telefono: '3001234567',
          valor: 25000,
          descripcion: 'Compra en supermercado',
        })
        .expect(200);

      expect(compraResult.body).toMatchObject({
        exito: true,
        mensaje: 'Se ha enviado un correo con el código de confirmación',
        codigo: 'COMPRA_INICIADA',
        datos: {
          valor: 25000,
          descripcion: 'Compra en supermercado',
        },
      });

      const sessionId1 = compraResult.body.datos.idSesion;

      // Step 5: Confirm first purchase
      const confirmacion1 = {
        ...MockFactory.createSuccessfulConfirmacionResponse(),
        datos: {
          ...MockFactory.createSuccessfulConfirmacionResponse().datos,
          valor: 25000,
          saldoAnterior: 100000,
          nuevoSaldo: 75000,
          descripcion: 'Compra en supermercado',
        },
      };
      databaseService.confirmarCompra.mockResolvedValue(confirmacion1);

      const confirmacionResult = await request(app.getHttpServer())
        .post('/api/billetera/confirmar-compra')
        .send({
          idSesion: sessionId1,
          token: '123456',
        })
        .expect(200);

      expect(confirmacionResult.body).toMatchObject({
        exito: true,
        mensaje: 'Pago confirmado exitosamente',
        codigo: 'PAGO_CONFIRMADO',
        datos: {
          valor: 25000,
          saldoAnterior: 100000,
          nuevoSaldo: 75000,
          descripcion: 'Compra en supermercado',
        },
      });

      // Step 6: Second recharge
      const segundaRecarga = {
        ...MockFactory.createSuccessfulRecargaResponse(),
        datos: {
          ...MockFactory.createSuccessfulRecargaResponse().datos,
          saldoAnterior: 75000,
          nuevoSaldo: 125000,
        },
      };
      databaseService.recargarBilletera.mockResolvedValue(segundaRecarga);

      const segundaRecargaResult = await request(app.getHttpServer())
        .post('/api/billetera/recarga')
        .send({
          documento: '12345678',
          telefono: '3001234567',
          valor: 50000,
        })
        .expect(200);

      expect(segundaRecargaResult.body.datos.nuevoSaldo).toBe(125000);

      // Step 7: Start second purchase
      const segundaCompra = MockFactory.createSuccessfulCompraResponse();
      databaseService.iniciarCompra.mockResolvedValue(segundaCompra);

      const segundaCompraResult = await request(app.getHttpServer())
        .post('/api/billetera/compra')
        .send({
          documento: '12345678',
          telefono: '3001234567',
          valor: 40000,
          descripcion: 'Compra en farmacia',
        })
        .expect(200);

      const sessionId2 = segundaCompraResult.body.datos.idSesion;

      // Step 8: Confirm second purchase
      const confirmacion2 = {
        ...MockFactory.createSuccessfulConfirmacionResponse(),
        datos: {
          ...MockFactory.createSuccessfulConfirmacionResponse().datos,
          saldoAnterior: 125000,
          nuevoSaldo: 85000,
        },
      };
      databaseService.confirmarCompra.mockResolvedValue(confirmacion2);

      const confirmacion2Result = await request(app.getHttpServer())
        .post('/api/billetera/confirmar-compra')
        .send({
          idSesion: sessionId2,
          token: '123456',
        })
        .expect(200);

      expect(confirmacion2Result.body.datos.nuevoSaldo).toBe(85000);

      // Step 9: Final balance check
      const saldoFinal = {
        ...MockFactory.createSuccessfulSaldoResponse(),
        datos: {
          ...MockFactory.createSuccessfulSaldoResponse().datos,
          saldo: 85000,
          ultimaTransaccion: {
            fecha: new Date().toISOString(),
            tipo: 'COMPRA',
            valor: 40000,
          },
        },
      };
      databaseService.consultarSaldo.mockResolvedValue(saldoFinal);

      const saldoFinalResult = await request(app.getHttpServer())
        .get('/api/billetera/saldo')
        .query({
          documento: '12345678',
          telefono: '3001234567',
        })
        .expect(200);

      expect(saldoFinalResult.body.datos.saldo).toBe(85000);
      expect(saldoFinalResult.body.datos.ultimaTransaccion.tipo).toBe('COMPRA');
      expect(saldoFinalResult.body.datos.ultimaTransaccion.valor).toBe(40000);
    });

    it('should handle multiple users with concurrent operations', async () => {
      // Create multiple users
      const usuarios = TestDataFactory.createMultipleClientes(3);
      const usuariosRegistrados = [];

      // Register all users
      for (const usuario of usuarios) {
        const registroResponse =
          MockFactory.createSuccessfulRegistroClienteResponse();
        databaseService.registrarCliente.mockResolvedValue(registroResponse);

        const response = await request(app.getHttpServer())
          .post('/api/registrocliente')
          .send(usuario)
          .expect(200);

        usuariosRegistrados.push({ ...usuario, ...response.body.datos });
      }

      // Perform concurrent recharges for all users
      const recargaPromises = usuariosRegistrados.map(usuario => {
        const recargaResponse = MockFactory.createSuccessfulRecargaResponse();
        databaseService.recargarBilletera.mockResolvedValue(recargaResponse);

        return request(app.getHttpServer())
          .post('/api/billetera/recarga')
          .send({
            documento: usuario.documento,
            telefono: usuario.telefono,
            valor: 50000,
          });
      });

      const recargaResponses = await Promise.all(recargaPromises);
      recargaResponses.forEach(response => {
        expect(response.status).toBe(200);
        expect(response.body.exito).toBe(true);
      });

      // Perform concurrent purchases for all users
      const compraPromises = usuariosRegistrados.map(usuario => {
        const compraResponse = MockFactory.createSuccessfulCompraResponse();
        databaseService.iniciarCompra.mockResolvedValue(compraResponse);

        return request(app.getHttpServer()).post('/api/billetera/compra').send({
          documento: usuario.documento,
          telefono: usuario.telefono,
          valor: 20000,
          descripcion: 'Compra concurrente',
        });
      });

      const compraResponses = await Promise.all(compraPromises);
      compraResponses.forEach(response => {
        expect(response.status).toBe(200);
        expect(response.body.exito).toBe(true);
      });

      // Verify all users have correct balances
      const saldoPromises = usuariosRegistrados.map(usuario => {
        const saldoResponse = MockFactory.createSuccessfulSaldoResponse();
        databaseService.consultarSaldo.mockResolvedValue(saldoResponse);

        return request(app.getHttpServer()).get('/api/billetera/saldo').query({
          documento: usuario.documento,
          telefono: usuario.telefono,
        });
      });

      const saldoResponses = await Promise.all(saldoPromises);
      saldoResponses.forEach(response => {
        expect(response.status).toBe(200);
        expect(response.body.datos.saldo).toBe(50000); // 50000 - 0 (no purchase confirmed yet)
      });
    });

    it('should handle error scenarios gracefully', async () => {
      // Register a user
      const clienteData = TestDataFactory.createCliente();
      const registroResponse =
        MockFactory.createSuccessfulRegistroClienteResponse();
      databaseService.registrarCliente.mockResolvedValue(registroResponse);

      await request(app.getHttpServer())
        .post('/api/registrocliente')
        .send(clienteData)
        .expect(200);

      // Try to recharge with non-existent user
      const clientNotFoundError =
        MockFactory.createClientNotFoundErrorResponse();
      databaseService.recargarBilletera.mockRejectedValue(clientNotFoundError);

      await request(app.getHttpServer())
        .post('/api/billetera/recarga')
        .send({
          documento: 'NONEXISTENT',
          telefono: '3009999999',
          valor: 50000,
        })
        .expect(404);

      // Try to purchase with insufficient funds
      const insufficientFundsError = MockFactory.createErrorResponse(
        'FONDOS_INSUFICIENTES',
        'Fondos insuficientes'
      );
      databaseService.iniciarCompra.mockRejectedValue(insufficientFundsError);

      await request(app.getHttpServer())
        .post('/api/billetera/compra')
        .send({
          documento: clienteData.documento,
          telefono: clienteData.telefono,
          valor: 100000, // More than available balance (0)
          descripcion: 'Compra sin fondos',
        })
        .expect(400);

      // Try to confirm non-existent purchase
      const sessionNotFoundError = MockFactory.createErrorResponse(
        'SESION_NO_ENCONTRADA',
        'Sesión no encontrada',
        404
      );
      databaseService.confirmarCompra.mockRejectedValue(sessionNotFoundError);

      await request(app.getHttpServer())
        .post('/api/billetera/confirmar-compra')
        .send({
          idSesion: 'non-existent-session',
          token: '123456',
        })
        .expect(404);

      // Try to check balance of non-existent user
      databaseService.consultarSaldo.mockRejectedValue(clientNotFoundError);

      await request(app.getHttpServer())
        .get('/api/billetera/saldo')
        .query({
          documento: 'NONEXISTENT',
          telefono: '3009999999',
        })
        .expect(404);
    });

    it('should handle edge cases and boundary conditions', async () => {
      // Register user with edge case data
      const edgeCaseCliente =
        TestDataFactory.createEdgeCaseData().minValidCliente;
      const registroResponse =
        MockFactory.createSuccessfulRegistroClienteResponse();
      databaseService.registrarCliente.mockResolvedValue(registroResponse);

      await request(app.getHttpServer())
        .post('/api/registrocliente')
        .send(edgeCaseCliente)
        .expect(200);

      // Test minimum valid recharge
      const minRecargaResponse = {
        ...MockFactory.createSuccessfulRecargaResponse(),
        datos: {
          ...MockFactory.createSuccessfulRecargaResponse().datos,
          valorRecargado: 1000,
          saldoAnterior: 0,
          nuevoSaldo: 1000,
        },
      };
      databaseService.recargarBilletera.mockResolvedValue(minRecargaResponse);

      const minRecarga = await request(app.getHttpServer())
        .post('/api/billetera/recarga')
        .send({
          documento: edgeCaseCliente.documento,
          telefono: edgeCaseCliente.telefono,
          valor: 1000, // Minimum valid amount
        })
        .expect(200);

      expect(minRecarga.body.datos.nuevoSaldo).toBe(1000);

      // Test maximum valid recharge
      const maxRecargaResponse = {
        ...MockFactory.createSuccessfulRecargaResponse(),
        datos: {
          ...MockFactory.createSuccessfulRecargaResponse().datos,
          valorRecargado: 10000000,
          nuevoSaldo: 10001000,
        },
      };
      databaseService.recargarBilletera.mockResolvedValue(maxRecargaResponse);

      const maxRecarga = await request(app.getHttpServer())
        .post('/api/billetera/recarga')
        .send({
          documento: edgeCaseCliente.documento,
          telefono: edgeCaseCliente.telefono,
          valor: 10000000, // Maximum valid amount
        })
        .expect(200);

      expect(maxRecarga.body.datos.nuevoSaldo).toBe(10001000);

      // Test minimum valid purchase
      const minCompraResponse = MockFactory.createSuccessfulCompraResponse();
      databaseService.iniciarCompra.mockResolvedValue(minCompraResponse);

      const minCompra = await request(app.getHttpServer())
        .post('/api/billetera/compra')
        .send({
          documento: edgeCaseCliente.documento,
          telefono: edgeCaseCliente.telefono,
          valor: 1000,
          descripcion: 'A', // Minimum length description
        })
        .expect(200);

      const sessionId = minCompra.body.datos.idSesion;

      // Confirm minimum purchase
      const confirmacionResponse =
        MockFactory.createSuccessfulConfirmacionResponse();
      databaseService.confirmarCompra.mockResolvedValue(confirmacionResponse);

      await request(app.getHttpServer())
        .post('/api/billetera/confirmar-compra')
        .send({
          idSesion: sessionId,
          token: '123456',
        })
        .expect(200);

      // Verify final balance
      const saldoFinalResponse = {
        ...MockFactory.createSuccessfulSaldoResponse(),
        datos: {
          ...MockFactory.createSuccessfulSaldoResponse().datos,
          saldo: 10000000,
        },
      };
      databaseService.consultarSaldo.mockResolvedValue(saldoFinalResponse);

      const saldoFinal = await request(app.getHttpServer())
        .get('/api/billetera/saldo')
        .query({
          documento: edgeCaseCliente.documento,
          telefono: edgeCaseCliente.telefono,
        })
        .expect(200);

      expect(saldoFinal.body.datos.saldo).toBe(10000000);
    });

    it('should maintain data consistency across operations', async () => {
      const clienteData = TestDataFactory.createCliente();
      const registroResponse =
        MockFactory.createSuccessfulRegistroClienteResponse();
      databaseService.registrarCliente.mockResolvedValue(registroResponse);

      await request(app.getHttpServer())
        .post('/api/registrocliente')
        .send(clienteData)
        .expect(200);

      // Perform multiple operations and verify consistency
      const operations = [
        { type: 'recarga', valor: 10000 },
        { type: 'recarga', valor: 20000 },
        { type: 'compra', valor: 15000, descripcion: 'Compra 1' },
        { type: 'recarga', valor: 5000 },
        { type: 'compra', valor: 10000, descripcion: 'Compra 2' },
      ];

      let expectedBalance = 0;
      const sessionIds = [];

      for (const operation of operations) {
        if (operation.type === 'recarga') {
          const recargaResponse = {
            ...MockFactory.createSuccessfulRecargaResponse(),
            datos: {
              ...MockFactory.createSuccessfulRecargaResponse().datos,
              valorRecargado: operation.valor,
              saldoAnterior: expectedBalance,
              nuevoSaldo: expectedBalance + operation.valor,
            },
          };
          databaseService.recargarBilletera.mockResolvedValue(recargaResponse);

          const response = await request(app.getHttpServer())
            .post('/api/billetera/recarga')
            .send({
              documento: clienteData.documento,
              telefono: clienteData.telefono,
              valor: operation.valor,
            })
            .expect(200);

          expectedBalance += operation.valor;
          expect(response.body.datos.nuevoSaldo).toBe(expectedBalance);
        } else if (operation.type === 'compra') {
          const compraResponse = MockFactory.createSuccessfulCompraResponse();
          databaseService.iniciarCompra.mockResolvedValue(compraResponse);

          const response = await request(app.getHttpServer())
            .post('/api/billetera/compra')
            .send({
              documento: clienteData.documento,
              telefono: clienteData.telefono,
              valor: operation.valor,
              descripcion: operation.descripcion,
            })
            .expect(200);

          sessionIds.push(response.body.datos.idSesion);
        }
      }

      // Confirm all purchases
      for (const sessionId of sessionIds) {
        const confirmacionResponse =
          MockFactory.createSuccessfulConfirmacionResponse();
        databaseService.confirmarCompra.mockResolvedValue(confirmacionResponse);

        await request(app.getHttpServer())
          .post('/api/billetera/confirmar-compra')
          .send({
            idSesion: sessionId,
            token: '123456',
          })
          .expect(200);

        expectedBalance -= 15000; // First purchase
        if (sessionIds.indexOf(sessionId) === 1) {
          expectedBalance -= 10000; // Second purchase
        }
      }

      // Verify final balance
      const saldoFinalResponse = {
        ...MockFactory.createSuccessfulSaldoResponse(),
        datos: {
          ...MockFactory.createSuccessfulSaldoResponse().datos,
          saldo: expectedBalance,
        },
      };
      databaseService.consultarSaldo.mockResolvedValue(saldoFinalResponse);

      const saldoFinal = await request(app.getHttpServer())
        .get('/api/billetera/saldo')
        .query({
          documento: clienteData.documento,
          telefono: clienteData.telefono,
        })
        .expect(200);

      expect(saldoFinal.body.datos.saldo).toBe(expectedBalance);
    });
  });

  describe('Performance and Load Tests', () => {
    it('should handle high volume of operations', async () => {
      const startTime = Date.now();

      // Create 10 users
      const usuarios = TestDataFactory.createMultipleClientes(10);
      const usuariosRegistrados = [];

      for (const usuario of usuarios) {
        const registroResponse =
          MockFactory.createSuccessfulRegistroClienteResponse();
        databaseService.registrarCliente.mockResolvedValue(registroResponse);

        const response = await request(app.getHttpServer())
          .post('/api/registrocliente')
          .send(usuario)
          .expect(200);
        usuariosRegistrados.push({ ...usuario, ...response.body.datos });
      }

      // Perform 50 recharges across all users
      const recargaPromises = Array(50)
        .fill(null)
        .map((_, index) => {
          const usuario =
            usuariosRegistrados[index % usuariosRegistrados.length];
          const recargaResponse = MockFactory.createSuccessfulRecargaResponse();
          databaseService.recargarBilletera.mockResolvedValue(recargaResponse);

          return request(app.getHttpServer())
            .post('/api/billetera/recarga')
            .send({
              documento: usuario.documento,
              telefono: usuario.telefono,
              valor: 1000,
            });
        });

      const recargaResponses = await Promise.all(recargaPromises);
      recargaResponses.forEach(response => {
        expect(response.status).toBe(200);
      });

      const endTime = Date.now();
      const duration = endTime - startTime;

      // Should complete within reasonable time (adjust threshold as needed)
      expect(duration).toBeLessThan(30000); // 30 seconds
    });

    it('should handle concurrent balance queries', async () => {
      const clienteData = TestDataFactory.createCliente();
      const registroResponse =
        MockFactory.createSuccessfulRegistroClienteResponse();
      databaseService.registrarCliente.mockResolvedValue(registroResponse);

      await request(app.getHttpServer())
        .post('/api/registrocliente')
        .send(clienteData)
        .expect(200);

      // Add some balance
      const recargaResponse = MockFactory.createSuccessfulRecargaResponse();
      databaseService.recargarBilletera.mockResolvedValue(recargaResponse);

      await request(app.getHttpServer())
        .post('/api/billetera/recarga')
        .send({
          documento: clienteData.documento,
          telefono: clienteData.telefono,
          valor: 50000,
        })
        .expect(200);

      // Perform 20 concurrent balance queries
      const saldoPromises = Array(20)
        .fill(null)
        .map(() => {
          const saldoResponse = MockFactory.createSuccessfulSaldoResponse();
          databaseService.consultarSaldo.mockResolvedValue(saldoResponse);

          return request(app.getHttpServer())
            .get('/api/billetera/saldo')
            .query({
              documento: clienteData.documento,
              telefono: clienteData.telefono,
            });
        });

      const saldoResponses = await Promise.all(saldoPromises);
      saldoResponses.forEach(response => {
        expect(response.status).toBe(200);
        expect(response.body.datos.saldo).toBe(50000);
      });
    });
  });
});
