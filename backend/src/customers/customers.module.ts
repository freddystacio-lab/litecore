import { Module } from '@nestjs/common';
import { TutorsModule } from '../tutors/tutors.module';
import { CustomersController } from './customers.controller';

@Module({
  imports: [TutorsModule],
  controllers: [CustomersController],
})
export class CustomersModule {}
