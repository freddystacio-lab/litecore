export function trimRequiredString(value: unknown): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

export function trimOptionalString(value: unknown): unknown {
  if (value === undefined || value === null) {
    return undefined;
  }

  if (typeof value !== 'string') {
    return value;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export function normalizeRequiredEmail(value: unknown): unknown {
  return typeof value === 'string' ? value.trim().toLowerCase() : value;
}

export function normalizeOptionalEmail(value: unknown): unknown {
  const trimmed = trimOptionalString(value);
  return typeof trimmed === 'string' ? trimmed.toLowerCase() : trimmed;
}
