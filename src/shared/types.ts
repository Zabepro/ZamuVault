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
  /**
   * Saved outside the watch of this shift. closed: ZamuVault was not running (closed, or the computer
   * was off) · between: after the previous shift ended and before this one started.
   */
  savedOutside?: 'closed' | 'between';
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
  /** The program was on the computer when the shift started and has been uninstalled since. */
  uninstalled?: boolean;
}

/** Windows settings that keep the computer safe. ZamuVault reads and compares them; it never changes them. */
export type SettingId =
  | 'firewall' | 'antivirus' | 'tamper' | 'uac' | 'remoteDesktop' | 'startup' | 'proxy' | 'dns' | 'hosts' | 'defaultBrowser';

export interface SettingReading {
  /** Compared to find a change: 'on' / 'off', or a text that differs when the setting differs ('' = Windows default). */
  value: string;
  /** What to show: program names, server addresses, or nothing. */
  items: string[];
}

export interface SystemSetting extends SettingReading {
  id: SettingId;
  /** Present when the setting is no longer as it was when the shift started. */
  change?: { at: string; from: SettingReading; status: 'pending' | 'reviewed' };
}

export const ACTIVITY_KINDS = [
  'shiftStarted', 'shiftEnded', 'vaultClosed', 'vaultOpened',
  'fileFound', 'fileKept', 'fileRemoved',
  'appInstalled', 'appUninstalled', 'appReviewed',
  'settingChanged', 'settingRestored', 'settingReviewed',
  'browserOpened', 'browserClosed', 'accountSignedIn', 'accountSignedOut', 'browserReviewed',
  'screenLocked', 'screenUnlocked', 'computerSlept', 'computerWoke',
  'folderOn', 'folderOff', 'pinFailed',
] as const;
export type ActivityKind = (typeof ACTIVITY_KINDS)[number];

/** One line of the record of a shift. */
export interface ActivityEntry {
  at: string;
  kind: ActivityKind;
  /** The file, program, setting, account or folder it is about. */
  subject?: string;
  /** The folder, publisher or profile. */
  detail?: string;
  /** More than one event of this kind at the same moment. */
  count?: number;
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
  /**
   * detected: opened during this shift and waiting for review · cleared: reviewed ·
   * idle: exists on this computer but was not opened during this shift, so there is nothing to review.
   */
  status: 'detected' | 'cleared' | 'idle';
  /** A window of this profile is on screen. Absent when Windows could not say which profile is open. */
  open?: boolean;
}

/**
 * A browser profile with an account that somebody signed in and did not sign out. Between shifts it says
 * only which browser and how many: the next person must not learn whose account it is.
 */
export interface LeftAccounts {
  /** Changes every time ZamuVault starts, and tells nothing about the profile. */
  key: string;
  browser: BrowserKind;
  browserLabel: string;
  count: number;
  /** The same profile also holds an account of this computer, which signing out on the web signs out too. */
  shared: boolean;
  /** Masked, and only while a shift runs. */
  identities: string[];
}

export interface BrowserHostStatus {
  installed: boolean;
  running: boolean;
  /** Profiles with a window on screen. */
  activeProfilesCount: number;
  /** All profiles on this computer, open or not. */
  knownProfilesCount?: number;
  /** Names of the profiles with a window on screen. */
  openProfiles?: Array<{ folder: string; name: string }>;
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
   * browserAccount: an account was signed in to a browser profile ·
   * whileClosed: files saved while ZamuVault was not running (count) ·
   * betweenShifts: files saved between the previous shift and this one (count) ·
   * appUninstalled: a program was removed from Windows · settingChanged: a Windows setting changed (subject: SettingId).
   * browserActivity and browserOpened come from versions before 1.4.0 and are no longer raised.
   */
  titleKey: 'newFile' | 'newFolder' | 'newInstaller' | 'newApp' | 'browserAccount' | 'whileClosed' | 'betweenShifts' | 'appUninstalled' | 'settingChanged' | 'browserActivity' | 'browserOpened';
  subject: string;
  /** Folder label for files, folders and installers; install path for apps; masked identity for accounts. */
  detail: string;
  /** Number of files, for newFolder, whileClosed and betweenShifts. */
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
  /** The Windows account. */
  operatorLabel: string;
  /** Who holds the shift, when a name was given. */
  operatorName?: string;
  startedAt: string;
  endedAt: string;
  filesKept: number;
  filesDeleted: number;
  appsReviewed: number;
  browsersCleared: number;
  lockCount: number;
}

/** A stretch of a running shift in which ZamuVault was not running. */
export interface ClosedPeriod {
  from: string;
  to: string;
}

export interface BackgroundModeConfig {
  runAtStartup: boolean;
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
    runAtStartup: boolean;
  };
}

/** Quick actions sent from the tray, Windows Jump List or launch arguments to the window. */
export type DesktopAction = 'start-shift' | 'open-review' | 'open-reports' | 'lock' | 'open-updates';

export interface ShiftSessionState {
  shiftId: string;
  active: boolean;
  /** The Windows account. */
  operatorLabel: string;
  /** Who holds the shift, when a name was given. */
  operatorName?: string;
  startedAt: string | null;
  endedAt: string | null;
  closedPeriods?: ClosedPeriod[];
  platform: string;
  windowsNativeLockSupported: boolean;
  watchedFolders: WatchedFolder[];
  files: DetectedFile[];
  apps: DetectedApp[];
  /** Empty until Windows has been read for the first time. */
  settings: SystemSetting[];
  /** The latest events of this shift, newest first, and how many there are in all. */
  activity: ActivityEntry[];
  activityCount: number;
  browsers: BrowserMonitorState;
  leftAccounts: LeftAccounts[];
  notifications: NotificationItem[];
  trustedItems: TrustedItem[];
  /** Empty while `historyLocked`: the owner PIN opens it. */
  shiftHistory: ShiftHistoryEntry[];
  historyLocked: boolean;
  completedShifts: number;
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
  | 'browserSessionNotFound'
  | 'browserOpenFailed'
  | 'accountsLeft'
  | 'lockFailed'
  | 'invalidFolder'
  | 'folderRefused'
  | 'folderNotFound'
  | 'folderRemoveRefused'
  | 'trustedInvalid'
  | 'pinRequired'
  | 'pinInvalid'
  | 'pinFormat'
  | 'pinLocked'
  | 'backupInvalid'
  | 'generic';

export interface ActionResult {
  ok: boolean;
  error?: string;
  code?: ActionErrorCode;
}
