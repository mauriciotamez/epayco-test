import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type SessionDocument = Session & Document;

export enum EstadoSesion {
  ACTIVA = 'ACTIVA',
  CONFIRMADA = 'CONFIRMADA',
  EXPIRADA = 'EXPIRADA',
}

@Schema({
  collection: 'sessions',
  timestamps: { createdAt: 'fechaCreacion', updatedAt: 'fechaActualizacion' },
  versionKey: '__v',
})
export class Session {
  @Prop({
    type: String,
    required: true,
    unique: true,
    trim: true,
    index: true,
  })
  idSesion: string;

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
  })
  documento: string;

  @Prop({
    type: Number,
    required: true,
    min: 1000,
    max: 10000000,
  })
  valor: number;

  @Prop({
    type: String,
    required: true,
    trim: true,
    maxlength: 500,
  })
  descripcion: string;

  @Prop({
    type: String,
    required: true,
    trim: true,
    match: /^[0-9]{6}$/,
    index: true,
  })
  tokenConfirmacion: string;

  @Prop({
    type: String,
    required: true,
    enum: Object.values(EstadoSesion),
    default: EstadoSesion.ACTIVA,
  })
  estado: EstadoSesion;

  @Prop({ type: Date, default: Date.now })
  fechaCreacion: Date;

  @Prop({
    type: Date,
    required: true,
    index: { expireAfterSeconds: 0 },
  })
  fechaExpiracion: Date;

  @Prop({
    type: Number,
    required: true,
    default: 0,
    min: 0,
    max: 3,
  })
  intentosConfirmacion: number;

  @Prop({ type: Date, default: Date.now })
  fechaActualizacion: Date;
}

export const SessionSchema = SchemaFactory.createForClass(Session);

SessionSchema.index({ idSesion: 1 }, { unique: true, name: 'idx_session_id' });

SessionSchema.index({ clienteId: 1 }, { name: 'idx_client_sessions' });

SessionSchema.index({ tokenConfirmacion: 1 }, { name: 'idx_token_validation' });

SessionSchema.index(
  { fechaExpiracion: 1 },
  { expireAfterSeconds: 0, name: 'idx_session_expiration' }
);

SessionSchema.index(
  { documento: 1, estado: 1, fechaCreacion: -1 },
  { name: 'idx_document_active_sessions' }
);

SessionSchema.pre('save', function (next) {
  if (this.isNew) {
    this.fechaExpiracion = new Date(Date.now() + 5 * 60 * 1000);
  }

  if (this.isModified() && !this.isNew) {
    this.fechaActualizacion = new Date();
  }

  next();
});

SessionSchema.pre(['updateOne', 'findOneAndUpdate'], function (next) {
  this.set({ fechaActualizacion: new Date() });
  next();
});

export const SessionHelpers = {
  isExpired(session: SessionDocument): boolean {
    return new Date() > session.fechaExpiracion;
  },

  canAttemptConfirmation(session: SessionDocument): boolean {
    return (
      session.intentosConfirmacion < 3 &&
      new Date() <= session.fechaExpiracion &&
      session.estado === EstadoSesion.ACTIVA
    );
  },
};
