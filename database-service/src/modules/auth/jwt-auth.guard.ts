import {
  Injectable,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Reflector } from '@nestjs/core';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private reflector: Reflector) {
    super();
  }

  canActivate(context: ExecutionContext) {
    const isPublic = this.reflector.getAllAndOverride<boolean>('isPublic', [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    return super.canActivate(context);
  }

  handleRequest(err: any, user: any, _info: any) {
    if (err || !user) {
      throw new UnauthorizedException({
        exito: false,
        mensaje: 'Token de autenticación requerido',
        codigo: 'TOKEN_REQUERIDO',
        datos: null,
        fechaHora: new Date().toISOString(),
        errores: ['Debe proporcionar un token de autenticación válido'],
      });
    }
    return user;
  }
}
