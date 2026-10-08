import { Module } from '@nestjs/common';
import { AppointmentsModule } from '../appointments/appointments.module';
import { BookingsController } from './bookings.controller';

@Module({
  imports: [AppointmentsModule],
  controllers: [BookingsController],
})
export class BookingsModule {}
