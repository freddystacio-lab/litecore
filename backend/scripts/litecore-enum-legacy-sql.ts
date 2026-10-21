import { Prisma } from '@prisma/client';

// Los valores legacy ya no existen en los enums de Prisma. Estas consultas
// comparan como texto para funcionar antes y despues de la migracion
// 20261021120000_drop_legacy_entity_type_values.

type RawClient = Pick<Prisma.TransactionClient, '$queryRaw'>;

export type TextCountRow = {
  key: string | null;
  count: number | bigint;
};

export const legacyEntityTypeColumns = [
  { label: 'CustomFieldDefinition', table: 'CustomFieldDefinition', column: 'entityType' },
  { label: 'CustomFieldValue', table: 'CustomFieldValue', column: 'entityType' },
  { label: 'Attachment', table: 'Attachment', column: 'entityType' },
  { label: 'GeneratedDocument.entityType', table: 'GeneratedDocument', column: 'entityType' },
  { label: 'GeneratedDocument.relatedEntityType', table: 'GeneratedDocument', column: 'relatedEntityType' },
  { label: 'ActivityLog', table: 'ActivityLog', column: 'entityType' },
] as const;

type TableName = (typeof legacyEntityTypeColumns)[number]['table'];
type ColumnName = (typeof legacyEntityTypeColumns)[number]['column'];

export function countByText(
  client: RawClient,
  table: TableName,
  column: ColumnName,
): Promise<TextCountRow[]> {
  return client.$queryRaw<TextCountRow[]>`
    select ${Prisma.raw(`"${column}"::text`)} as key, count(*) as count
    from ${Prisma.raw(`"${table}"`)}
    group by 1
    order by 1 nulls first
  `;
}

export async function countLegacy(
  client: RawClient,
  table: TableName,
  column: ColumnName,
): Promise<number> {
  const [row] = await client.$queryRaw<Array<{ count: number | bigint }>>`
    select count(*) as count
    from ${Prisma.raw(`"${table}"`)}
    where ${Prisma.raw(`"${column}"::text`)} in ('TUTOR', 'PET', 'APPOINTMENT', 'CLINICAL_RECORD')
  `;
  return Number(row?.count ?? 0);
}

export async function getLegacySummary(
  client: RawClient,
): Promise<Array<{ table: string; legacyRows: number }>> {
  return Promise.all(
    legacyEntityTypeColumns.map(async ({ label, table, column }) => ({
      table: label,
      legacyRows: await countLegacy(client, table, column),
    })),
  );
}
