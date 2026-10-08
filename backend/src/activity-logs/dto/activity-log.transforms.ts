export function enumString(value: unknown): unknown {
  return typeof value === 'string' ? value.trim().toUpperCase() : value;
}

