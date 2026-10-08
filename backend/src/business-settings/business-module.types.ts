export const businessModuleKeys = [
  'agenda',
  'customFields',
  'documents',
  'quotes',
  'sales',
] as const;

export type BusinessModuleKey = (typeof businessModuleKeys)[number];

export const businessModuleFields: Record<
  BusinessModuleKey,
  | 'agendaModuleEnabled'
  | 'customFieldsModuleEnabled'
  | 'documentsModuleEnabled'
  | 'quotesModuleEnabled'
  | 'salesModuleEnabled'
> = {
  agenda: 'agendaModuleEnabled',
  customFields: 'customFieldsModuleEnabled',
  documents: 'documentsModuleEnabled',
  quotes: 'quotesModuleEnabled',
  sales: 'salesModuleEnabled',
};

export const businessModuleDefaults: Record<BusinessModuleKey, boolean> = {
  agenda: true,
  customFields: false,
  documents: false,
  quotes: true,
  sales: true,
};
