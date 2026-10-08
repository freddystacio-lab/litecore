import { Module } from '@nestjs/common';
import { SystemEventsModule } from '../system-events/system-events.module';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

@Module({
  controllers: [UsersController],
  imports: [SystemEventsModule],
  providers: [UsersService],
})
export class UsersModule {}
