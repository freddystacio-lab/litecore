import { ProductUnitOfMeasure, QuoteStatus } from '@prisma/client';

// Spanish labels for values printed in documents. Keep in sync with the
// frontend labels in QuotesPage.tsx (quoteStatusLabels, productUnitLabels).
export const quoteStatusLabels: Record<QuoteStatus, string> = {
  ACCEPTED: 'Aceptada',
  CANCELLED: 'Cancelada',
  CONVERTED: 'Convertida',
  DRAFT: 'Borrador',
  EXPIRED: 'Vencida',
  REJECTED: 'Rechazada',
  SENT: 'Enviada',
};

export const productUnitLabels: Record<ProductUnitOfMeasure, string> = {
  BOX: 'Caja',
  DOSE: 'Dosis',
  G: 'Gramo',
  KG: 'Kilo',
  L: 'Litro',
  ML: 'Mililitro',
  OTHER: 'Otra',
  PACKAGE: 'Paquete',
  UNIT: 'Unidad',
};

// Unknown values (old snapshots) are printed as-is rather than hidden.
export function labelFor<T extends string>(
  labels: Record<T, string>,
  value: string,
): string {
  return (labels as Record<string, string>)[value] ?? value;
}
