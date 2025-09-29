import { Response } from 'supertest';

export class TestAssertionsHelper {
  static assertSuccessfulResponse(
    response: Response,
    expectedCode: string,
    expectedMessage?: string
  ): void {
    expect(response.status).toBeGreaterThanOrEqual(200);
    expect(response.status).toBeLessThan(300);
    expect(response.body).toHaveProperty('exito', true);
    expect(response.body).toHaveProperty('codigo', expectedCode);
    expect(response.body).toHaveProperty('mensaje');
    expect(response.body).toHaveProperty('datos');
    expect(response.body).toHaveProperty('fechaHora');
    expect(response.body).toHaveProperty('errores', null);

    if (expectedMessage) {
      expect(response.body.mensaje).toBe(expectedMessage);
    }
  }

  static assertErrorResponse(
    response: Response,
    expectedCode: string,
    expectedStatus: number
  ): void {
    expect(response.status).toBe(expectedStatus);
    expect(response.body).toHaveProperty('exito', false);
    expect(response.body).toHaveProperty('codigo', expectedCode);
    expect(response.body).toHaveProperty('mensaje');
    expect(response.body).toHaveProperty('datos', null);
    expect(response.body).toHaveProperty('fechaHora');
  }

  static assertValidationError(
    response: Response,
    expectedFields: string[]
  ): void {
    expect(response.status).toBe(400);
    expect(response.body).toHaveProperty('exito', false);
    expect(response.body).toHaveProperty('codigo', 'ERROR_VALIDACION');
    expect(response.body).toHaveProperty('errores');
    expect(Array.isArray(response.body.errores)).toBe(true);

    expectedFields.forEach(field => {
      const fieldError = response.body.errores.find((error: string) =>
        error.toLowerCase().includes(field.toLowerCase())
      );
      expect(fieldError).toBeDefined();
    });
  }

  static assertClientData(response: Response, expectedData: any): void {
    expect(response.body.datos).toMatchObject({
      documento: expectedData.documento,
      nombres: expectedData.nombres,
      email: expectedData.email,
      saldoInicial: expectedData.saldoInicial || 0,
    });
  }

  static assertTokenFormat(token: string): void {
    expect(token).toBeDefined();
    expect(typeof token).toBe('string');
    expect(token).toHaveLength(6);
    expect(token).toMatch(/^[0-9]{6}$/);

    // Additional security checks
    const tokenNumber = parseInt(token, 10);
    expect(tokenNumber).toBeGreaterThanOrEqual(100000);
    expect(tokenNumber).toBeLessThanOrEqual(999999);
  }

  static assertEmailContent(emailData: any): void {
    expect(emailData).toBeDefined();
    expect(emailData.nombres).toBeDefined();
    expect(emailData.token).toBeDefined();
    expect(emailData.valor).toBeDefined();
    expect(emailData.descripcion).toBeDefined();
    expect(emailData.idSesion).toBeDefined();
    expect(emailData.email).toBeDefined();

    // Validate email format
    expect(emailData.email).toMatch(/^[^\s@]+@[^\s@]+\.[^\s@]+$/);

    // Validate token format
    this.assertTokenFormat(emailData.token);

    // Validate value is positive
    expect(emailData.valor).toBeGreaterThan(0);

    // Validate names are not empty
    expect(emailData.nombres.trim()).toBeTruthy();
  }

  static assertWelcomeEmailContent(emailData: any): void {
    expect(emailData).toBeDefined();
    expect(emailData.email).toBeDefined();
    expect(emailData.nombres).toBeDefined();

    // Validate email format
    expect(emailData.email).toMatch(/^[^\s@]+@[^\s@]+\.[^\s@]+$/);

    // Validate names are not empty
    expect(emailData.nombres.trim()).toBeTruthy();
  }

  static assertEmailServiceMetrics(
    totalEmails: number,
    successCount: number,
    failureCount: number
  ): void {
    expect(totalEmails).toBeGreaterThanOrEqual(0);
    expect(successCount).toBeGreaterThanOrEqual(0);
    expect(failureCount).toBeGreaterThanOrEqual(0);
    expect(successCount + failureCount).toBe(totalEmails);
  }

  static assertRecargaData(response: Response, expectedData: any): void {
    expect(response.body.datos).toMatchObject({
      valorRecargado: expectedData.valorRecargado,
      saldoAnterior: expectedData.saldoAnterior,
      nuevoSaldo: expectedData.nuevoSaldo,
    });
    expect(response.body.datos).toHaveProperty('transaccionId');
  }

  static assertCompraData(response: Response, expectedData: any): void {
    expect(response.body.datos).toMatchObject({
      valor: expectedData.valor,
      descripcion: expectedData.descripcion,
    });
    expect(response.body.datos).toHaveProperty('idSesion');
    expect(response.body.datos).toHaveProperty('expiraEn');
  }

  static assertConfirmacionData(response: Response, expectedData: any): void {
    expect(response.body.datos).toMatchObject({
      valor: expectedData.valor,
      saldoAnterior: expectedData.saldoAnterior,
      nuevoSaldo: expectedData.nuevoSaldo,
      descripcion: expectedData.descripcion,
    });
    expect(response.body.datos).toHaveProperty('transaccionId');
  }

  static assertSaldoData(response: Response, expectedData: any): void {
    expect(response.body.datos).toMatchObject({
      documento: expectedData.documento,
      nombres: expectedData.nombres,
      saldo: expectedData.saldo,
    });

    if (expectedData.ultimaTransaccion) {
      expect(response.body.datos.ultimaTransaccion).toMatchObject({
        fecha: expect.any(String),
        tipo: expectedData.ultimaTransaccion.tipo,
        valor: expectedData.ultimaTransaccion.valor,
      });
    } else {
      expect(response.body.datos.ultimaTransaccion).toBeNull();
    }
  }

  static assertTransactionData(transaction: any, expectedData: any): void {
    expect(transaction).toMatchObject({
      clienteId: expect.any(String),
      documento: expectedData.documento,
      tipo: expectedData.tipo,
      valor: expectedData.valor,
      estado: expectedData.estado || 'COMPLETADA',
      saldoAnterior: expectedData.saldoAnterior,
      saldoNuevo: expectedData.saldoNuevo,
    });
    expect(transaction).toHaveProperty('hash');
    expect(transaction).toHaveProperty('fechaCreacion');
    expect(transaction).toHaveProperty('fechaActualizacion');
  }

  static assertSessionData(session: any, expectedData: any): void {
    expect(session).toMatchObject({
      idSesion: expectedData.idSesion,
      clienteId: expect.any(String),
      documento: expectedData.documento,
      valor: expectedData.valor,
      descripcion: expectedData.descripcion,
      tokenConfirmacion: expectedData.tokenConfirmacion,
      estado: expectedData.estado || 'ACTIVA',
    });
    expect(session).toHaveProperty('fechaCreacion');
    expect(session).toHaveProperty('fechaExpiracion');
  }

  static assertRateLimitResponse(response: Response): void {
    expect(response.status).toBe(429);
    expect(response.body).toHaveProperty('exito', false);
    expect(response.body).toHaveProperty(
      'codigo',
      'LIMITE_SOLICITUDES_EXCEDIDO'
    );
  }

  static assertDatabaseConsistency(
    transactions: any[],
    expectedBalance: number
  ): void {
    // Calculate balance from transactions
    const calculatedBalance = transactions
      .filter(t => t.estado === 'COMPLETADA')
      .reduce((balance, transaction) => {
        if (transaction.tipo === 'RECARGA') {
          return balance + transaction.valor;
        } else if (transaction.tipo === 'COMPRA') {
          return balance - transaction.valor;
        }
        return balance;
      }, 0);

    expect(calculatedBalance).toBe(expectedBalance);
  }

  static assertResponseTime(response: Response, maxTime: number): void {
    expect(response.headers['x-response-time'] || 0).toBeLessThan(maxTime);
  }

  static assertPaginationData(
    response: Response,
    expectedPage: number,
    expectedLimit: number
  ): void {
    expect(response.body).toHaveProperty('paginacion');
    expect(response.body.paginacion).toMatchObject({
      pagina: expectedPage,
      limite: expectedLimit,
      total: expect.any(Number),
      totalPaginas: expect.any(Number),
    });
  }

  static assertErrorLogging(error: any, expectedMessage: string): void {
    expect(error.message).toContain(expectedMessage);
  }

  static assertEmailData(emailData: any, expectedData: any): void {
    expect(emailData).toMatchObject({
      nombres: expectedData.nombres,
      token: expectedData.token,
      valor: expectedData.valor,
      descripcion: expectedData.descripcion,
      idSesion: expectedData.idSesion,
      email: expectedData.email,
    });
  }

  static assertHashFormat(hash: string): void {
    expect(hash).toMatch(/^[a-f0-9]{64}$/); // SHA-256 hash format
  }

  static assertDocumentFormat(documento: string): void {
    expect(documento).toMatch(/^[0-9A-Z]{6,15}$/);
  }

  static assertPhoneFormat(telefono: string): void {
    expect(telefono).toMatch(/^[0-9+()-\s]{7,15}$/);
  }

  static assertEmailFormat(email: string): void {
    expect(email).toMatch(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/);
  }

  static assertAmountRange(
    valor: number,
    min: number = 1000,
    max: number = 10000000
  ): void {
    expect(valor).toBeGreaterThanOrEqual(min);
    expect(valor).toBeLessThanOrEqual(max);
  }

  static assertDateFormat(dateString: string): void {
    const date = new Date(dateString);
    expect(date).toBeInstanceOf(Date);
    expect(date.getTime()).not.toBeNaN();
  }

  static assertUUIDFormat(uuid: string): void {
    expect(uuid).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
    );
  }
}
