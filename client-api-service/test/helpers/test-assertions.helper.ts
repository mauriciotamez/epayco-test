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
      const fieldError = response.body.errores.find((error: string) => {
        const normalizedError = error
          .toLowerCase()
          .replace('é', 'e')
          .replace('ó', 'o')
          .replace('á', 'a')
          .replace('í', 'i')
          .replace('ú', 'u');
        const normalizedField = field
          .toLowerCase()
          .replace('é', 'e')
          .replace('ó', 'o')
          .replace('á', 'a')
          .replace('í', 'i')
          .replace('ú', 'u');
        return normalizedError.includes(normalizedField);
      });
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

  static assertRecargaData(response: Response, expectedData: any): void {
    expect(response.body.datos).toMatchObject({
      valorRecargado: expectedData.datos.valorRecargado,
      saldoAnterior: expectedData.datos.saldoAnterior,
      nuevoSaldo: expectedData.datos.nuevoSaldo,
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
      valor: expectedData.datos.valor,
      saldoAnterior: expectedData.datos.saldoAnterior,
      nuevoSaldo: expectedData.datos.nuevoSaldo,
      descripcion: expectedData.datos.descripcion,
    });
    expect(response.body.datos).toHaveProperty('transaccionId');
  }

  static assertSaldoData(response: Response, expectedData: any): void {
    expect(response.body.datos).toMatchObject({
      documento: expectedData.datos.documento,
      nombres: expectedData.datos.nombres,
      saldo: expectedData.datos.saldo,
    });

    if (expectedData.datos.ultimaTransaccion) {
      expect(response.body.datos.ultimaTransaccion).toMatchObject({
        fecha: expect.any(String),
        tipo: expectedData.datos.ultimaTransaccion.tipo,
        valor: expectedData.datos.ultimaTransaccion.valor,
      });
    } else {
      expect(response.body.datos.ultimaTransaccion).toBeNull();
    }
  }

  static assertApiResponse(
    response: Response,
    expectedStatus: number,
    expectedData?: any
  ): void {
    expect(response.status).toBe(expectedStatus);

    if (expectedData) {
      expect(response.body).toMatchObject(expectedData);
    }
  }

  static assertHttpErrorResponse(
    response: Response,
    expectedStatus: number,
    expectedCode: string
  ): void {
    expect(response.status).toBe(expectedStatus);
    expect(response.body).toHaveProperty('exito', false);
    expect(response.body).toHaveProperty('codigo', expectedCode);
  }

  static assertServiceUnavailableResponse(response: Response): void {
    expect(response.status).toBe(503);
    expect(response.body).toHaveProperty('exito', false);
    expect(response.body).toHaveProperty('codigo', 'SERVICIO_NO_DISPONIBLE');
  }

  static assertRateLimitResponse(response: Response): void {
    expect(response.status).toBe(429);
    expect(response.body).toHaveProperty('exito', false);
    expect(response.body).toHaveProperty(
      'codigo',
      'LIMITE_SOLICITUDES_EXCEDIDO'
    );
  }

  static assertResponseTime(response: Response, maxTime: number): void {
    expect(response.headers['x-response-time'] || 0).toBeLessThan(maxTime);
  }

  static assertDocumentFormat(documento: string): void {
    expect(documento).toMatch(/^[0-9A-Z]{6,15}$/);
  }

  static assertPhoneFormat(telefono: string): void {
    expect(telefono).toMatch(/^[0-9+()-\s]{7,20}$/);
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

  static assertTokenFormat(token: string): void {
    expect(token).toMatch(/^[0-9]{6}$/); // 6-digit token format
  }

  static assertServiceCall(
    mockService: any,
    method: string,
    expectedCalls: number = 1
  ): void {
    expect(mockService[method]).toHaveBeenCalledTimes(expectedCalls);
  }

  static assertServiceCallWithData(
    mockService: any,
    method: string,
    expectedData: any
  ): void {
    expect(mockService[method]).toHaveBeenCalledWith(expectedData);
  }

  static assertServiceCallWithPartialData(
    mockService: any,
    method: string,
    expectedPartialData: any
  ): void {
    expect(mockService[method]).toHaveBeenCalledWith(
      expect.objectContaining(expectedPartialData)
    );
  }

  static assertHttpRequest(
    mockHttpService: any,
    method: string,
    expectedUrl: string,
    expectedData?: any
  ): void {
    if (expectedData) {
      expect(mockHttpService[method]).toHaveBeenCalledWith(
        expectedUrl,
        expect.objectContaining(expectedData),
        expect.any(Object)
      );
    } else {
      expect(mockHttpService[method]).toHaveBeenCalledWith(
        expectedUrl,
        expect.any(Object)
      );
    }
  }

  static assertRetryAttempts(
    mockService: any,
    method: string,
    expectedAttempts: number
  ): void {
    expect(mockService[method]).toHaveBeenCalledTimes(expectedAttempts);
  }

  static assertErrorLogging(error: any, expectedMessage: string): void {
    expect(error.message).toContain(expectedMessage);
  }

  static assertTimeoutError(error: any): void {
    expect(error.message).toContain('timeout');
  }

  static assertNetworkError(error: any): void {
    expect(error.code).toBe('ECONNREFUSED');
  }

  static assertServiceUnavailableError(error: any): void {
    expect(error.message).toContain('Database service unavailable');
  }
}
