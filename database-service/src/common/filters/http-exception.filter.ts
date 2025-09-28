import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';
import { ApiResponse } from '../interceptors/response.interceptor';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let mensaje = 'Error interno del servidor';
    let codigo = 'ERROR_INTERNO';
    let errores: any[] = null;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'string') {
        mensaje = exceptionResponse;
      } else if (typeof exceptionResponse === 'object') {
        const errorObj = exceptionResponse as any;
        mensaje = errorObj.message || errorObj.error || 'Error en la solicitud';

        if (errorObj.message && Array.isArray(errorObj.message)) {
          errores = errorObj.message;
          mensaje = 'Error de validación en los datos enviados';
          codigo = 'ERROR_VALIDACION';
        }
      }

      switch (status) {
        case HttpStatus.BAD_REQUEST:
          codigo = codigo === 'ERROR_INTERNO' ? 'ERROR_VALIDACION' : codigo;
          break;
        case HttpStatus.NOT_FOUND:
          codigo = 'RECURSO_NO_ENCONTRADO';
          break;
        case HttpStatus.CONFLICT:
          codigo = 'CONFLICTO_DATOS';
          break;
        case HttpStatus.TOO_MANY_REQUESTS:
          codigo = 'LIMITE_SOLICITUDES_EXCEDIDO';
          mensaje = 'Demasiadas solicitudes. Intente nuevamente más tarde.';
          break;
        case HttpStatus.UNAUTHORIZED:
          codigo = 'NO_AUTORIZADO';
          break;
        case HttpStatus.FORBIDDEN:
          codigo = 'ACCESO_DENEGADO';
          break;
      }
    }

    if (exception instanceof Error) {
      const errorMessage = exception.message;

      if (errorMessage.includes('CLIENTE_NO_ENCONTRADO')) {
        codigo = 'CLIENTE_NO_ENCONTRADO';
        mensaje = 'Cliente no encontrado en el sistema';
        status = HttpStatus.NOT_FOUND;
      } else if (errorMessage.includes('FONDOS_INSUFICIENTES')) {
        codigo = 'FONDOS_INSUFICIENTES';
        mensaje = 'Saldo insuficiente para realizar la operación';
        status = HttpStatus.BAD_REQUEST;
      } else if (errorMessage.includes('TOKEN_INVALIDO')) {
        codigo = 'TOKEN_INVALIDO';
        mensaje = 'Token de confirmación inválido';
        status = HttpStatus.BAD_REQUEST;
      } else if (errorMessage.includes('TOKEN_EXPIRADO')) {
        codigo = 'TOKEN_EXPIRADO';
        mensaje = 'Token de confirmación expirado';
        status = HttpStatus.BAD_REQUEST;
      } else if (errorMessage.includes('SESION_NO_ENCONTRADA')) {
        codigo = 'SESION_NO_ENCONTRADA';
        mensaje = 'Sesión de compra no encontrada o expirada';
        status = HttpStatus.NOT_FOUND;
      } else if (errorMessage.includes('CLIENTE_YA_EXISTE')) {
        codigo = 'CLIENTE_YA_EXISTE';
        mensaje = 'Cliente ya existe en el sistema';
        status = HttpStatus.CONFLICT;
      }
    }

    const errorResponse: ApiResponse<null> = {
      exito: false,
      mensaje,
      codigo,
      datos: null,
      fechaHora: new Date().toISOString(),
      errores,
    };

    console.error(
      `[${new Date().toISOString()}] ${request.method} ${request.url}`,
      {
        status,
        codigo,
        mensaje,
        errores,
        stack: exception instanceof Error ? exception.stack : undefined,
      }
    );

    response.status(status).json(errorResponse);
  }
}
