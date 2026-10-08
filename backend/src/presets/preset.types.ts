export type PresetId = 'VET';

export type PresetLabelKey =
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

export type PresetLabel = {
  plural: string;
  singular: string;
};

export type PresetDefinition = {
  id: PresetId;
  labels: Record<PresetLabelKey, PresetLabel>;
  version: 1;
};
