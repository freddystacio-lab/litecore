import { PrismaClient } from '@prisma/client';

// Read-only check for migration 20261020120000_add_money_integrity_and_agenda_guards.
// Lists rows that would make the new CHECK / EXCLUDE constraints fail.
// Exits with code 1 when any violation is found.

type Violation = { id: string };

type Check = {
  constraint: string;
  query: () => Promise<Violation[]>;
};

const prisma = new PrismaClient();

const checks: Check[] = [
  {
    constraint: 'Appointment_time_range_check',
    query: () => prisma.$queryRaw`
      select id from "Appointment" where not ("endAt" > "startAt")`,
  },
  {
    constraint: 'Appointment_pet_no_overlap',
    query: () => prisma.$queryRaw`
      select distinct a.id
      from "Appointment" a
      join "Appointment" b
        on b."petId" = a."petId"
        and b.id <> a.id
        and b."startAt" < a."endAt"
        and b."endAt" > a."startAt"
      where a.status not in ('CANCELLED', 'NO_SHOW')
        and b.status not in ('CANCELLED', 'NO_SHOW')`,
  },
  {
    constraint: 'Sale_amounts_non_negative_check',
    query: () => prisma.$queryRaw`
      select id from "Sale"
      where not ("subtotalCents" >= 0 and "discountCents" >= 0 and "totalCents" >= 0)`,
  },
  {
    constraint: 'Sale_total_consistency_check',
    query: () => prisma.$queryRaw`
      select id from "Sale" where "totalCents" <> "subtotalCents" - "discountCents"`,
  },
  {
    constraint: 'Sale_confirmation_fields_check',
    query: () => prisma.$queryRaw`
      select id from "Sale" where ("confirmedAt" is null) <> ("confirmedById" is null)`,
  },
  {
    constraint: 'Sale_confirmed_status_check',
    query: () => prisma.$queryRaw`
      select id from "Sale" where status = 'CONFIRMED' and "confirmedAt" is null`,
  },
  {
    constraint: 'Sale_cancellation_fields_check',
    query: () => prisma.$queryRaw`
      select id from "Sale"
      where not (
        (status = 'CANCELLED' and "cancelledAt" is not null and "cancelledById" is not null and "cancellationReason" is not null)
        or (status <> 'CANCELLED' and "cancelledAt" is null and "cancelledById" is null and "cancellationReason" is null)
      )`,
  },
  {
    constraint: 'Sale_void_fields_check',
    query: () => prisma.$queryRaw`
      select id from "Sale"
      where not (
        (status = 'VOIDED' and "voidedAt" is not null and "voidedById" is not null and "voidReason" is not null)
        or (status <> 'VOIDED' and "voidedAt" is null and "voidedById" is null and "voidReason" is null)
      )`,
  },
  {
    constraint: 'Sale_source_consistency_check',
    query: () => prisma.$queryRaw`
      select id from "Sale"
      where not coalesce(
        ("sourceType" = 'DIRECT' and "sourceId" is null and "quoteId" is null and "workSessionId" is null)
        or ("sourceType" = 'QUOTE' and "quoteId" is not null and "sourceId" = "quoteId")
        or ("sourceType" = 'WORK_SESSION' and "workSessionId" is not null and "sourceId" = "workSessionId" and "quoteId" is null),
        false
      )`,
  },
  {
    constraint: 'SaleItem_quantity_positive_check',
    query: () => prisma.$queryRaw`
      select id from "SaleItem" where not (quantity > 0)`,
  },
  {
    constraint: 'SaleItem_amounts_non_negative_check',
    query: () => prisma.$queryRaw`
      select id from "SaleItem" where not ("unitPriceCents" >= 0 and "lineTotalCents" >= 0)`,
  },
  {
    constraint: 'SaleItem_service_type_check',
    query: () => prisma.$queryRaw`
      select id from "SaleItem"
      where not (
        ("itemType" = 'SERVICE' and "serviceId" is not null)
        or ("itemType" in ('MANUAL', 'PRODUCT') and "serviceId" is null)
      )`,
  },
  {
    constraint: 'Payment_amount_positive_check',
    query: () => prisma.$queryRaw`
      select id from "Payment" where not ("amountCents" > 0)`,
  },
  {
    constraint: 'Payment_void_fields_check',
    query: () => prisma.$queryRaw`
      select id from "Payment"
      where not (
        ("voidedAt" is null and "voidedById" is null and "voidReason" is null)
        or ("voidedAt" is not null and "voidedById" is not null and "voidReason" is not null)
      )`,
  },
  {
    constraint: 'CashSession_opening_float_non_negative_check',
    query: () => prisma.$queryRaw`
      select id from "CashSession" where not ("openingFloatCents" >= 0)`,
  },
  {
    constraint: 'CashSession_closing_fields_check',
    query: () => prisma.$queryRaw`
      select id from "CashSession"
      where not coalesce(
        (status = 'OPEN' and "closedAt" is null and "closedById" is null
          and "expectedCashCents" is null and "countedCashCents" is null and "differenceCents" is null)
        or (status = 'CLOSED' and "closedAt" is not null and "closedById" is not null
          and "expectedCashCents" is not null and "countedCashCents" is not null and "differenceCents" is not null
          and "countedCashCents" >= 0
          and "differenceCents" = "countedCashCents" - "expectedCashCents"
          and "closedAt" >= "openedAt"),
        false
      )`,
  },
  {
    constraint: 'CashMovement_amount_positive_check',
    query: () => prisma.$queryRaw`
      select id from "CashMovement" where not ("amountCents" > 0)`,
  },
  {
    constraint: 'CashMovement_void_fields_check',
    query: () => prisma.$queryRaw`
      select id from "CashMovement"
      where not (
        ("voidedAt" is null and "voidedById" is null and "voidReason" is null)
        or ("voidedAt" is not null and "voidedById" is not null and "voidReason" is not null)
      )`,
  },
];

async function main(): Promise<void> {
  console.log('Integrity constraints preflight (read-only).');
  let violations = 0;

  for (const check of checks) {
    const rows = await check.query();
    violations += rows.length;
    const sample = rows.slice(0, 5).map((row) => row.id).join(', ');
    console.log(
      `${rows.length === 0 ? 'OK  ' : 'FAIL'} ${check.constraint}: ${rows.length}${sample ? ` (${sample}${rows.length > 5 ? ', ...' : ''})` : ''}`,
    );
  }

  if (violations > 0) {
    console.log(`\n${violations} row(s) would block the migration. Fix or review them before applying it.`);
    process.exitCode = 1;
    return;
  }

  console.log('\nNo violations: the migration can be applied to this database.');
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
