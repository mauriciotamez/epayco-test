import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type ClienteDocument = Cliente & Document;

@Schema({
  collection: 'clients',
  timestamps: { createdAt: 'fechaCreacion', updatedAt: 'fechaActualizacion' },
  versionKey: '__v',
})
export class Cliente {
  @Prop({
    type: String,
    required: true,
    unique: true,
    trim: true,
    match: /^[0-9A-Z]{6,15}$/,
    index: true,
  })
  documento: string;

  @Prop({
    type: String,
    required: true,
    trim: true,
    minlength: 2,
    maxlength: 100,
  })
  nombres: string;

  @Prop({
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
    match: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
    index: true,
  })
  email: string;

  @Prop({
    type: String,
    required: true,
    trim: true,
    match: /^[0-9+()-\s]{7,15}$/,
  })
  telefono: string;

  @Prop({
    type: Number,
    required: true,
    default: 0.0,
    min: 0,
    max: 999999999.99,
  })
  saldo: number;

  @Prop({ type: Date, default: Date.now })
  fechaCreacion: Date;

  @Prop({ type: Date, default: Date.now })
  fechaActualizacion: Date;
}

export const ClienteSchema = SchemaFactory.createForClass(Cliente);

ClienteSchema.index({ documento: 1, telefono: 1 }, { name: 'idx_auth_lookup' });

ClienteSchema.index(
  { email: 1 },
  {
    name: 'idx_email_active',
    partialFilterExpression: { saldo: { $gt: 0 } },
  }
);

ClienteSchema.index(
  { nombres: 'text' },
  {
    name: 'idx_nombres_search',
    weights: { nombres: 10 },
  }
);

ClienteSchema.pre('save', function (next) {
  if (this.isModified() && !this.isNew) {
    this.fechaActualizacion = new Date();
  }
  next();
});

ClienteSchema.pre(['updateOne', 'findOneAndUpdate'], function (next) {
  this.set({ fechaActualizacion: new Date() });
  next();
});
