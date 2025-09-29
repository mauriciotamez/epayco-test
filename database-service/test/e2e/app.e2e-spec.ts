import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { AppModule } from '../../src/app.module';
import { TestDataFactory, cleanupDatabase } from './setup';
import * as request from 'supertest';

describe('ePayco E2E Tests', () => {
  let app: INestApplication;
  let moduleRef: TestingModule;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await cleanupDatabase(app);
    await app.close();
  });

  beforeEach(async () => {
    // Clean database before each test
    await cleanupDatabase(app);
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

      const registroResponse = await request(app.getHttpServer())
        .post('/registrocliente')
        .send(clienteData)
        .expect(201);

      expect(registroResponse.body).toMatchObject({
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
      const primeraRecarga = await request(app.getHttpServer())
        .post('/billetera/recarga')
        .send({
          documento: '12345678',
          telefono: '3001234567',
          valor: 100000,
        })
        .expect(201);

      expect(primeraRecarga.body).toMatchObject({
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
      const saldoDespuesRecarga = await request(app.getHttpServer())
        .get('/billetera/saldo')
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
      const primeraCompra = await request(app.getHttpServer())
        .post('/billetera/compra')
        .send({
          documento: '12345678',
          telefono: '3001234567',
          valor: 25000,
          descripcion: 'Compra en supermercado',
        })
        .expect(201);

      expect(primeraCompra.body).toMatchObject({
        exito: true,
        mensaje: 'Se ha enviado un correo con el código de confirmación',
        codigo: 'COMPRA_INICIADA',
        datos: {
          valor: 25000,
          descripcion: 'Compra en supermercado',
        },
      });

      const sessionId1 = primeraCompra.body.datos.idSesion;

      // Step 5: Confirm first purchase
      const confirmacion1 = await request(app.getHttpServer())
        .post('/billetera/confirmar-compra')
        .send({
          idSesion: sessionId1,
          token: '123456', // Mock token
        })
        .expect(201);

      expect(confirmacion1.body).toMatchObject({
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
      const segundaRecarga = await request(app.getHttpServer())
        .post('/billetera/recarga')
        .send({
          documento: '12345678',
          telefono: '3001234567',
          valor: 50000,
        })
        .expect(201);

      expect(segundaRecarga.body.datos.nuevoSaldo).toBe(125000);

      // Step 7: Start second purchase
      const segundaCompra = await request(app.getHttpServer())
        .post('/billetera/compra')
        .send({
          documento: '12345678',
          telefono: '3001234567',
          valor: 40000,
          descripcion: 'Compra en farmacia',
        })
        .expect(201);

      const sessionId2 = segundaCompra.body.datos.idSesion;

      // Step 8: Confirm second purchase
      const confirmacion2 = await request(app.getHttpServer())
        .post('/billetera/confirmar-compra')
        .send({
          idSesion: sessionId2,
          token: '123456', // Mock token
        })
        .expect(201);

      expect(confirmacion2.body.datos.nuevoSaldo).toBe(85000);

      // Step 9: Final balance check
      const saldoFinal = await request(app.getHttpServer())
        .get('/billetera/saldo')
        .query({
          documento: '12345678',
          telefono: '3001234567',
        })
        .expect(200);

      expect(saldoFinal.body.datos.saldo).toBe(85000);
      expect(saldoFinal.body.datos.ultimaTransaccion.tipo).toBe('COMPRA');
      expect(saldoFinal.body.datos.ultimaTransaccion.valor).toBe(40000);
    });

    it('should handle multiple users with concurrent operations', async () => {
      // Create multiple users
      const usuarios = TestDataFactory.createMultipleClientes(3);
      const usuariosRegistrados = [];

      // Register all users
      for (const usuario of usuarios) {
        const response = await request(app.getHttpServer())
          .post('/registrocliente')
          .send(usuario)
          .expect(201);
        usuariosRegistrados.push({ ...usuario, ...response.body.datos });
      }

      // Perform concurrent recharges for all users
      const recargaPromises = usuariosRegistrados.map(usuario =>
        request(app.getHttpServer()).post('/billetera/recarga').send({
          documento: usuario.documento,
          telefono: usuario.telefono,
          valor: 50000,
        })
      );

      const recargaResponses = await Promise.all(recargaPromises);
      recargaResponses.forEach(response => {
        expect(response.status).toBe(201);
        expect(response.body.exito).toBe(true);
      });

      // Perform concurrent purchases for all users
      const compraPromises = usuariosRegistrados.map(usuario =>
        request(app.getHttpServer()).post('/billetera/compra').send({
          documento: usuario.documento,
          telefono: usuario.telefono,
          valor: 20000,
          descripcion: 'Compra concurrente',
        })
      );

      const compraResponses = await Promise.all(compraPromises);
      compraResponses.forEach(response => {
        expect(response.status).toBe(201);
        expect(response.body.exito).toBe(true);
      });

      // Verify all users have correct balances
      const saldoPromises = usuariosRegistrados.map(usuario =>
        request(app.getHttpServer()).get('/billetera/saldo').query({
          documento: usuario.documento,
          telefono: usuario.telefono,
        })
      );

      const saldoResponses = await Promise.all(saldoPromises);
      saldoResponses.forEach(response => {
        expect(response.status).toBe(200);
        expect(response.body.datos.saldo).toBe(50000); // 50000 - 0 (no purchase confirmed yet)
      });
    });

    it('should handle error scenarios gracefully', async () => {
      // Register a user
      const clienteData = TestDataFactory.createCliente();
      await request(app.getHttpServer())
        .post('/registrocliente')
        .send(clienteData)
        .expect(201);

      // Try to recharge with non-existent user
      await request(app.getHttpServer())
        .post('/billetera/recarga')
        .send({
          documento: 'NONEXISTENT',
          telefono: '3009999999',
          valor: 50000,
        })
        .expect(404);

      // Try to purchase with insufficient funds
      await request(app.getHttpServer())
        .post('/billetera/compra')
        .send({
          documento: clienteData.documento,
          telefono: clienteData.telefono,
          valor: 100000, // More than available balance (0)
          descripcion: 'Compra sin fondos',
        })
        .expect(400);

      // Try to confirm non-existent purchase
      await request(app.getHttpServer())
        .post('/billetera/confirmar-compra')
        .send({
          idSesion: 'non-existent-session',
          token: '123456',
        })
        .expect(404);

      // Try to check balance of non-existent user
      await request(app.getHttpServer())
        .get('/billetera/saldo')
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
      await request(app.getHttpServer())
        .post('/registrocliente')
        .send(edgeCaseCliente)
        .expect(201);

      // Test minimum valid recharge
      const minRecarga = await request(app.getHttpServer())
        .post('/billetera/recarga')
        .send({
          documento: edgeCaseCliente.documento,
          telefono: edgeCaseCliente.telefono,
          valor: 1000, // Minimum valid amount
        })
        .expect(201);

      expect(minRecarga.body.datos.nuevoSaldo).toBe(1000);

      // Test maximum valid recharge
      const maxRecarga = await request(app.getHttpServer())
        .post('/billetera/recarga')
        .send({
          documento: edgeCaseCliente.documento,
          telefono: edgeCaseCliente.telefono,
          valor: 10000000, // Maximum valid amount
        })
        .expect(201);

      expect(maxRecarga.body.datos.nuevoSaldo).toBe(10001000);

      // Test minimum valid purchase
      const minCompra = await request(app.getHttpServer())
        .post('/billetera/compra')
        .send({
          documento: edgeCaseCliente.documento,
          telefono: edgeCaseCliente.telefono,
          valor: 1000,
          descripcion: 'A', // Minimum length description
        })
        .expect(201);

      const sessionId = minCompra.body.datos.idSesion;

      // Confirm minimum purchase
      await request(app.getHttpServer())
        .post('/billetera/confirmar-compra')
        .send({
          idSesion: sessionId,
          token: '123456',
        })
        .expect(201);

      // Verify final balance
      const saldoFinal = await request(app.getHttpServer())
        .get('/billetera/saldo')
        .query({
          documento: edgeCaseCliente.documento,
          telefono: edgeCaseCliente.telefono,
        })
        .expect(200);

      expect(saldoFinal.body.datos.saldo).toBe(10000000);
    });

    it('should handle rate limiting correctly', async () => {
      const clienteData = TestDataFactory.createCliente();
      await request(app.getHttpServer())
        .post('/registrocliente')
        .send(clienteData)
        .expect(201);

      // Make rapid requests to test rate limiting
      const rapidRequests = Array(15)
        .fill(null)
        .map(() =>
          request(app.getHttpServer()).post('/billetera/recarga').send({
            documento: clienteData.documento,
            telefono: clienteData.telefono,
            valor: 1000,
          })
        );

      const responses = await Promise.allSettled(rapidRequests);

      // Some requests should be rate limited
      const rateLimitedCount = responses.filter(
        result => result.status === 'fulfilled' && result.value.status === 429
      ).length;

      expect(rateLimitedCount).toBeGreaterThan(0);
    });

    it('should maintain data consistency across operations', async () => {
      const clienteData = TestDataFactory.createCliente();
      await request(app.getHttpServer())
        .post('/registrocliente')
        .send(clienteData)
        .expect(201);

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
          const response = await request(app.getHttpServer())
            .post('/billetera/recarga')
            .send({
              documento: clienteData.documento,
              telefono: clienteData.telefono,
              valor: operation.valor,
            })
            .expect(201);

          expectedBalance += operation.valor;
          expect(response.body.datos.nuevoSaldo).toBe(expectedBalance);
        } else if (operation.type === 'compra') {
          const response = await request(app.getHttpServer())
            .post('/billetera/compra')
            .send({
              documento: clienteData.documento,
              telefono: clienteData.telefono,
              valor: operation.valor,
              descripcion: operation.descripcion,
            })
            .expect(201);

          sessionIds.push(response.body.datos.idSesion);
        }
      }

      // Confirm all purchases
      for (const sessionId of sessionIds) {
        await request(app.getHttpServer())
          .post('/billetera/confirmar-compra')
          .send({
            idSesion: sessionId,
            token: '123456',
          })
          .expect(201);

        expectedBalance -= 15000; // First purchase
        if (sessionIds.indexOf(sessionId) === 1) {
          expectedBalance -= 10000; // Second purchase
        }
      }

      // Verify final balance
      const saldoFinal = await request(app.getHttpServer())
        .get('/billetera/saldo')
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
        const response = await request(app.getHttpServer())
          .post('/registrocliente')
          .send(usuario)
          .expect(201);
        usuariosRegistrados.push({ ...usuario, ...response.body.datos });
      }

      // Perform 50 recharges across all users
      const recargaPromises = Array(50)
        .fill(null)
        .map((_, index) => {
          const usuario =
            usuariosRegistrados[index % usuariosRegistrados.length];
          return request(app.getHttpServer()).post('/billetera/recarga').send({
            documento: usuario.documento,
            telefono: usuario.telefono,
            valor: 1000,
          });
        });

      const recargaResponses = await Promise.all(recargaPromises);
      recargaResponses.forEach(response => {
        expect(response.status).toBe(201);
      });

      const endTime = Date.now();
      const duration = endTime - startTime;

      // Should complete within reasonable time (adjust threshold as needed)
      expect(duration).toBeLessThan(30000); // 30 seconds
    });

    it('should handle concurrent balance queries', async () => {
      const clienteData = TestDataFactory.createCliente();
      await request(app.getHttpServer())
        .post('/registrocliente')
        .send(clienteData)
        .expect(201);

      // Add some balance
      await request(app.getHttpServer())
        .post('/billetera/recarga')
        .send({
          documento: clienteData.documento,
          telefono: clienteData.telefono,
          valor: 50000,
        })
        .expect(201);

      // Perform 20 concurrent balance queries
      const saldoPromises = Array(20)
        .fill(null)
        .map(() =>
          request(app.getHttpServer()).get('/billetera/saldo').query({
            documento: clienteData.documento,
            telefono: clienteData.telefono,
          })
        );

      const saldoResponses = await Promise.all(saldoPromises);
      saldoResponses.forEach(response => {
        expect(response.status).toBe(200);
        expect(response.body.datos.saldo).toBe(50000);
      });
    });
  });
});
