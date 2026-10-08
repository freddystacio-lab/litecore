import { Prisma, PrismaClient } from '@prisma/client';

type LegacySummary = {
  table: string;
  legacyRows: number;
};

type CountRow = {
  area: string;
  value: string | null;
  count: number | bigint;
};

type CollisionRow = Record<string, string | number | bigint | null>;

type UpdateResult = {
  table: string;
  updatedRows: number;
};

const prisma = new PrismaClient();

const args = new Set(process.argv.slice(2));
const apply = args.has('--apply');
const dryRun = args.has('--dry-run') || !apply;

function printSection(title: string): void {
  console.log(`\n## ${title}`);
}

function toPrintable<T extends Record<string, unknown>>(rows: T[]): T[] {
  return rows.map((row) =>
    Object.fromEntries(
      Object.entries(row).map(([key, value]) => [
        key,
        typeof value === 'bigint' ? value.toString() : value,
      ]),
    ),
  ) as T[];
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
  console.table(toPrintable(rows));
}

async function getLegacySummary(client: Prisma.TransactionClient): Promise<LegacySummary[]> {
  const [
    customFieldDefinitions,
    customFieldValues,
    attachments,
    generatedDocuments,
    generatedDocumentRelations,
    activityLogs,
  ] = await Promise.all([
    client.customFieldDefinition.count({
      where: {
        entityType: { in: ['TUTOR', 'PET', 'APPOINTMENT', 'CLINICAL_RECORD'] },
      },
    }),
    client.customFieldValue.count({
      where: {
        entityType: { in: ['TUTOR', 'PET', 'APPOINTMENT', 'CLINICAL_RECORD'] },
      },
    }),
    client.attachment.count({
      where: {
        entityType: { in: ['TUTOR', 'PET', 'APPOINTMENT', 'CLINICAL_RECORD'] },
      },
    }),
    client.generatedDocument.count({
      where: {
        entityType: { in: ['TUTOR', 'PET', 'APPOINTMENT', 'CLINICAL_RECORD'] },
      },
    }),
    client.generatedDocument.count({
      where: {
        relatedEntityType: {
          in: ['TUTOR', 'PET', 'APPOINTMENT', 'CLINICAL_RECORD'],
        },
      },
    }),
    client.activityLog.count({
      where: {
        entityType: { in: ['TUTOR', 'PET', 'APPOINTMENT', 'CLINICAL_RECORD'] },
      },
    }),
  ]);

  return [
    { table: 'CustomFieldDefinition', legacyRows: customFieldDefinitions },
    { table: 'CustomFieldValue', legacyRows: customFieldValues },
    { table: 'Attachment', legacyRows: attachments },
    { table: 'GeneratedDocument.entityType', legacyRows: generatedDocuments },
    {
      table: 'GeneratedDocument.relatedEntityType',
      legacyRows: generatedDocumentRelations,
    },
    { table: 'ActivityLog', legacyRows: activityLogs },
  ];
}

async function getDetailedCounts(client: Prisma.TransactionClient): Promise<CountRow[]> {
  const [
    customFieldDefinitionCounts,
    customFieldValueCounts,
    attachmentCounts,
    generatedDocumentCounts,
    generatedDocumentRelationCounts,
    activityLogCounts,
  ] = await Promise.all([
    client.customFieldDefinition.groupBy({
      by: ['entityType'],
      _count: { _all: true },
      orderBy: { entityType: 'asc' },
    }),
    client.customFieldValue.groupBy({
      by: ['entityType'],
      _count: { _all: true },
      orderBy: { entityType: 'asc' },
    }),
    client.attachment.groupBy({
      by: ['entityType'],
      _count: { _all: true },
      orderBy: { entityType: 'asc' },
    }),
    client.generatedDocument.groupBy({
      by: ['entityType'],
      _count: { _all: true },
      orderBy: { entityType: 'asc' },
    }),
    client.generatedDocument.groupBy({
      by: ['relatedEntityType'],
      _count: { _all: true },
      orderBy: { relatedEntityType: 'asc' },
    }),
    client.activityLog.groupBy({
      by: ['entityType'],
      _count: { _all: true },
      orderBy: { entityType: 'asc' },
    }),
  ]);

  return [
    ...customFieldDefinitionCounts.map((row) => ({
      area: 'CustomFieldDefinition.entityType',
      value: row.entityType,
      count: row._count._all,
    })),
    ...customFieldValueCounts.map((row) => ({
      area: 'CustomFieldValue.entityType',
      value: row.entityType,
      count: row._count._all,
    })),
    ...attachmentCounts.map((row) => ({
      area: 'Attachment.entityType',
      value: row.entityType,
      count: row._count._all,
    })),
    ...generatedDocumentCounts.map((row) => ({
      area: 'GeneratedDocument.entityType',
      value: row.entityType,
      count: row._count._all,
    })),
    ...generatedDocumentRelationCounts.map((row) => ({
      area: 'GeneratedDocument.relatedEntityType',
      value: row.relatedEntityType,
      count: row._count._all,
    })),
    ...activityLogCounts.map((row) => ({
      area: 'ActivityLog.entityType',
      value: row.entityType,
      count: row._count._all,
    })),
  ];
}

async function findBlockingCollisions(
  client: Prisma.TransactionClient,
): Promise<Array<{ name: string; rows: CollisionRow[] }>> {
  const definitionCollisions = await client.$queryRaw<CollisionRow[]>`
    select
      legacy.id as legacy_id,
      legacy."entityType"::text as legacy_entity_type,
      litecore.id as litecore_id,
      litecore."entityType"::text as litecore_entity_type,
      legacy.key
    from "CustomFieldDefinition" legacy
    join "CustomFieldDefinition" litecore
      on litecore.key = legacy.key
      and (
        (legacy."entityType" = 'TUTOR' and litecore."entityType" = 'CUSTOMER') or
        (legacy."entityType" = 'PET' and litecore."entityType" = 'SUBJECT') or
        (legacy."entityType" = 'APPOINTMENT' and litecore."entityType" = 'BOOKING') or
        (legacy."entityType" = 'CLINICAL_RECORD' and litecore."entityType" = 'SUBJECT_RECORD')
      )
    order by legacy."entityType"::text, legacy.key
  `;

  const valueDuplicates = await client.$queryRaw<CollisionRow[]>`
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

  const primaryPhotoConflicts = await client.$queryRaw<CollisionRow[]>`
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

  return [
    {
      name: 'CustomFieldDefinition entityType + key',
      rows: definitionCollisions,
    },
    {
      name: 'CustomFieldValue fieldDefinitionId + entityType + entityId',
      rows: valueDuplicates,
    },
    {
      name: 'Attachment PET/SUBJECT primary photo',
      rows: primaryPhotoConflicts,
    },
  ];
}

function assertNoCollisions(
  collisions: Array<{ name: string; rows: CollisionRow[] }>,
): void {
  const blocking = collisions.filter((collision) => collision.rows.length > 0);
  if (blocking.length === 0) {
    return;
  }

  printSection('Colisiones bloqueantes');
  for (const collision of blocking) {
    printRows(collision.name, collision.rows);
  }

  throw new Error('Backfill abortado: hay colisiones bloqueantes.');
}

async function runUpdates(client: Prisma.TransactionClient): Promise<UpdateResult[]> {
  const customFieldDefinitions = await client.$executeRaw`
    update "CustomFieldDefinition"
    set "entityType" = case "entityType"
      when 'TUTOR' then 'CUSTOMER'::"CustomFieldEntityType"
      when 'PET' then 'SUBJECT'::"CustomFieldEntityType"
      when 'APPOINTMENT' then 'BOOKING'::"CustomFieldEntityType"
      when 'CLINICAL_RECORD' then 'SUBJECT_RECORD'::"CustomFieldEntityType"
      else "entityType"
    end
    where "entityType" in ('TUTOR', 'PET', 'APPOINTMENT', 'CLINICAL_RECORD')
  `;

  const customFieldValues = await client.$executeRaw`
    update "CustomFieldValue"
    set "entityType" = case "entityType"
      when 'TUTOR' then 'CUSTOMER'::"CustomFieldEntityType"
      when 'PET' then 'SUBJECT'::"CustomFieldEntityType"
      when 'APPOINTMENT' then 'BOOKING'::"CustomFieldEntityType"
      when 'CLINICAL_RECORD' then 'SUBJECT_RECORD'::"CustomFieldEntityType"
      else "entityType"
    end
    where "entityType" in ('TUTOR', 'PET', 'APPOINTMENT', 'CLINICAL_RECORD')
  `;

  const attachments = await client.$executeRaw`
    update "Attachment"
    set "entityType" = case "entityType"
      when 'TUTOR' then 'CUSTOMER'::"AttachmentEntityType"
      when 'PET' then 'SUBJECT'::"AttachmentEntityType"
      when 'APPOINTMENT' then 'BOOKING'::"AttachmentEntityType"
      when 'CLINICAL_RECORD' then 'SUBJECT_RECORD'::"AttachmentEntityType"
      else "entityType"
    end
    where "entityType" in ('TUTOR', 'PET', 'APPOINTMENT', 'CLINICAL_RECORD')
  `;

  const generatedDocuments = await client.$executeRaw`
    update "GeneratedDocument"
    set "entityType" = case "entityType"
      when 'TUTOR' then 'CUSTOMER'::"DocumentEntityType"
      when 'PET' then 'SUBJECT'::"DocumentEntityType"
      when 'APPOINTMENT' then 'BOOKING'::"DocumentEntityType"
      when 'CLINICAL_RECORD' then 'SUBJECT_RECORD'::"DocumentEntityType"
      else "entityType"
    end
    where "entityType" in ('TUTOR', 'PET', 'APPOINTMENT', 'CLINICAL_RECORD')
  `;

  const generatedDocumentRelations = await client.$executeRaw`
    update "GeneratedDocument"
    set "relatedEntityType" = case "relatedEntityType"
      when 'TUTOR' then 'CUSTOMER'::"DocumentEntityType"
      when 'PET' then 'SUBJECT'::"DocumentEntityType"
      when 'APPOINTMENT' then 'BOOKING'::"DocumentEntityType"
      when 'CLINICAL_RECORD' then 'SUBJECT_RECORD'::"DocumentEntityType"
      else "relatedEntityType"
    end
    where "relatedEntityType" in ('TUTOR', 'PET', 'APPOINTMENT', 'CLINICAL_RECORD')
  `;

  const activityLogs = await client.$executeRaw`
    update "ActivityLog"
    set "entityType" = case "entityType"
      when 'TUTOR' then 'CUSTOMER'::"ActivityLogEntityType"
      when 'PET' then 'SUBJECT'::"ActivityLogEntityType"
      when 'APPOINTMENT' then 'BOOKING'::"ActivityLogEntityType"
      when 'CLINICAL_RECORD' then 'SUBJECT_RECORD'::"ActivityLogEntityType"
      else "entityType"
    end
    where "entityType" in ('TUTOR', 'PET', 'APPOINTMENT', 'CLINICAL_RECORD')
  `;

  return [
    { table: 'CustomFieldDefinition', updatedRows: customFieldDefinitions },
    { table: 'CustomFieldValue', updatedRows: customFieldValues },
    { table: 'Attachment', updatedRows: attachments },
    { table: 'GeneratedDocument.entityType', updatedRows: generatedDocuments },
    {
      table: 'GeneratedDocument.relatedEntityType',
      updatedRows: generatedDocumentRelations,
    },
    { table: 'ActivityLog', updatedRows: activityLogs },
  ];
}

async function main(): Promise<void> {
  if (apply && args.has('--dry-run')) {
    throw new Error('Usa solo --dry-run o --apply, no ambos.');
  }

  console.log('LiteCore enum controlled backfill');
  console.log(`Mode: ${dryRun ? 'dry-run' : 'apply'}`);
  console.log(
    `Database URL: ${process.env.DATABASE_URL?.replace(/:[^:@/]+@/, ':***@') ?? 'not set'}`,
  );

  const before = await getLegacySummary(prisma);
  printSection('Conteos legacy antes');
  console.table(before);

  printSection('Preflight bloqueante');
  const collisions = await findBlockingCollisions(prisma);
  for (const collision of collisions) {
    printRows(collision.name, collision.rows);
  }
  assertNoCollisions(collisions);

  const detailedBefore = await getDetailedCounts(prisma);
  printRows('Conteos detallados antes', detailedBefore);

  if (dryRun) {
    printSection('Dry-run');
    console.log('No se aplicaron cambios. Usa --apply para ejecutar el backfill.');
    return;
  }

  const result = await prisma.$transaction(
    async (tx) => {
      const transactionalCollisions = await findBlockingCollisions(tx);
      assertNoCollisions(transactionalCollisions);
      const updates = await runUpdates(tx);
      const after = await getLegacySummary(tx);
      const detailedAfter = await getDetailedCounts(tx);
      return { updates, after, detailedAfter };
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );

  printSection('Filas actualizadas');
  console.table(result.updates);

  printSection('Conteos legacy despues');
  console.table(result.after);

  printRows('Conteos detallados despues', result.detailedAfter);
  console.log('\nBackfill aplicado. Snapshots, acciones historicas y SystemEvent no fueron tocados.');
}

void main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
