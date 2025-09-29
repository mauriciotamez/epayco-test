import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  BadRequestException,
} from '@nestjs/common';
import { Response } from 'express';

export interface ApiErrorResponse {
  exito: boolean;
  mensaje: string;
  codigo: string;
  datos: null;
  fechaHora: string;
  errores: string[];
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    let status: number;
    let message: string;
    let code: string;
    let errors: string[] = [];

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (exception instanceof BadRequestException) {
        if (
          typeof exceptionResponse === 'object' &&
          exceptionResponse !== null
        ) {
          const responseObj = exceptionResponse as any;
          if (Array.isArray(responseObj.message)) {
            errors = responseObj.message;
            message = 'Datos de entrada inválidos';
            code = 'ERROR_VALIDACION';
          } else {
            message = responseObj.message || 'Error de validación';
            code = 'ERROR_VALIDACION';
            errors = [message];
          }
        } else {
          message = exceptionResponse as string;
          code = 'ERROR_VALIDACION';
          errors = [message];
        }
      } else {
        if (
          typeof exceptionResponse === 'object' &&
          exceptionResponse !== null
        ) {
          const responseObj = exceptionResponse as any;
          message =
            responseObj.mensaje || responseObj.message || 'Error del servidor';
          code = responseObj.codigo || this.getErrorCodeFromStatus(status);
          errors = responseObj.errores || [message];
        } else {
          message = exceptionResponse as string;
          code = this.getErrorCodeFromStatus(status);
          errors = [message];
        }
      }
    } else {
      if (exception instanceof Error) {
        if (
          exception.message.includes('timeout') ||
          exception.message.includes('Network Error') ||
          (exception as any).code === 'ECONNREFUSED' ||
          (exception as any).code === 'ETIMEDOUT'
        ) {
          status = HttpStatus.SERVICE_UNAVAILABLE;
          message = 'Servicio de base de datos no disponible';
          code = 'SERVICIO_NO_DISPONIBLE';
          errors = [
            'El servicio de base de datos no está disponible en este momento',
          ];
        } else {
          status = HttpStatus.SERVICE_UNAVAILABLE;
          message = 'Servicio de base de datos no disponible';
          code = 'SERVICIO_NO_DISPONIBLE';
          errors = [
            'El servicio de base de datos no está disponible en este momento',
          ];
        }
      } else {
        status = HttpStatus.INTERNAL_SERVER_ERROR;
        message = 'Error interno del servidor';
        code = 'ERROR_SERVIDOR';
        errors = [message];
      }
    }

    const errorResponse: ApiErrorResponse = {
      exito: false,
      mensaje: message,
      codigo: code,
      datos: null,
      fechaHora: new Date().toISOString(),
      errores: errors,
    };

    response.status(status).json(errorResponse);
  }

  private getErrorCodeFromStatus(status: number): string {
    switch (status) {
      case HttpStatus.BAD_REQUEST:
        return 'ERROR_VALIDACION';
      case HttpStatus.UNAUTHORIZED:
        return 'NO_AUTORIZADO';
      case HttpStatus.FORBIDDEN:
        return 'ACCESO_DENEGADO';
      case HttpStatus.NOT_FOUND:
        return 'RECURSO_NO_ENCONTRADO';
      case HttpStatus.CONFLICT:
        return 'CONFLICTO';
      case HttpStatus.UNPROCESSABLE_ENTITY:
        return 'ENTIDAD_NO_PROCESABLE';
      case HttpStatus.TOO_MANY_REQUESTS:
        return 'LIMITE_SOLICITUDES_EXCEDIDO';
      case HttpStatus.SERVICE_UNAVAILABLE:
        return 'SERVICIO_NO_DISPONIBLE';
      default:
        return 'ERROR_SERVIDOR';
    }
  }
}
