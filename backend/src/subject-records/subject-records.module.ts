import { Module } from '@nestjs/common';
import { ClinicalRecordsModule } from '../clinical-records/clinical-records.module';
import { SubjectRecordsController } from './subject-records.controller';

@Module({
  imports: [ClinicalRecordsModule],
  controllers: [SubjectRecordsController],
})
export class SubjectRecordsModule {}
