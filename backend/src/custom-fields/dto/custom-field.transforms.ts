export function trimRequiredString(value: unknown): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

export function optionalTrimmedString(value: unknown): unknown {
  if (value === undefined || value === null) {
    return value;
  }

  if (typeof value !== 'string') {
    return value;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function enumString(value: unknown): unknown {
  return typeof value === 'string' ? value.trim().toUpperCase() : value;
}

export function optionalEnumString(value: unknown): unknown {
  if (value === undefined || value === null) {
    return value;
  }

  return enumString(value);
}

export function optionalBooleanValue(value: unknown): unknown {
  if (value === undefined || value === null) {
    return value;
  }

  if (typeof value !== 'string') {
    return value;
  }

  const normalized = value.trim().toLowerCase();

  if (normalized === '') {
    return undefined;
  }

  if (normalized === 'true' || normalized === '1') {
    return true;
  }

  if (normalized === 'false' || normalized === '0') {
    return false;
  }

  return value;
}

export function optionalIntegerValue(value: unknown): unknown {
  if (value === undefined || value === null) {
    return value;
  }

  if (typeof value !== 'string') {
    return value;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? Number(trimmed) : undefined;
}

export function optionalStringArray(value: unknown): unknown {
  if (value === undefined || value === null || !Array.isArray(value)) {
    return value;
  }

  return value.map((item) =>
    typeof item === 'string' ? item.trim() : item,
  );
}
