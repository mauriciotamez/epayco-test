import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { Cliente, ClienteSchema } from '../clientes/schemas/cliente.schema';
import {
  Transaction,
  TransactionSchema,
} from '../billetera/schemas/transaction.schema';
import { Session, SessionSchema } from '../billetera/schemas/session.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Cliente.name, schema: ClienteSchema },
      { name: Transaction.name, schema: TransactionSchema },
      { name: Session.name, schema: SessionSchema },
    ]),
  ],
  controllers: [AdminController],
  providers: [AdminService],
  exports: [AdminService],
})
export class AdminModule {}
