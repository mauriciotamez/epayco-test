import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { BilleteraController } from './billetera.controller';
import { BilleteraService } from './billetera.service';
import { Transaction, TransactionSchema } from './schemas/transaction.schema';
import { Session, SessionSchema } from './schemas/session.schema';
import { ClientesModule } from '../clientes/clientes.module';
import { EmailModule } from '../email/email.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Transaction.name, schema: TransactionSchema },
      { name: Session.name, schema: SessionSchema },
    ]),
    ClientesModule,
    EmailModule,
  ],
  controllers: [BilleteraController],
  providers: [BilleteraService],
  exports: [BilleteraService],
})
export class BilleteraModule {}
