import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type TransactionDocument = Transaction & Document;

export enum TipoTransaccion {
  RECARGA = 'RECARGA',
  COMPRA = 'COMPRA',
}

export enum EstadoTransaccion {
  PENDIENTE = 'PENDIENTE',
  COMPLETADA = 'COMPLETADA',
  FALLIDA = 'FALLIDA',
}

@Schema({
  collection: 'transactions',
  timestamps: { createdAt: 'fechaCreacion', updatedAt: 'fechaActualizacion' },
  versionKey: '__v',
})
export class Transaction {
  @Prop({
    type: Types.ObjectId,
    ref: 'Cliente',
    required: true,
    index: true,
  })
  clienteId: Types.ObjectId;

  @Prop({
    type: String,
    required: true,
    trim: true,
    match: /^[0-9A-Z]{6,15}$/,
    index: true,
  })
  documento: string;

  @Prop({
    type: String,
    required: true,
    enum: Object.values(TipoTransaccion),
  })
  tipo: TipoTransaccion;

  @Prop({
    type: Number,
    required: true,
    min: 1000,
    max: 10000000,
  })
  valor: number;

  @Prop({
    type: String,
    required: false,
    trim: true,
    maxlength: 500,
  })
  descripcion?: string;

  @Prop({
    type: String,
    required: true,
    enum: Object.values(EstadoTransaccion),
    default: EstadoTransaccion.PENDIENTE,
  })
  estado: EstadoTransaccion;

  @Prop({
    type: String,
    required: false,
    trim: true,
    index: true,
  })
  idSesion?: string;

  @Prop({
    type: String,
    required: false,
    trim: true,
    match: /^[0-9]{6}$/,
    index: true,
  })
  tokenConfirmacion?: string;

  @Prop({
    type: Date,
    required: false,
    index: { expireAfterSeconds: 0 },
  })
  tokenExpira?: Date;

  @Prop({
    type: Number,
    required: true,
    min: 0,
  })
  saldoAnterior: number;

  @Prop({
    type: Number,
    required: true,
    min: 0,
  })
  saldoNuevo: number;

  @Prop({
    type: String,
    required: false,
    trim: true,
  })
  hash?: string;

  @Prop({ type: Date, default: Date.now })
  fechaCreacion: Date;

  @Prop({ type: Date, default: Date.now })
  fechaActualizacion: Date;
}

export const TransactionSchema = SchemaFactory.createForClass(Transaction);

TransactionSchema.index(
  { clienteId: 1, fechaCreacion: -1 },
  { name: 'idx_client_timeline' }
);

TransactionSchema.index(
  { documento: 1, tipo: 1, fechaCreacion: -1 },
  { name: 'idx_document_type_date' }
);

TransactionSchema.index(
  { estado: 1, tipo: 1, fechaCreacion: -1 },
  { name: 'idx_reports' }
);

TransactionSchema.index({ idSesion: 1 }, { name: 'idx_session_lookup' });

TransactionSchema.index({ tokenConfirmacion: 1 }, { name: 'idx_token_lookup' });

TransactionSchema.index(
  { tokenExpira: 1 },
  { expireAfterSeconds: 0, name: 'idx_token_expiration' }
);

TransactionSchema.pre('save', function (next) {
  if (this.isModified() && !this.isNew) {
    this.fechaActualizacion = new Date();
  }
  next();
});

TransactionSchema.pre(['updateOne', 'findOneAndUpdate'], function (next) {
  this.set({ fechaActualizacion: new Date() });
  next();
});
