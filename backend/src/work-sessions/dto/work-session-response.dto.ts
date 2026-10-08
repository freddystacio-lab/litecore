import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  AppointmentStatus,
  PetSex,
  ProductUnitOfMeasure,
  UserRole,
  WorkSessionStatus,
} from '@prisma/client';

export class WorkSessionCountsResponseDto {
  @ApiProperty({ example: 0 })
  clinicalRecords!: number;

  @ApiProperty({ example: 0 })
  reminders!: number;

  @ApiProperty({ example: 0 })
  services!: number;

  @ApiProperty({ example: 0 })
  products!: number;
}

export class WorkSessionSummaryResponseDto {
  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  id!: string;

  @ApiProperty({
    enum: WorkSessionStatus,
    enumName: 'WorkSessionStatus',
    example: WorkSessionStatus.IN_PROGRESS,
  })
  status!: WorkSessionStatus;

  @ApiProperty({
    example: '2026-06-13T10:00:00.000Z',
    format: 'date-time',
    type: String,
  })
  startedAt!: Date;

  @ApiPropertyOptional({
    example: null,
    format: 'date-time',
    nullable: true,
    type: String,
  })
  closedAt!: Date | null;

  @ApiProperty({
    description:
      'Indica si una atencion cancelada conserva un motivo sin exponerlo en el resumen.',
    example: false,
  })
  hasCancellationReason!: boolean;

  @ApiPropertyOptional({
    example: 'cmabc12340000xyz9876abcd',
    nullable: true,
    type: String,
  })
  appointmentId!: string | null;

  @ApiPropertyOptional({
    description:
      'Ficha clinica principal vinculada a la atencion. No expone contenido clinico.',
    example: 'cmabc12340000xyz9876abcd',
    nullable: true,
    type: String,
  })
  clinicalRecordId!: string | null;

  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  petId!: string;

  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  tutorId!: string;

  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  professionalId!: string;

  @ApiProperty({ example: 'Luna' })
  petNameSnapshot!: string;

  @ApiProperty({ example: 'Perro' })
  petSpeciesSnapshot!: string;

  @ApiProperty({ example: 'Ana Perez' })
  tutorNameSnapshot!: string;

  @ApiProperty({ example: '+56911111111' })
  tutorPhoneSnapshot!: string;

  @ApiPropertyOptional({
    example: 'ana@example.com',
    nullable: true,
    type: String,
  })
  tutorEmailSnapshot!: string | null;

  @ApiProperty({ example: 'Dra. VetLite' })
  professionalNameSnapshot!: string;

  @ApiProperty({
    example: '2026-06-13T10:00:00.000Z',
    format: 'date-time',
    type: String,
  })
  createdAt!: Date;

  @ApiProperty({
    example: '2026-06-13T10:00:00.000Z',
    format: 'date-time',
    type: String,
  })
  updatedAt!: Date;

  @ApiProperty({ type: WorkSessionCountsResponseDto })
  counts!: WorkSessionCountsResponseDto;
}

export class WorkSessionAppointmentResponseDto {
  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  id!: string;

  @ApiProperty({
    enum: AppointmentStatus,
    enumName: 'AppointmentStatus',
    example: AppointmentStatus.CONFIRMED,
  })
  status!: AppointmentStatus;

  @ApiProperty({
    example: '2026-06-13T10:00:00.000Z',
    format: 'date-time',
    type: String,
  })
  startAt!: Date;

  @ApiProperty({
    example: '2026-06-13T10:30:00.000Z',
    format: 'date-time',
    type: String,
  })
  endAt!: Date;

  @ApiPropertyOptional({
    example: 'cmabc12340000xyz9876abcd',
    nullable: true,
    type: String,
  })
  serviceId!: string | null;
}

export class WorkSessionPetResponseDto {
  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  id!: string;

  @ApiProperty({ example: 'Luna' })
  name!: string;

  @ApiProperty({ example: 'Perro' })
  species!: string;

  @ApiPropertyOptional({ example: 'Mestiza', nullable: true, type: String })
  breed!: string | null;

  @ApiProperty({ enum: PetSex, enumName: 'PetSex', example: PetSex.FEMALE })
  sex!: PetSex;

  @ApiPropertyOptional({
    example: '2020-01-01T00:00:00.000Z',
    format: 'date-time',
    nullable: true,
    type: String,
  })
  birthDate!: Date | null;

  @ApiPropertyOptional({ example: 11.2, nullable: true, type: Number })
  weightKg!: number | null;

  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  tutorId!: string;
}

export class WorkSessionTutorResponseDto {
  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  id!: string;

  @ApiProperty({ example: 'Ana' })
  firstName!: string;

  @ApiProperty({ example: 'Perez' })
  lastName!: string;

  @ApiProperty({ example: '+56911111111' })
  phone!: string;

  @ApiPropertyOptional({
    example: 'ana@example.com',
    nullable: true,
    type: String,
  })
  email!: string | null;
}

export class WorkSessionProfessionalResponseDto {
  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  id!: string;

  @ApiProperty({ example: 'Dra. VetLite' })
  name!: string;

  @ApiProperty({ enum: UserRole, enumName: 'UserRole', example: UserRole.STAFF })
  role!: UserRole;

  @ApiProperty({ example: true })
  active!: boolean;
}

export class WorkSessionServiceResponseDto {
  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  id!: string;

  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  serviceId!: string;

  @ApiProperty({ example: 'Consulta general' })
  serviceNameSnapshot!: string;

  @ApiPropertyOptional({
    example: 'Revision general de la mascota.',
    nullable: true,
    type: String,
  })
  serviceDescriptionSnapshot!: string | null;

  @ApiPropertyOptional({ example: 2500000, nullable: true, type: Number })
  unitPriceCentsSnapshot!: number | null;

  @ApiProperty({
    description:
      'Cantidad decimal serializada como string para mantener precision estable.',
    example: '1.500',
    type: String,
  })
  quantity!: string;

  @ApiProperty({
    example: '2026-06-13T10:00:00.000Z',
    format: 'date-time',
    type: String,
  })
  createdAt!: Date;
}

export class WorkSessionProductResponseDto {
  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  id!: string;

  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  productId!: string;

  @ApiPropertyOptional({
    example: 'cmabc12340000xyz9876abcd',
    nullable: true,
    type: String,
  })
  inventoryMovementId!: string | null;

  @ApiProperty({ example: 'Antiparasitario 10 kg' })
  productNameSnapshot!: string;

  @ApiPropertyOptional({ example: 'SKU-001', nullable: true, type: String })
  productInternalCodeSnapshot!: string | null;

  @ApiPropertyOptional({ example: '7800000000012', nullable: true, type: String })
  productBarcodeSnapshot!: string | null;

  @ApiProperty({
    enum: ProductUnitOfMeasure,
    enumName: 'ProductUnitOfMeasure',
    example: ProductUnitOfMeasure.UNIT,
  })
  productUnitOfMeasureSnapshot!: ProductUnitOfMeasure;

  @ApiPropertyOptional({ example: 1299000, nullable: true, type: Number })
  unitPriceCentsSnapshot!: number | null;

  @ApiProperty({
    description:
      'Cantidad decimal serializada como string para mantener precision estable.',
    example: '1.500',
    type: String,
  })
  quantity!: string;

  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  createdById!: string;

  @ApiPropertyOptional({
    example: '2026-06-13T10:00:00.000Z',
    format: 'date-time',
    nullable: true,
    type: String,
  })
  lastCorrectedAt!: Date | null;

  @ApiPropertyOptional({
    example: 'cmabc12340000xyz9876abcd',
    nullable: true,
    type: String,
  })
  lastCorrectedById!: string | null;

  @ApiPropertyOptional({
    example: '2026-06-13T10:00:00.000Z',
    format: 'date-time',
    nullable: true,
    type: String,
  })
  voidedAt!: Date | null;

  @ApiPropertyOptional({
    example: 'cmabc12340000xyz9876abcd',
    nullable: true,
    type: String,
  })
  voidedById!: string | null;

  @ApiProperty({
    example: '2026-06-13T10:00:00.000Z',
    format: 'date-time',
    type: String,
  })
  createdAt!: Date;

  @ApiProperty({
    example: '2026-06-13T10:00:00.000Z',
    format: 'date-time',
    type: String,
  })
  updatedAt!: Date;
}

export class WorkSessionDetailResponseDto extends WorkSessionSummaryResponseDto {
  @ApiPropertyOptional({
    description: 'Motivo historico visible solamente en el detalle autenticado.',
    example: 'El tutor solicito detener la atencion.',
    maxLength: 500,
    nullable: true,
    type: String,
  })
  cancellationReason!: string | null;

  @ApiPropertyOptional({
    description: 'Usuario autenticado que cancelo la atencion.',
    example: 'cmabc12340000xyz9876abcd',
    nullable: true,
    type: String,
  })
  cancelledById!: string | null;

  @ApiPropertyOptional({
    description: 'Nombre historico del usuario que cancelo la atencion.',
    example: 'Dra. VetLite',
    nullable: true,
    type: String,
  })
  cancelledByNameSnapshot!: string | null;

  @ApiPropertyOptional({
    nullable: true,
    type: WorkSessionAppointmentResponseDto,
  })
  appointment!: WorkSessionAppointmentResponseDto | null;

  @ApiProperty({ type: WorkSessionPetResponseDto })
  pet!: WorkSessionPetResponseDto;

  @ApiProperty({ type: WorkSessionTutorResponseDto })
  tutor!: WorkSessionTutorResponseDto;

  @ApiProperty({ type: WorkSessionProfessionalResponseDto })
  professional!: WorkSessionProfessionalResponseDto;

  @ApiProperty({ isArray: true, type: WorkSessionServiceResponseDto })
  services!: WorkSessionServiceResponseDto[];

  @ApiProperty({ isArray: true, type: WorkSessionProductResponseDto })
  products!: WorkSessionProductResponseDto[];
}
