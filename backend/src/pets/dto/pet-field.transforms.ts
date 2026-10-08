export function trimRequiredString(value: unknown): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

export function optionalTrimmedString(value: unknown): unknown {
  if (typeof value !== 'string') {
    return value;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function optionalDateValue(value: unknown): unknown {
  if (value === undefined || value === null) {
    return value;
  }

  if (typeof value === 'string') {
    const trimmed = value.trim();

    if (trimmed.length === 0) {
      return null;
    }

    return new Date(trimmed);
  }

  if (value instanceof Date || typeof value === 'number') {
    return new Date(value);
  }

  return value;
}

export function optionalNumberValue(value: unknown): unknown {
  if (value === undefined || value === null) {
    return value;
  }

  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed.length > 0 ? Number(trimmed) : null;
  }

  return value;
}

export function optionalEnumString(value: unknown): unknown {
  if (value === undefined || value === null) {
    return undefined;
  }

  if (typeof value !== 'string') {
    return value;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed.toUpperCase() : undefined;
}
