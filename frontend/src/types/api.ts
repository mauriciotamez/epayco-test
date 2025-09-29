export interface ApiResponse<T = any> {
  exito: boolean;
  mensaje: string;
  codigo: string;
  datos: T | null;
  fechaHora: string;
  errores: string[] | null;
}

export interface RegistroClienteRequest {
  documento: string;
  nombres: string;
  email: string;
  telefono: string;
}

export interface RegistroClienteResponse {
  documento: string;
  nombres: string;
  email: string;
  saldoInicial: number;
}

export interface RecargaBilleteraRequest {
  documento: string;
  telefono: string;
  valor: number;
}

export interface RecargaBilleteraResponse {
  transaccionId: string;
  valorRecargado: number;
  saldoAnterior: number;
  nuevoSaldo: number;
}

export interface IniciarCompraRequest {
  documento: string;
  telefono: string;
  valor: number;
  descripcion: string;
}

export interface IniciarCompraResponse {
  idSesion: string;
  valor: number;
  descripcion: string;
  expiraEn: string;
}

export interface ConfirmarCompraRequest {
  idSesion: string;
  token: string;
}

export interface ConfirmarCompraResponse {
  transaccionId: string;
  valor: number;
  saldoAnterior: number;
  nuevoSaldo: number;
  descripcion: string;
}

export interface ConsultarSaldoRequest {
  documento: string;
  telefono: string;
}

export interface UltimaTransaccion {
  fecha: string;
  tipo: 'RECARGA' | 'COMPRA';
  valor: number;
}

export interface ConsultarSaldoResponse {
  documento: string;
  nombres: string;
  saldo: number;
  ultimaTransaccion: UltimaTransaccion | null;
}

export interface ApiError {
  message: string;
  code: string;
  status?: number;
}
