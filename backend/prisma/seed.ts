import { randomBytes } from 'crypto';

import {
  AppointmentStatus,
  DocumentTemplateType,
  PetSex,
  PrismaClient,
  ReminderStatus,
  UserRole,
} from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();
const DEMO_ADMIN_EMAIL = 'admin@vetlite.local';
const DEFAULT_PRIVACY_SETTINGS = {
  activePurposes: [],
  communicationChannels: [],
  externalProviders: [],
  policyLastUpdatedAt: null,
  policyVersion: null,
  privacyContactEmail: null,
  privacyContactName: null,
  retentionSummary: null,
  rightsRequestInstructions: null,
};

async function main() {
  const demoAdminPasswordHash = await buildDemoAdminPasswordHash();

  await prisma.businessSettings.upsert({
    where: { id: 'default' },
    update: {
      businessName: 'VetLite Demo',
      contactEmail: 'contacto@vetlite.local',
      contactPhone: '+56912345678',
      contactAddress: 'Santiago, Chile',
      currencyCode: 'CLP',
      timeZone: 'America/Santiago',
      logoUrl: null,
      primaryColor: '#2563eb',
      secondaryColor: '#14b8a6',
      tutorDisplayName: 'Tutor',
      petDisplayName: 'Mascota',
      appointmentDisplayName: 'Cita',
      serviceDisplayName: 'Servicio',
      clinicalRecordDisplayName: 'Ficha clinica',
      reminderDisplayName: 'Recordatorio',
      agendaModuleEnabled: true,
      inventoryModuleEnabled: true,
      reportsModuleEnabled: false,
      salesModuleEnabled: true,
      customFieldsModuleEnabled: true,
      paymentsModuleEnabled: false,
      documentsModuleEnabled: true,
      privacySettings: DEFAULT_PRIVACY_SETTINGS,
      twoFactorRequired: false,
      captchaRequired: false,
      passwordResetEnabled: true,
    },
    create: {
      id: 'default',
      businessName: 'VetLite Demo',
      contactEmail: 'contacto@vetlite.local',
      contactPhone: '+56912345678',
      contactAddress: 'Santiago, Chile',
      currencyCode: 'CLP',
      timeZone: 'America/Santiago',
      logoUrl: null,
      primaryColor: '#2563eb',
      secondaryColor: '#14b8a6',
      tutorDisplayName: 'Tutor',
      petDisplayName: 'Mascota',
      appointmentDisplayName: 'Cita',
      serviceDisplayName: 'Servicio',
      clinicalRecordDisplayName: 'Ficha clinica',
      reminderDisplayName: 'Recordatorio',
      agendaModuleEnabled: true,
      inventoryModuleEnabled: true,
      reportsModuleEnabled: false,
      salesModuleEnabled: true,
      customFieldsModuleEnabled: true,
      paymentsModuleEnabled: false,
      documentsModuleEnabled: true,
      privacySettings: DEFAULT_PRIVACY_SETTINGS,
      twoFactorRequired: false,
      captchaRequired: false,
      passwordResetEnabled: true,
    },
  });

  const user = await prisma.user.upsert({
    where: { email: DEMO_ADMIN_EMAIL },
    update: {
      passwordHash: demoAdminPasswordHash,
    },
    create: {
      name: 'Admin VetLite',
      email: DEMO_ADMIN_EMAIL,
      passwordHash: demoAdminPasswordHash,
      role: UserRole.ADMIN,
    },
  });

  await prisma.documentTemplate.upsert({
    where: { id: 'demo-veterinary-prescription-template' },
    update: {
      name: 'Receta veterinaria demo',
      type: DocumentTemplateType.PRESCRIPTION,
      description:
        'Plantilla estructurada de receta veterinaria sin HTML ni JavaScript.',
      active: true,
      definition: {
        version: 1,
        title: 'Receta veterinaria',
        showBusinessHeader: true,
        sections: [
          { kind: 'FIELD', label: 'Fecha', variable: 'document.date' },
          {
            kind: 'FIELD',
            label: 'Profesional responsable',
            variable: 'professional.name',
          },
          { kind: 'FIELD', label: 'Mascota', variable: 'pet.name' },
          { kind: 'FIELD', label: 'Especie', variable: 'pet.species' },
          { kind: 'FIELD', label: 'Raza', variable: 'pet.breed' },
          { kind: 'FIELD', label: 'Tutor', variable: 'tutor.fullName' },
          {
            kind: 'LIST',
            label: 'Medicamentos e indicaciones',
            variable: 'prescription.items',
          },
          {
            kind: 'TEXT',
            label: 'Observaciones',
            variable: 'prescription.observations',
          },
        ],
      },
      createdById: user.id,
    },
    create: {
      id: 'demo-veterinary-prescription-template',
      name: 'Receta veterinaria demo',
      type: DocumentTemplateType.PRESCRIPTION,
      description:
        'Plantilla estructurada de receta veterinaria sin HTML ni JavaScript.',
      active: true,
      definition: {
        version: 1,
        title: 'Receta veterinaria',
        showBusinessHeader: true,
        sections: [
          { kind: 'FIELD', label: 'Fecha', variable: 'document.date' },
          {
            kind: 'FIELD',
            label: 'Profesional responsable',
            variable: 'professional.name',
          },
          { kind: 'FIELD', label: 'Mascota', variable: 'pet.name' },
          { kind: 'FIELD', label: 'Especie', variable: 'pet.species' },
          { kind: 'FIELD', label: 'Raza', variable: 'pet.breed' },
          { kind: 'FIELD', label: 'Tutor', variable: 'tutor.fullName' },
          {
            kind: 'LIST',
            label: 'Medicamentos e indicaciones',
            variable: 'prescription.items',
          },
          {
            kind: 'TEXT',
            label: 'Observaciones',
            variable: 'prescription.observations',
          },
        ],
      },
      createdById: user.id,
    },
  });

  const tutor = await prisma.tutor.upsert({
    where: { email: 'camila.demo@vetlite.local' },
    update: {},
    create: {
      firstName: 'Camila',
      lastName: 'Rojas',
      phone: '+56912345678',
      email: 'camila.demo@vetlite.local',
      address: 'Santiago, Chile',
      notes: 'Tutora demo para pruebas locales.',
    },
  });

  const pet = await prisma.pet.upsert({
    where: { id: 'demo-pet-luna' },
    update: {},
    create: {
      id: 'demo-pet-luna',
      name: 'Luna',
      species: 'Perro',
      breed: 'Mestiza',
      sex: PetSex.FEMALE,
      birthDate: new Date('2021-08-15T00:00:00.000Z'),
      weightKg: 12.4,
      notes: 'Paciente demo, tranquila en consulta.',
      tutorId: tutor.id,
    },
  });

  const service = await prisma.service.upsert({
    where: { name: 'Consulta general' },
    update: {},
    create: {
      name: 'Consulta general',
      description: 'Revision general para paciente ambulatorio.',
      durationMinutes: 30,
      priceCents: 1800000,
    },
  });

  const appointment = await prisma.appointment.upsert({
    where: { id: 'demo-appointment-luna-consulta' },
    update: {},
    create: {
      id: 'demo-appointment-luna-consulta',
      startAt: new Date('2026-06-01T14:00:00.000Z'),
      endAt: new Date('2026-06-01T14:30:00.000Z'),
      reason: 'Control general anual.',
      status: AppointmentStatus.CONFIRMED,
      petId: pet.id,
      serviceId: service.id,
      createdById: user.id,
    },
  });

  await prisma.clinicalRecord.upsert({
    where: { id: 'demo-clinical-record-luna' },
    update: {},
    create: {
      id: 'demo-clinical-record-luna',
      title: 'Primera ficha demo',
      notes: 'Paciente alerta, buen animo, sin hallazgos graves.',
      diagnosis: 'Control sano.',
      treatment: 'Mantener alimentacion y actividad habitual.',
      petId: pet.id,
      createdById: user.id,
    },
  });

  await prisma.reminder.upsert({
    where: { id: 'demo-reminder-luna-vaccine' },
    update: {},
    create: {
      id: 'demo-reminder-luna-vaccine',
      title: 'Recordar vacuna anual',
      notes: 'Avisar a la tutora una semana antes.',
      dueAt: new Date('2026-06-20T13:00:00.000Z'),
      status: ReminderStatus.PENDING,
      petId: pet.id,
      appointmentId: appointment.id,
    },
  });

  console.log(
    'Seed OK: demo business settings, user, document template, tutor, pet, service, appointment, clinical record and reminder created.',
  );
}

async function buildDemoAdminPasswordHash(): Promise<string> {
  const configuredPassword = process.env.DEMO_ADMIN_PASSWORD?.trim();
  const demoPassword =
    configuredPassword && configuredPassword.length > 0
      ? configuredPassword
      : randomBytes(32).toString('base64url');

  return argon2.hash(demoPassword, { type: argon2.argon2id });
}

void main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
