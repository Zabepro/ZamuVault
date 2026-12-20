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

export interface PinAttemptGuard {
  /** Milliseconds until PIN entry is allowed again; 0 when it is allowed now. */
  lockedFor(): number;
  /** Counts a wrong PIN. Returns true when this attempt started the lock. */
  recordFailure(): boolean;
  recordSuccess(): void;
}

/**
 * Slows down guessing: after `maxAttempts` wrong PINs in a row, no PIN is checked for `lockMs`.
 * A correct PIN clears the count. Kept in memory: the lock ends when the app is closed, and
 * closing ZamuVault on a shared computer is itself visible to the owner.
 */
export function createPinAttemptGuard({
  maxAttempts = 5,
  lockMs = 5 * 60_000,
  now = Date.now,
}: { maxAttempts?: number; lockMs?: number; now?: () => number } = {}): PinAttemptGuard {
  let failures = 0;
  let lockedUntil = 0;
  return {
    lockedFor() {
      const remaining = lockedUntil - now();
      if (remaining > 0) return remaining;
      if (lockedUntil !== 0) {
        lockedUntil = 0;
        failures = 0;
      }
      return 0;
    },
    recordFailure() {
      failures += 1;
      if (failures < maxAttempts) return false;
      lockedUntil = now() + lockMs;
      return true;
    },
    recordSuccess() {
      failures = 0;
      lockedUntil = 0;
    },
  };
}
