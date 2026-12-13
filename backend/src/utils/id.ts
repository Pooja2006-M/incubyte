import { randomUUID } from 'crypto';

/** Generates a collision-resistant identifier for new database rows. */
export function generateId(): string {
  return randomUUID();
}
