import type { BusinessSettings } from '../api/vetlite-api';

export type LiteCoreLabelKey =
  | 'booking'
  | 'customer'
  | 'product'
  | 'quote'
  | 'reminder'
  | 'sale'
  | 'service'
  | 'settings'
  | 'subject'
  | 'subjectRecord'
  | 'team'
  | 'workSession';

export type LiteCoreLabel = {
  plural: string;
  singular: string;
};

export type LiteCoreLabels = Record<LiteCoreLabelKey, LiteCoreLabel>;

export type LiteCorePreset = {
  id: 'VET';
  labels: LiteCoreLabels;
  version: 1;
};

export const vetPreset: LiteCorePreset = {
  id: 'VET',
  version: 1,
  labels: {
    booking: {
      singular: 'Cita',
      plural: 'Citas',
    },
    customer: {
      singular: 'Tutor',
      plural: 'Tutores',
    },
    product: {
      singular: 'Producto',
      plural: 'Productos',
    },
    quote: {
      singular: 'Cotizacion',
      plural: 'Cotizaciones',
    },
    reminder: {
      singular: 'Recordatorio',
      plural: 'Recordatorios',
    },
    sale: {
      singular: 'Venta',
      plural: 'Ventas',
    },
    service: {
      singular: 'Servicio',
      plural: 'Servicios',
    },
    settings: {
      singular: 'Configuracion',
      plural: 'Configuracion',
    },
    subject: {
      singular: 'Mascota',
      plural: 'Mascotas',
    },
    subjectRecord: {
      singular: 'Ficha clinica',
      plural: 'Fichas clinicas',
    },
    team: {
      singular: 'Equipo',
      plural: 'Equipo',
    },
    workSession: {
      singular: 'Atencion',
      plural: 'Atenciones',
    },
  },
};

export function resolveLiteCoreLabels(
  settings?: BusinessSettings,
): LiteCoreLabels {
  if (settings?.resolvedLabels) {
    return settings.resolvedLabels;
  }

  const labels = settings?.labels;

  return {
    ...vetPreset.labels,
    booking: overrideSingular(vetPreset.labels.booking, labels?.appointment),
    customer: overrideSingular(vetPreset.labels.customer, labels?.tutor),
    reminder: overrideSingular(vetPreset.labels.reminder, labels?.reminder),
    service: overrideSingular(vetPreset.labels.service, labels?.service),
    subject: overrideSingular(vetPreset.labels.subject, labels?.pet),
    subjectRecord: overrideSingular(
      vetPreset.labels.subjectRecord,
      labels?.clinicalRecord,
    ),
  };
}

export function legacyLabelsFromLiteCore(
  labels: LiteCoreLabels,
): BusinessSettings['labels'] {
  return {
    appointment: labels.booking.singular,
    clinicalRecord: labels.subjectRecord.singular,
    pet: labels.subject.singular,
    reminder: labels.reminder.singular,
    service: labels.service.singular,
    tutor: labels.customer.singular,
  };
}

export function legacyPluralsFromLiteCore(
  labels: LiteCoreLabels,
): BusinessSettings['labels'] {
  return {
    appointment: labels.booking.plural,
    clinicalRecord: labels.subjectRecord.plural,
    pet: labels.subject.plural,
    reminder: labels.reminder.plural,
    service: labels.service.plural,
    tutor: labels.customer.plural,
  };
}

function overrideSingular(label: LiteCoreLabel, singular?: string) {
  return singular ? { ...label, plural: pluralizePhrase(singular), singular } : label;
}

function pluralizePhrase(value: string) {
  return value
    .trim()
    .split(/\s+/)
    .map((word) => pluralizeWord(word))
    .join(' ');
}

function pluralizeWord(word: string) {
  const lowerWord = word.toLocaleLowerCase('es-CL');

  if (lowerWord.endsWith('s') || lowerWord.endsWith('x')) {
    return word;
  }

  if (lowerWord.endsWith('z')) {
    return `${word.slice(0, -1)}ces`;
  }

  if (/[aeiou]$/i.test(word)) {
    return `${word}s`;
  }

  return `${word}es`;
}
