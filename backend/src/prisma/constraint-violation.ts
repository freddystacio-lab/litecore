// Detects a named PostgreSQL CHECK / EXCLUDE constraint failure in a Prisma error.
// Prisma has no dedicated error code for these: depending on the query engine path
// the name shows up in the message or in `meta`, so both are inspected.
export function isConstraintViolation(error: unknown, constraint: string): boolean {
  if (!error || typeof error !== 'object') return false;
  const { message, meta } = error as { message?: unknown; meta?: unknown };
  if (typeof message === 'string' && message.includes(constraint)) return true;
  try {
    return meta !== undefined && JSON.stringify(meta).includes(constraint);
  } catch {
    return false;
  }
}
