import { Module } from '@nestjs/common';
import { PetsModule } from '../pets/pets.module';
import { SubjectsController } from './subjects.controller';

@Module({
  imports: [PetsModule],
  controllers: [SubjectsController],
})
export class SubjectsModule {}
