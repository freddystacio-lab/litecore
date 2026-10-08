import { existsSync } from 'fs';
import * as path from 'path';
import {
  ActivityLogEntityType,
  AttachmentEntityType,
  CustomFieldEntityType,
  DocumentEntityType,
  PrismaClient,
} from '@prisma/client';

type CountRow<T extends string | null = string> = {
  key: T;
  count: number | bigint;
};

type CustomFieldDefinitionCollision = {
  legacy_id: string;
  legacy_entity_type: string;
  litecore_id: string;
  litecore_entity_type: string;
  key: string;
  legacy_value_count: number | bigint;
  litecore_value_count: number | bigint;
};

type CustomFieldDefinitionWithValues = {
  id: string;
  entity_type: string;
  key: string;
  value_count: number | bigint;
};

type CustomFieldValueDuplicate = {
  field_definition_id: string;
  entity_id: string;
  legacy_entity_type: string;
  litecore_entity_type: string;
  legacy_value_id: string;
  litecore_value_id: string;
};

type PrimaryPhotoConflict = {
  entity_id: string;
  primary_count: number | bigint;
  entity_types: string;
  attachment_ids: string;
};

type ActivityActionCount = {
  entity_type: string;
  action: string;
  count: number | bigint;
};

type GeneratedDocumentLegacyCount = {
  entity_type: string;
  related_entity_type: string | null;
  count: number | bigint;
};

const prisma = new PrismaClient();

const legacyCustomFieldTypes = [
  CustomFieldEntityType.TUTOR,
  CustomFieldEntityType.PET,
  CustomFieldEntityType.APPOINTMENT,
  CustomFieldEntityType.CLINICAL_RECORD,
] as const;

const legacyAttachmentTypes = [
  AttachmentEntityType.TUTOR,
  AttachmentEntityType.PET,
  AttachmentEntityType.APPOINTMENT,
  AttachmentEntityType.CLINICAL_RECORD,
] as const;

const legacyDocumentTypes = [
  DocumentEntityType.TUTOR,
  DocumentEntityType.PET,
  DocumentEntityType.APPOINTMENT,
  DocumentEntityType.CLINICAL_RECORD,
] as const;

const legacyActivityTypes = [
  ActivityLogEntityType.TUTOR,
  ActivityLogEntityType.PET,
  ActivityLogEntityType.APPOINTMENT,
  ActivityLogEntityType.CLINICAL_RECORD,
] as const;

function printSection(title: string): void {
  console.log(`\n## ${title}`);
}

function printRows<T extends Record<string, unknown>>(
  title: string,
  rows: T[],
): void {
  console.log(`\n${title}`);
  if (rows.length === 0) {
    console.log('- none');
    return;
  }
  console.table(
    rows.map((row) =>
      Object.fromEntries(
        Object.entries(row).map(([key, value]) => [
          key,
          typeof value === 'bigint' ? value.toString() : value,
        ]),
      ),
    ),
  );
}

function mapGroupCounts<T extends string | null>(
  rows: Array<{ key: T; _count: { _all: number } }>,
): Array<CountRow<T>> {
  return rows.map((row) => ({
    key: row.key,
    count: row._count._all,
  }));
}

async function printCustomFields(): Promise<void> {
  printSection('CustomFieldDefinition');

  const definitionCounts = await prisma.customFieldDefinition.groupBy({
    by: ['entityType'],
    _count: { _all: true },
    orderBy: { entityType: 'asc' },
  });
  printRows(
    'Conteos por entityType',
    mapGroupCounts(
      definitionCounts.map((row) => ({
        key: row.entityType,
        _count: row._count,
      })),
    ),
  );

  const definitionCollisions = await prisma.$queryRaw<
    CustomFieldDefinitionCollision[]
  >`
    select
      legacy.id as legacy_id,
      legacy."entityType"::text as legacy_entity_type,
      litecore.id as litecore_id,
      litecore."entityType"::text as litecore_entity_type,
      legacy.key,
      count(distinct legacy_values.id) as legacy_value_count,
      count(distinct litecore_values.id) as litecore_value_count
    from "CustomFieldDefinition" legacy
    join "CustomFieldDefinition" litecore
      on litecore.key = legacy.key
      and (
        (legacy."entityType" = 'TUTOR' and litecore."entityType" = 'CUSTOMER') or
        (legacy."entityType" = 'PET' and litecore."entityType" = 'SUBJECT') or
        (legacy."entityType" = 'APPOINTMENT' and litecore."entityType" = 'BOOKING') or
        (legacy."entityType" = 'CLINICAL_RECORD' and litecore."entityType" = 'SUBJECT_RECORD')
      )
    left join "CustomFieldValue" legacy_values
      on legacy_values."fieldDefinitionId" = legacy.id
    left join "CustomFieldValue" litecore_values
      on litecore_values."fieldDefinitionId" = litecore.id
    group by legacy.id, legacy."entityType", litecore.id, litecore."entityType", legacy.key
    order by legacy."entityType"::text, legacy.key
  `;
  printRows('Pares legacy/LiteCore con misma key', definitionCollisions);

  const definitionsWithValues = await prisma.$queryRaw<
    CustomFieldDefinitionWithValues[]
  >`
    select
      definition.id,
      definition."entityType"::text as entity_type,
      definition.key,
      count(value.id) as value_count
    from "CustomFieldDefinition" definition
    join "CustomFieldValue" value
      on value."fieldDefinitionId" = definition.id
    where definition."entityType" in ('TUTOR', 'PET', 'APPOINTMENT', 'CLINICAL_RECORD')
    group by definition.id, definition."entityType", definition.key
    order by definition."entityType"::text, definition.key
  `;
  printRows('Definiciones legacy con valores asociados', definitionsWithValues);

  printSection('CustomFieldValue');

  const valueCounts = await prisma.customFieldValue.groupBy({
    by: ['entityType'],
    _count: { _all: true },
    orderBy: { entityType: 'asc' },
  });
  printRows(
    'Conteos por entityType',
    mapGroupCounts(
      valueCounts.map((row) => ({
        key: row.entityType,
        _count: row._count,
      })),
    ),
  );

  const valuesWithoutDefinition = await prisma.$queryRaw<
    Array<{ id: string; field_definition_id: string; entity_type: string }>
  >`
    select
      value.id,
      value."fieldDefinitionId" as field_definition_id,
      value."entityType"::text as entity_type
    from "CustomFieldValue" value
    left join "CustomFieldDefinition" definition
      on definition.id = value."fieldDefinitionId"
    where definition.id is null
    order by value."entityType"::text, value.id
  `;
  printRows('Valores sin definicion asociada', valuesWithoutDefinition);

  const valueDuplicates = await prisma.$queryRaw<CustomFieldValueDuplicate[]>`
    select
      legacy."fieldDefinitionId" as field_definition_id,
      legacy."entityId" as entity_id,
      legacy."entityType"::text as legacy_entity_type,
      litecore."entityType"::text as litecore_entity_type,
      legacy.id as legacy_value_id,
      litecore.id as litecore_value_id
    from "CustomFieldValue" legacy
    join "CustomFieldValue" litecore
      on litecore."fieldDefinitionId" = legacy."fieldDefinitionId"
      and litecore."entityId" = legacy."entityId"
      and (
        (legacy."entityType" = 'TUTOR' and litecore."entityType" = 'CUSTOMER') or
        (legacy."entityType" = 'PET' and litecore."entityType" = 'SUBJECT') or
        (legacy."entityType" = 'APPOINTMENT' and litecore."entityType" = 'BOOKING') or
        (legacy."entityType" = 'CLINICAL_RECORD' and litecore."entityType" = 'SUBJECT_RECORD')
      )
    order by legacy."entityType"::text, legacy."fieldDefinitionId", legacy."entityId"
  `;
  printRows('Valores que duplicarian unique al cambiar entityType', valueDuplicates);
}

async function printAttachments(): Promise<void> {
  printSection('Attachment');

  const attachmentCounts = await prisma.attachment.groupBy({
    by: ['entityType'],
    _count: { _all: true },
    orderBy: { entityType: 'asc' },
  });
  printRows(
    'Conteos por entityType',
    mapGroupCounts(
      attachmentCounts.map((row) => ({
        key: row.entityType,
        _count: row._count,
      })),
    ),
  );

  const attachmentCategoryCounts = await prisma.attachment.groupBy({
    by: ['entityType', 'category'],
    where: { entityType: { in: [...legacyAttachmentTypes] } },
    _count: { _all: true },
    orderBy: [{ entityType: 'asc' }, { category: 'asc' }],
  });
  printRows(
    'Adjuntos legacy por categoria',
    attachmentCategoryCounts.map((row) => ({
      entityType: row.entityType,
      category: row.category,
      count: row._count._all,
    })),
  );

  const primaryPhotoConflicts = await prisma.$queryRaw<PrimaryPhotoConflict[]>`
    select
      "entityId" as entity_id,
      count(*) as primary_count,
      string_agg(distinct "entityType"::text, ', ' order by "entityType"::text) as entity_types,
      string_agg(id, ', ' order by "createdAt") as attachment_ids
    from "Attachment"
    where "entityType" in ('PET', 'SUBJECT')
      and category = 'PHOTO'
      and "isPrimary" = true
    group by "entityId"
    having count(*) > 1
    order by "entityId"
  `;
  printRows('Entidades PET/SUBJECT con mas de una foto primaria', primaryPhotoConflicts);

  const attachments = await prisma.attachment.findMany({
    select: { id: true, storageKey: true },
    orderBy: { createdAt: 'asc' },
  });
  const missingFiles = attachments
    .filter((attachment) => {
      const fullPath = path.resolve(
        process.cwd(),
        'uploads',
        ...attachment.storageKey.split('/'),
      );
      return !existsSync(fullPath);
    })
    .map((attachment) => ({
      id: attachment.id,
      storageKey: attachment.storageKey,
    }));
  printRows('Archivos huerfanos o faltantes en uploads', missingFiles.slice(0, 50));
  if (missingFiles.length > 50) {
    console.log(`Mostrando 50 de ${missingFiles.length} archivos faltantes.`);
  }
}

async function printGeneratedDocuments(): Promise<void> {
  printSection('GeneratedDocument');

  const documentCounts = await prisma.generatedDocument.groupBy({
    by: ['entityType'],
    _count: { _all: true },
    orderBy: { entityType: 'asc' },
  });
  printRows(
    'Conteos por entityType',
    mapGroupCounts(
      documentCounts.map((row) => ({
        key: row.entityType,
        _count: row._count,
      })),
    ),
  );

  const relatedDocumentCounts = await prisma.generatedDocument.groupBy({
    by: ['relatedEntityType'],
    _count: { _all: true },
    orderBy: { relatedEntityType: 'asc' },
  });
  printRows(
    'Conteos por relatedEntityType',
    mapGroupCounts(
      relatedDocumentCounts.map((row) => ({
        key: row.relatedEntityType,
        _count: row._count,
      })),
    ),
  );

  const legacyDocuments = await prisma.$queryRaw<GeneratedDocumentLegacyCount[]>`
    select
      "entityType"::text as entity_type,
      "relatedEntityType"::text as related_entity_type,
      count(*) as count
    from "GeneratedDocument"
    where "entityType" in ('TUTOR', 'PET', 'APPOINTMENT', 'CLINICAL_RECORD')
      or "relatedEntityType" in ('TUTOR', 'PET', 'APPOINTMENT', 'CLINICAL_RECORD')
    group by "entityType", "relatedEntityType"
    order by "entityType"::text, "relatedEntityType"::text nulls first
  `;
  printRows('Documentos con entityType o relatedEntityType legacy', legacyDocuments);
}

async function printActivity(): Promise<void> {
  printSection('ActivityLog');

  const activityCounts = await prisma.activityLog.groupBy({
    by: ['entityType'],
    _count: { _all: true },
    orderBy: { entityType: 'asc' },
  });
  printRows(
    'Conteos por entityType',
    mapGroupCounts(
      activityCounts.map((row) => ({
        key: row.entityType,
        _count: row._count,
      })),
    ),
  );

  const legacyActions = await prisma.$queryRaw<ActivityActionCount[]>`
    select
      "entityType"::text as entity_type,
      action,
      count(*) as count
    from "ActivityLog"
    where "entityType" in ('TUTOR', 'PET', 'APPOINTMENT', 'CLINICAL_RECORD')
      or action like 'tutor.%'
      or action like 'pet.%'
      or action like 'appointment.%'
      or action like 'clinical_record.%'
    group by "entityType", action
    order by "entityType"::text, action
  `;
  printRows('Acciones legacy por tipo', legacyActions);
}

async function printSummary(): Promise<void> {
  printSection('Resumen de legacy obligatorio');

  const [
    customFieldDefinitions,
    customFieldValues,
    attachments,
    generatedDocuments,
    generatedDocumentRelations,
    activityLogs,
  ] = await Promise.all([
    prisma.customFieldDefinition.count({
      where: { entityType: { in: [...legacyCustomFieldTypes] } },
    }),
    prisma.customFieldValue.count({
      where: { entityType: { in: [...legacyCustomFieldTypes] } },
    }),
    prisma.attachment.count({
      where: { entityType: { in: [...legacyAttachmentTypes] } },
    }),
    prisma.generatedDocument.count({
      where: { entityType: { in: [...legacyDocumentTypes] } },
    }),
    prisma.generatedDocument.count({
      where: { relatedEntityType: { in: [...legacyDocumentTypes] } },
    }),
    prisma.activityLog.count({
      where: { entityType: { in: [...legacyActivityTypes] } },
    }),
  ]);

  console.table([
    { table: 'CustomFieldDefinition', legacyRows: customFieldDefinitions },
    { table: 'CustomFieldValue', legacyRows: customFieldValues },
    { table: 'Attachment', legacyRows: attachments },
    { table: 'GeneratedDocument.entityType', legacyRows: generatedDocuments },
    {
      table: 'GeneratedDocument.relatedEntityType',
      legacyRows: generatedDocumentRelations,
    },
    { table: 'ActivityLog', legacyRows: activityLogs },
  ]);
}

async function main(): Promise<void> {
  console.log('LiteCore enum backfill preflight');
  console.log('Read-only diagnostic. No updates, deletes, creates or upserts.');
  console.log(
    `Database URL: ${process.env.DATABASE_URL?.replace(/:[^:@/]+@/, ':***@') ?? 'not set'}`,
  );

  await printSummary();
  await printCustomFields();
  await printAttachments();
  await printGeneratedDocuments();
  await printActivity();

  printSection('Recomendacion breve');
  console.log('- Migrar CustomFieldDefinition/CustomFieldValue solo si no hay colisiones por key ni duplicados de valor.');
  console.log('- Migrar Attachment PET -> SUBJECT si no hay conflictos de isPrimary; revisar archivos faltantes antes de ejecutar.');
  console.log('- Mantener GeneratedDocument.snapshot intacto; si se migra, limitarse a columnas consultables.');
  console.log('- ActivityLog.entityType puede migrarse para consulta; ActivityLog.action debe quedar historica.');
}

void main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
