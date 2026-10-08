import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ActivityLogsModule } from './activity-logs/activity-logs.module';
import { AppointmentsModule } from './appointments/appointments.module';
import { AttachmentsModule } from './attachments/attachments.module';
import { AuthModule } from './auth/auth.module';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';
import { RolesGuard } from './auth/guards/roles.guard';
import { BusinessSettingsModule } from './business-settings/business-settings.module';
import { BusinessModuleGuard } from './business-settings/business-module.guard';
import { BookingsModule } from './bookings/bookings.module';
import { CashSessionsModule } from './cash-sessions/cash-sessions.module';
import { ClinicalRecordsModule } from './clinical-records/clinical-records.module';
import { GlobalExceptionFilter } from './common/filters/global-exception.filter';
import { RequestLoggerInterceptor } from './common/interceptors/request-logger.interceptor';
import { ResponseEnvelopeInterceptor } from './common/interceptors/response-envelope.interceptor';
import { appConfig } from './config/app.config';
import { CustomersModule } from './customers/customers.module';
import { CustomFieldsModule } from './custom-fields/custom-fields.module';
import { DocumentsModule } from './documents/documents.module';
import { HealthModule } from './health/health.module';
import { InventoryModule } from './inventory/inventory.module';
import { NotificationsModule } from './notifications/notifications.module';
import { PetsModule } from './pets/pets.module';
import { PaymentsModule } from './payments/payments.module';
import { PrismaModule } from './prisma/prisma.module';
import { ProductsModule } from './products/products.module';
import { PrivacyRequestsModule } from './privacy-requests/privacy-requests.module';
import { QuotesModule } from './quotes/quotes.module';
import { RemindersModule } from './reminders/reminders.module';
import { ReportsModule } from './reports/reports.module';
import { SalesModule } from './sales/sales.module';
import { ServicesModule } from './services/services.module';
import { SubjectRecordsModule } from './subject-records/subject-records.module';
import { SubjectsModule } from './subjects/subjects.module';
import { SystemEventsModule } from './system-events/system-events.module';
import { TutorsModule } from './tutors/tutors.module';
import { UsersModule } from './users/users.module';
import { WorkSessionsModule } from './work-sessions/work-sessions.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig],
    }),
    PrismaModule,
    SystemEventsModule,
    ActivityLogsModule,
    HealthModule,
    TutorsModule,
    CustomersModule,
    PetsModule,
    SubjectsModule,
    AttachmentsModule,
    AppointmentsModule,
    BookingsModule,
    ServicesModule,
    ClinicalRecordsModule,
    SubjectRecordsModule,
    RemindersModule,
    BusinessSettingsModule,
    CustomFieldsModule,
    DocumentsModule,
    UsersModule,
    WorkSessionsModule,
    QuotesModule,
    CashSessionsModule,
    PaymentsModule,
    SalesModule,
    ProductsModule,
    InventoryModule,
    NotificationsModule,
    ReportsModule,
    PrivacyRequestsModule,
    AuthModule,
  ],
  providers: [
    {
      provide: APP_FILTER,
      useClass: GlobalExceptionFilter,
    },
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
    {
      provide: APP_GUARD,
      useClass: BusinessModuleGuard,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: RequestLoggerInterceptor,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: ResponseEnvelopeInterceptor,
    },
  ],
})
export class AppModule {}
