import {
  DocumentEntityType,
  DocumentTemplateType,
  Prisma,
} from '@prisma/client';

export enum DocumentSectionKind {
  FIELD = 'FIELD',
  TEXT = 'TEXT',
  LIST = 'LIST',
}

export type DocumentTemplateSection = {
  kind: DocumentSectionKind;
  label: string;
  variable: string;
};

export type DocumentTemplateDefinition = {
  version: 1;
  title: string;
  showBusinessHeader: boolean;
  sections: DocumentTemplateSection[];
};

const commonVariables = [
  'business.name',
  'business.contact',
  'document.date',
  'professional.name',
] as const;

export const DOCUMENT_VARIABLE_ALLOWLIST: Record<
  DocumentTemplateType,
  readonly string[]
> = {
  [DocumentTemplateType.PRESCRIPTION]: [
    ...commonVariables,
    'pet.name',
    'pet.species',
    'pet.breed',
    'tutor.fullName',
    'tutor.phone',
    'tutor.email',
    'prescription.items',
    'prescription.observations',
    'clinicalRecord.title',
  ],
  [DocumentTemplateType.CONSENT]: commonVariables,
  [DocumentTemplateType.REPORT]: commonVariables,
  [DocumentTemplateType.INSTRUCTIONS]: commonVariables,
  [DocumentTemplateType.OTHER]: commonVariables,
};

export type PrescriptionItemSnapshot = {
  name: string;
  dosage: string | null;
  frequency: string | null;
  duration: string | null;
  instructions: string | null;
};

export type PrescriptionDocumentSnapshot = {
  schemaVersion: 1;
  template: {
    id: string;
    name: string;
    type: DocumentTemplateType;
    definition: DocumentTemplateDefinition;
    backgroundAttachmentId: string | null;
  };
  subject: {
    entityType: DocumentEntityType;
    entityId: string;
    relatedEntityType: DocumentEntityType | null;
    relatedEntityId: string | null;
  };
  business: {
    name: string;
    contact: string | null;
    timeZone: string;
    primaryColor: string | null;
    secondaryColor: string | null;
    logoUrl: string | null;
  };
  professional: {
    id: string;
    name: string;
  };
  issuedAt: string;
  pet: {
    id: string;
    name: string;
    species: string;
    breed: string | null;
  };
  tutor: {
    id: string;
    fullName: string;
    phone: string;
    email: string | null;
  };
  prescription: {
    items: PrescriptionItemSnapshot[];
    observations: string | null;
  };
  clinicalRecord: {
    id: string;
    title: string;
  } | null;
};

export type QuoteDocumentItemSnapshot = {
  description: string;
  itemType: string;
  lineTotalCents: number;
  productBarcodeSnapshot: string | null;
  productInternalCodeSnapshot: string | null;
  productNameSnapshot: string | null;
  productUnitOfMeasureSnapshot: string | null;
  quantity: string;
  sortOrder: number;
  unitPriceCents: number;
};

export type QuoteDocumentSnapshot = {
  schemaVersion: 1;
  subject: {
    entityType: DocumentEntityType;
    entityId: string;
    relatedEntityType: DocumentEntityType | null;
    relatedEntityId: string | null;
  };
  business: {
    name: string;
    contact: string | null;
    timeZone: string;
    primaryColor: string | null;
    secondaryColor: string | null;
    logoUrl: string | null;
  };
  generatedBy: {
    id: string;
    name: string;
  };
  generatedAt: string;
  quote: {
    id: string;
    number: string;
    status: string;
    creationMode: string;
    issuedAt: string;
    validUntil: string | null;
    customerNameSnapshot: string | null;
    customerPhoneSnapshot: string | null;
    customerEmailSnapshot: string | null;
    subjectNameSnapshot: string | null;
    professionalNameSnapshot: string;
    currencyCode: string;
    subtotalCents: number;
    discountCents: number;
    totalCents: number;
    notes: string | null;
    terms: string | null;
    items: QuoteDocumentItemSnapshot[];
  };
  legend: string;
};

export function toJsonInput(value: unknown): Prisma.InputJsonValue {
  return value as Prisma.InputJsonValue;
}
