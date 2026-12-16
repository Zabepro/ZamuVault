import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import type { OwnerPinRecord } from './localConfig';

/** The owner PIN is 4 to 8 digits. */
export function isValidPin(pin: unknown): pin is string {
  return typeof pin === 'string' && /^\d{4,8}$/.test(pin);
}

/** Salted scrypt hash, stored in config.json instead of the PIN. */
export function hashOwnerPin(pin: string): OwnerPinRecord {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(pin, salt, 32).toString('hex');
  return { salt, hash };
}

export function verifyOwnerPin(pin: unknown, record: OwnerPinRecord | null | undefined): boolean {
  if (!record || !isValidPin(pin)) return false;
  const expected = Buffer.from(record.hash, 'hex');
  const candidate = scryptSync(pin, record.salt, expected.length || 32);
  return expected.length === candidate.length && timingSafeEqual(expected, candidate);
}
