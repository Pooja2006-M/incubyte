/**
 * Detects SQLite unique-constraint violations so services can translate them
 * into meaningful domain errors (e.g. duplicate event code or email).
 */
export function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof (error as { code: unknown }).code === 'string' &&
    (error as { code: string }).code.startsWith('SQLITE_CONSTRAINT')
  );
}
