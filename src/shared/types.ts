export type Language = 'sw' | 'en';

export type ThemeMode = 'system' | 'light' | 'dark';

export type NavSection = 'overview' | 'files' | 'apps' | 'browsers' | 'reports' | 'settings';

export type FileReviewStatus = 'pending' | 'kept' | 'deleted';

export interface DetectedFile {
  id: string;
  name: string;
  path: string;
  folderId: string;
  folderLabel: string;
  sizeBytes: number;
  detectedAt: string;
  modifiedAt: string;
  status: FileReviewStatus;
  reviewedAt?: string;
}

export type AppInstallType = 'MSI' | 'MSIX' | 'EXE' | 'Extension' | 'Desktop App';
export type AppReviewStatus = 'pending' | 'trusted' | 'removed';

export interface DetectedApp {
  id: string;
  name: string;
  appType: AppInstallType;
  installPath: string;
  publisher: string;
  detectedAt: string;
  status: AppReviewStatus;
  source: 'windows-registry' | 'windows-appx' | 'installer-file';
  linkedFileId?: string;
  reviewedAt?: string;
}

export type BrowserKind = 'chrome' | 'edge';

export interface BrowserAccountSummary {
  id: string;
  browser: BrowserKind;
  browserLabel: string;
  profileFolder: string;
  profileName: string;
  maskedIdentity: string;
  syncActive: boolean;
  verificationSource: 'browser-preferences' | 'active-process';
  detectedAt: string;
  status: 'detected' | 'cleared';
}

export interface BrowserHostStatus {
  installed: boolean;
  running: boolean;
  activeProfilesCount: number;
}

export interface BrowserMonitorState {
  autoDetectEnabled: boolean;
  lastCheckedAt: string | null;
  chrome: BrowserHostStatus;
  edge: BrowserHostStatus;
  sessions: BrowserAccountSummary[];
  privacyGuarantee: string;
}

export type NotificationKind = 'file' | 'app' | 'browser';

export interface NotificationItem {
  id: string;
  kind: NotificationKind;
  /**
   * newFile: a file appeared in a watched folder · newFolder: a new folder with files (count) ·
   * newInstaller: an installer file was saved · newApp: an app was installed on Windows ·
   * browserAccount: an account was signed in to a browser profile.
   * browserActivity and browserOpened come from versions before 1.4.0 and are no longer raised.
   */
  titleKey: 'newFile' | 'newFolder' | 'newInstaller' | 'newApp' | 'browserAccount' | 'browserActivity' | 'browserOpened';
  subject: string;
  /** Folder label for files, folders and installers; install path for apps; masked identity for accounts. */
  detail: string;
  /** Number of files, for newFolder. */
  count?: number;
  targetSection: NavSection;
  targetId?: string;
  createdAt: string;
  read: boolean;
}

export interface TrustedItem {
  id: string;
  kind: 'file' | 'app' | 'folder';
  value: string;
  label: string;
  addedAt: string;
}

export interface ShiftHistoryEntry {
  id: string;
  shiftId: string;
  operatorLabel: string;
  startedAt: string;
  endedAt: string;
  filesKept: number;
  filesDeleted: number;
  appsReviewed: number;
  browsersCleared: number;
  lockCount: number;
}

export interface BackgroundModeConfig {
  runAtStartup: boolean;
  hideFromTaskbarOnMinimize: boolean;
  trayModeActive: boolean;
  windowsStartupSupported: boolean;
}

export interface WatchedFolder {
  id: string;
  label: string;
  path: string;
  enabled: boolean;
  exists: boolean;
  systemFolder?: boolean;
}

export interface ProtectionConfig {
  enabled: boolean;
  idleTimeoutMinutes: number;
  warningSeconds: number;
}

export interface IdleStatus {
  idleSeconds: number;
  timeoutSeconds: number;
  warningThresholdSeconds: number;
  warningTotalSeconds: number;
  phase: 'active' | 'warning' | 'locked';
  secondsUntilLock: number;
  isCounting: boolean;
  source: 'windows-input' | 'session-activity';
}

export interface LockLogEntry {
  id: string;
  timestamp: string;
  mode: 'windows-native';
  reason: 'idle-timeout' | 'manual';
  executed: boolean;
  detail: string;
}

/** Whether an owner PIN protects settings, browser checks and ending a shift. The PIN itself is never sent to the interface. */
export interface OwnerSecurityState {
  pinEnabled: boolean;
}

/** Portable settings backup written to a JSON file by the interface. Never contains the owner PIN. */
export interface SettingsBackup {
  app: 'ZamuVault';
  kind: 'settings-backup';
  version: 1;
  exportedAt: string;
  settings: {
    watchedFolders: WatchedFolder[];
    trustedItems: TrustedItem[];
    shiftHistory: ShiftHistoryEntry[];
    browserAutoDetect: boolean;
    protection: ProtectionConfig;
    hideFromTaskbarOnMinimize: boolean;
    runAtStartup: boolean;
  };
}

/** Quick actions sent from the tray, Windows Jump List or launch arguments to the window. */
export type DesktopAction = 'start-shift' | 'open-review' | 'open-reports' | 'lock' | 'open-updates';

export interface ShiftSessionState {
  shiftId: string;
  active: boolean;
  operatorLabel: string;
  startedAt: string | null;
  endedAt: string | null;
  platform: string;
  windowsNativeLockSupported: boolean;
  watchedFolders: WatchedFolder[];
  files: DetectedFile[];
  apps: DetectedApp[];
  browsers: BrowserMonitorState;
  notifications: NotificationItem[];
  trustedItems: TrustedItem[];
  shiftHistory: ShiftHistoryEntry[];
  background: BackgroundModeConfig;
  protection: ProtectionConfig;
  ownerSecurity: OwnerSecurityState;
  idle: IdleStatus;
  lastLockEvent: LockLogEntry | null;
}

/**
 * Why the local service refused an action or could not finish it. The interface shows its own text
 * for each code in the chosen language; the service's English message is only a fallback for logs.
 */
export type ActionErrorCode =
  | 'confirmRequired'
  | 'fileNotFound'
  | 'fileOutsideFolders'
  | 'fileChanged'
  | 'fileDeleteFailed'
  | 'appNotFound'
  | 'browserStillOpen'
  | 'browserCloseFailed'
  | 'lockFailed'
  | 'invalidFolder'
  | 'folderRefused'
  | 'folderNotFound'
  | 'folderRemoveRefused'
  | 'trustedInvalid'
  | 'pinRequired'
  | 'pinInvalid'
  | 'pinFormat'
  | 'backupInvalid'
  | 'generic';

export interface ActionResult {
  ok: boolean;
  error?: string;
  code?: ActionErrorCode;
}
