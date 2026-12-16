import path from 'node:path';
import { computeShiftCounts, formatBytes, type ShiftFileCounts } from '../shared/format';
import type { IdleStatus, ProtectionConfig } from '../shared/types';

export { computeShiftCounts, formatBytes, type ShiftFileCounts };

export const IDLE_COUNT_GRACE_SECONDS = 3;

/**
 * Ensures the idle countdown remains paused while cursor/keyboard activity is ongoing,
 * and only begins counting after a brief period of complete stillness.
 */
export function computeEffectiveIdleWithGrace(
  rawIdleSeconds: number,
  graceSeconds = IDLE_COUNT_GRACE_SECONDS
): number {
  const safeRaw = Math.max(0, Math.floor(rawIdleSeconds));
  if (safeRaw < graceSeconds) return 0;
  return safeRaw - graceSeconds;
}

export function evaluateIdleState(
  idleSeconds: number,
  config: ProtectionConfig,
  alreadyLocked: boolean,
  source: 'windows-input' | 'session-activity' = 'session-activity'
): IdleStatus {
  const safeIdle = Math.max(0, Math.floor(idleSeconds));
  const timeoutSeconds = Math.max(60, config.idleTimeoutMinutes * 60);
  const warningDuration = Math.min(timeoutSeconds - 5, Math.max(5, config.warningSeconds));
  const warningThresholdSeconds = Math.max(0, timeoutSeconds - warningDuration);

  if (alreadyLocked) {
    return {
      idleSeconds: safeIdle,
      timeoutSeconds,
      warningThresholdSeconds,
      warningTotalSeconds: warningDuration,
      phase: 'locked',
      secondsUntilLock: 0,
      isCounting: false,
      source,
    };
  }

  if (!config.enabled) {
    return {
      idleSeconds: safeIdle,
      timeoutSeconds,
      warningThresholdSeconds,
      warningTotalSeconds: warningDuration,
      phase: 'active',
      secondsUntilLock: timeoutSeconds,
      isCounting: false,
      source,
    };
  }

  const secondsUntilLock = Math.max(0, timeoutSeconds - safeIdle);
  const isCounting = safeIdle > 0;

  if (safeIdle >= timeoutSeconds) {
    return {
      idleSeconds: safeIdle,
      timeoutSeconds,
      warningThresholdSeconds,
      warningTotalSeconds: warningDuration,
      phase: 'locked',
      secondsUntilLock: 0,
      isCounting: true,
      source,
    };
  }

  if (safeIdle >= warningThresholdSeconds) {
    return {
      idleSeconds: safeIdle,
      timeoutSeconds,
      warningThresholdSeconds,
      warningTotalSeconds: warningDuration,
      phase: 'warning',
      secondsUntilLock,
      isCounting: true,
      source,
    };
  }

  return {
    idleSeconds: safeIdle,
    timeoutSeconds,
    warningThresholdSeconds,
    warningTotalSeconds: warningDuration,
    phase: 'active',
    secondsUntilLock,
    isCounting,
    source,
  };
}

export type NotificationEventSource =
  | 'external-fs'
  | 'external-os-app'
  | 'external-browser'
  | 'user-ui-action';

/**
 * Notifications must only fire for genuine external PC/OS detections (downloads, installs,
 * or background browser logins), never as feedback for in-app clicks or manual tests.
 */
export function shouldEmitNotification(
  source: NotificationEventSource,
  isTrusted = false
): boolean {
  if (isTrusted) return false;
  return source === 'external-fs' || source === 'external-os-app' || source === 'external-browser';
}

export function sanitizeFolderLabel(label: string | undefined, folderPath: string): string {
  const trimmed = (label || '').trim();
  if (trimmed) return trimmed.slice(0, 48);
  const base = path.basename(path.resolve(folderPath));
  return base || folderPath;
}
