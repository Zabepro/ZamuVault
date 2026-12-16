/** Shared vocabulary for the in-app updater, used by the Electron main process and the interface. */

export type UpdatePhase =
  | 'idle'
  | 'checking'
  | 'upToDate'
  | 'available'
  | 'downloading'
  | 'verifying'
  | 'ready'
  | 'installing'
  | 'error';

export type UpdateErrorCode =
  | 'feedMissing'
  | 'offline'
  | 'invalidManifest'
  | 'downloadFailed'
  | 'checksumMismatch'
  | 'installFailed'
  | 'notSupported';

export interface UpdateNotes {
  sw: string[];
  en: string[];
}

export interface UpdateSnapshot {
  phase: UpdatePhase;
  currentVersion: string;
  latestVersion: string | null;
  releasedAt: string | null;
  notes: UpdateNotes;
  mandatory: boolean;
  sizeBytes: number;
  downloadedBytes: number;
  /** 0 to 1, so the interface can draw a progress bar without knowing the file size. */
  progress: number;
  checkedAt: string | null;
  errorCode: UpdateErrorCode | null;
  errorDetail: string | null;
}

/** What the desktop bridge returns: the snapshot plus how this copy of ZamuVault is maintained. */
export interface DesktopUpdateStatus extends UpdateSnapshot {
  managedByStore: boolean;
  /** True for the launch the installer started after an update, so the interface can confirm it. */
  justUpdated: boolean;
}
