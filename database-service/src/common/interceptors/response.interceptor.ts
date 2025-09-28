import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface ApiResponse<T> {
  exito: boolean;
  mensaje: string;
  codigo: string;
  datos: T | null;
  fechaHora: string;
  errores: any[] | null;
}

@Injectable()
export class ResponseInterceptor<T>
  implements NestInterceptor<T, ApiResponse<T>>
{
  intercept(
    context: ExecutionContext,
    next: CallHandler
  ): Observable<ApiResponse<T>> {
    return next.handle().pipe(
      map(data => {
        if (data && typeof data === 'object' && 'exito' in data) {
          return data as ApiResponse<T>;
        }

        if (
          data &&
          typeof data === 'object' &&
          'mensaje' in data &&
          'codigo' in data &&
          !('exito' in data)
        ) {
          return {
            exito: true,
            mensaje: data.mensaje,
            codigo: data.codigo,
            datos: data.datos || null,
            fechaHora: new Date().toISOString(),
            errores: null,
          } as ApiResponse<T>;
        }

        return {
          exito: true,
          mensaje: data?.mensaje || 'Operación completada exitosamente',
          codigo: data?.codigo || 'EXITO',
          datos: data?.datos || data || null,
          fechaHora: new Date().toISOString(),
          errores: null,
        };
      })
    );
  }
}
