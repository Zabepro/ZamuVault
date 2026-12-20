/**
 * Shared vocabulary for app updates, used by the Electron main process and the interface.
 *
 * ZamuVault is distributed through the Microsoft Store only. Updates are still started and followed
 * inside the app: the main process asks the Store (Windows.Services.Store) through a small helper,
 * the Store downloads the Microsoft-signed package and Windows installs it. The Store therefore always
 * knows which version is installed.
 */

export type UpdatePhase =
  | 'idle'
  | 'checking'
  | 'upToDate'
  | 'available'
  | 'downloading'
  | 'installing'
  | 'restarting'
  | 'error';

export type UpdateErrorCode = 'offline' | 'store' | 'canceled' | 'installFailed' | 'notSupported';

export interface UpdateSnapshot {
  phase: UpdatePhase;
  currentVersion: string;
  /** Version offered by the Store, when one is available. */
  latestVersion: string | null;
  mandatory: boolean;
  /** 0 to 1. The Store reports 0–0.8 while downloading and 0.8–1 while installing. */
  progress: number;
  checkedAt: string | null;
  errorCode: UpdateErrorCode | null;
}

/** What the desktop bridge returns. */
export interface DesktopUpdateStatus extends UpdateSnapshot {
  /** False outside a Microsoft Store install (development runs): only the version is shown. */
  supported: boolean;
  /** Set on the first launch after an update, so the interface can show what is new. */
  updatedFrom: string | null;
}

/** The Store reports one number for the whole operation; this splits it into the two visible steps. */
export function updateStep(progress: number): { step: 'download' | 'install'; percent: number } {
  const value = Math.min(1, Math.max(0, Number.isFinite(progress) ? progress : 0));
  if (value < 0.8) return { step: 'download', percent: Math.round((value / 0.8) * 100) };
  return { step: 'install', percent: Math.round(((value - 0.8) / 0.2) * 100) };
}
