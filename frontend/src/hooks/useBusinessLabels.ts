import { useQuery } from '@tanstack/react-query';
import { getBusinessSettings, type BusinessSettings } from '../api/vetlite-api';
import { useAuth } from '../auth/AuthContext';
import {
  legacyLabelsFromLiteCore,
  legacyPluralsFromLiteCore,
  resolveLiteCoreLabels,
} from '../config/presets';

type BusinessLabelKey = keyof BusinessSettings['labels'];

export const fallbackBusinessLabels: BusinessSettings['labels'] = {
  appointment: 'Cita',
  clinicalRecord: 'Ficha clinica',
  pet: 'Mascota',
  reminder: 'Recordatorio',
  service: 'Servicio',
  tutor: 'Tutor',
};

export function useBusinessLabels() {
  const auth = useAuth();
  const token = auth.session?.accessToken;

  const settingsQuery = useQuery({
    enabled: Boolean(token),
    queryFn: () => getBusinessSettings(token!),
    queryKey: ['business-settings', token],
  });

  const coreLabels = resolveLiteCoreLabels(settingsQuery.data);
  const labels = settingsQuery.data?.labels ?? legacyLabelsFromLiteCore(coreLabels);

  return {
    coreLabels,
    labels,
    plurals: settingsQuery.data?.resolvedLabels
      ? legacyPluralsFromLiteCore(settingsQuery.data.resolvedLabels)
      : pluralizeLabels(labels),
    settingsQuery,
  };
}

export function lowerLabel(label: string) {
  return label.toLocaleLowerCase('es-CL');
}

function pluralizeLabels(labels: BusinessSettings['labels']) {
  return Object.fromEntries(
    (Object.keys(labels) as BusinessLabelKey[]).map((key) => [
      key,
      pluralizePhrase(labels[key]),
    ]),
  ) as BusinessSettings['labels'];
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
