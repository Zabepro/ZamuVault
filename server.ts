import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import type { Server } from 'node:http';
import {
  readActiveShift, readConfig, sanitizeSettingsBackup, shiftFileFor, writeActiveShift, writeConfig,
  type OwnerPinRecord, type StoredShift,
} from './src/server/localConfig';
import {
  browserProfileTarget,
  isBrowserProfileAction,
  isSafeProfileFolder,
  type BrowserProfileAction,
} from './src/shared/browserSignOut';
import { ActivityLog } from './src/server/activityLog';
import { SETTING_IDS, listChanges } from './src/shared/systemSettings';
import { createPinAttemptGuard, hashOwnerPin, isValidPin, verifyOwnerPin } from './src/server/ownerPin';
import {
  classifyInstallerExtension,
  isPathInsideRoots,
  validateTimeoutMinutes,
  validateWarningSeconds,
} from './src/server/privacyGuard';
import {
  computeEffectiveIdleWithGrace,
  evaluateIdleState,
  sanitizeFolderLabel,
  shouldEmitNotification,
} from './src/server/shiftLogic';
import {
  closeWindowsBrowser,
  disposeWindowsHelper,
  readSystemSettings,
  type OsInstalledAppSnapshot,
  type SettingsSnapshot,
  inspectAllBrowsersActivity,
  resolveWindowsDownloads,
  scanInstalledAppsSnapshot,
  triggerWindowsLock,
} from './src/server/windowsHost';
export { resolveWindowsDownloads };
export { createToastQueue, toastActions, toastFor } from './src/server/toasts';
import type {
  ClosedPeriod,
  ActionErrorCode,
  ActionResult,
  ActivityEntry,
  ActivityKind,
  BackgroundModeConfig,
  BrowserAccountSummary,
  BrowserKind,
  BrowserMonitorState,
  DetectedApp,
  DetectedFile,
  LockLogEntry,
  NotificationItem,
  ProtectionConfig,
  SettingId,
  SettingsBackup,
  LeftAccounts,
  ShiftHistoryEntry,
  ShiftSessionState,
  SystemSetting,
  TrustedItem,
  WatchedFolder,
} from './src/shared/types';

interface DesktopHost {
  rendererDirectory: string;
  configFile: string;
  token: string;
  launchedInTray: boolean;
  knownFolders: Omit<WatchedFolder, 'exists'>[];
  idleSeconds: () => number;
  trashItem: (filename: string) => Promise<void>;
  openInstalledApps: () => Promise<void>;
  /** Opens a sign-out page (or, with null, a window) in a detected profile; false when the browser could not start. */
  openBrowserProfile?: (browser: BrowserKind, profileFolder: string, url: string | null) => Promise<boolean>;
  applyStartup: (enabled: boolean) => void;
  startupEnabled: () => boolean;
  onWarning: (visible: boolean) => void;
  notify: (notification: NotificationItem) => void;
  readBrowserActivity?: typeof inspectAllBrowsersActivity;
  readInstalledApps?: typeof scanInstalledAppsSnapshot;
  readSystemSettings?: typeof readSystemSettings;
  /** Tests only: how long a program must be gone to count as uninstalled. */
  uninstalledAfterMs?: number;
  /** Opens the Windows page where a setting can be put back. */
  openWindowsSetting?: (id: SettingId) => Promise<void>;
}

/** `browser:profile:masked#tag`, as made by inspectAllBrowsersActivity. */
const isAccountId = (id: string): boolean => /#[0-9a-f]{10}$/.test(id);

/** An action the service refuses or cannot finish; the interface shows its own text for the code. */
class ActionError extends Error {
  constructor(readonly code: ActionErrorCode, message: string) {
    super(message);
  }
}

function failure(code: ActionErrorCode, error: string): ActionResult & { ok: false } {
  return { ok: false, code, error };
}

/** Gives the window and other requests a turn when a scan has been busy for a moment. */
function createPauser(): () => Promise<void> | undefined {
  let since = performance.now();
  return () => {
    if (performance.now() - since < 12) return undefined;
    return new Promise(resolve => setImmediate(() => { since = performance.now(); resolve(); }));
  };
}

/** Every file below a folder. Links are not followed; hidden and package folders are left out. */
function* folderFiles(root: string): Generator<string> {
  const pending = [root];
  while (pending.length > 0) {
    const current = pending.pop()!;
    let entries: fs.Dirent[];
    try { entries = fs.readdirSync(current, { withFileTypes: true }); }
    catch { continue; }
    for (const entry of entries) {
      if (entry.name.startsWith('.') || entry.name === 'node_modules' || entry.isSymbolicLink()) continue;
      const filename = path.join(current, entry.name);
      if (entry.isDirectory()) pending.push(filename);
      else if (entry.isFile()) yield filename;
    }
  }
}

/** True when a file was created or changed after `since`. A time in the future is a wrong clock, not a new file. */
function changedSince(stats: fs.Stats, since: number): boolean {
  const limit = Date.now() + 300_000;
  return [stats.birthtimeMs, stats.mtimeMs].some(time => time >= since && time <= limit);
}

/**
 * The standard folders are watched from the start. When a version adds folders to them, they are
 * switched on once for existing computers too; after that the owner's choice stands.
 */
const DEFAULT_FOLDERS_VERSION = 2;

/** Folders that report their changes are read when they change, and all of them this often to be sure. */
const FULL_SCAN_MS = 60_000;

/** A program must be gone this long to count as uninstalled: an update removes it for a moment. */
const UNINSTALLED_AFTER_MS = { 'windows-registry': 20_000, 'windows-appx': 150_000 };

/** After a longer break the computer was simply used without shifts, and nothing from it is listed. */
const BETWEEN_SHIFTS_MAX_MS = 24 * 3_600_000;
/** How long the finished shifts stay readable after the owner PIN, if nothing closes them sooner. */
const HISTORY_OPEN_MS = 5 * 60_000;

/** Partial downloads and Windows/Office housekeeping files: never listed. */
function isTemporaryFile(name: string): boolean {
  return /\.(tmp|crdownload|part|download|partial)$/i.test(name) ||
    /^~\$/.test(name) || /^\.~lock\./i.test(name) ||
    /^(desktop\.ini|thumbs\.db|ehthumbs\.db)$/i.test(name);
}

/** Listed for review, but too routine for a notification (shortcuts made by installers). */
function isQuietFile(name: string): boolean {
  return /\.(lnk|url)$/i.test(name);
}

/**
 * The real location of a watched folder, or null when the folder is a link or junction (not watched,
 * so a link cannot redirect scanning elsewhere). Node's plain realpath resolves links but keeps
 * Windows short names (C:\Users\JOHNSM~1), so it can be compared with the configured path; the
 * native realpath then gives the full long path used for scanning.
 */
function watchedRoot(folderPath: string): string | null {
  try {
    if (path.relative(folderPath, fs.realpathSync(folderPath)) !== '') return null;
    return fs.realpathSync.native(folderPath);
  } catch {
    return null;
  }
}

/** True only when Windows says the path does not exist; a file that cannot be read is not missing. */
function isMissing(filename: string): boolean {
  try {
    fs.lstatSync(filename);
    return false;
  } catch (err) {
    return (err as NodeJS.ErrnoException).code === 'ENOENT';
  }
}

function fileFingerprint(stats: fs.Stats): string {
  return `${stats.dev}:${stats.ino}:${stats.birthtimeMs}:${stats.size}:${stats.mtimeMs}`;
}

function resolveWorkstationLabel(): string {
  try {
    const name = os.userInfo().username?.trim();
    if (name && name.toLowerCase() !== 'root' && name.toLowerCase() !== 'system') {
      return name;
    }
  } catch {
    // Ignore OS user lookup error
  }
  return 'Windows PC';
}

class ShiftManager {
  private shiftId: string = crypto.randomUUID();
  private active = false;
  private operatorLabel = resolveWorkstationLabel();
  private operatorName: string | undefined;
  private startedAt: string | null = null;
  private endedAt: string | null = null;
  private lockCountInShift = 0;

  private watchedFolders: WatchedFolder[];
  private baselineBrowserIds = new Set<string>();
  private browserBaselineReady = false;
  private appBaselineReady = false;
  private appsInFlight: Promise<void> | null = null;
  private browsersInFlight: Promise<void> | null = null;
  private browserGeneration = 0;
  private baselineGeneration = 0;
  private baselineReady = true;
  private baselineFiles = new Map<string, string>();
  private baselineAppKeys = new Set<string>();
  /** The programs present when the shift started, to notice one that is uninstalled. */
  private baselineApps = new Map<string, OsInstalledAppSnapshot>();
  private missingApps = new Map<string, number>();
  private settings: SettingsSnapshot = new Map();
  private baselineSettings: SettingsSnapshot | null = null;
  private settingChanges = new Map<SettingId, { at: string; status: 'pending' | 'reviewed' }>();
  private settingsInFlight: Promise<void> | null = null;
  private settingsTimer: NodeJS.Timeout | null = null;
  private readonly activity: ActivityLog;
  private openProfileNames = new Map<string, string>();
  /** Folders that changed since they were last read, and folders with a file that is still being written. */
  private changedFolders = new Set<string>();
  private unsettledFolders = new Set<string>();
  private lastFullScan = 0;
  private scanInFlight: Promise<void> | null = null;

  private filesMap = new Map<string, DetectedFile>();
  private appsMap = new Map<string, DetectedApp>();
  private trustedItems: TrustedItem[] = [];
  private notifications: NotificationItem[] = [];
  private notifiedKeys = new Set<string>();
  /** One notification per new folder in a shift; later files in it raise its count. */
  private folderNotices = new Map<string, NotificationItem>();
  private newFolderCache = new Map<string, boolean>();
  private shiftHistory: ShiftHistoryEntry[] = [];

  private protection: ProtectionConfig = {
    enabled: true,
    idleTimeoutMinutes: 5,
    warningSeconds: 15,
  };

  private background: BackgroundModeConfig;

  private browserAutoDetect = false;
  private ownerPin: OwnerPinRecord | null = null;
  /** Accounts of this computer; null until the browsers were read once. See leftAccounts(). */
  private knownAccounts: Set<string> | null = null;
  private readonly leftKeySalt = crypto.randomBytes(16);
  /** With an owner PIN, finished shifts can be read until this time only. */
  private historyOpenUntil = 0;
  private readonly pinGuard = createPinAttemptGuard();
  private clearedBrowserSessionIds = new Set<string>();
  private cachedBrowsers: BrowserMonitorState = {
    autoDetectEnabled: true,
    lastCheckedAt: null,
    chrome: { installed: false, running: false, activeProfilesCount: 0 },
    edge: { installed: false, running: false, activeProfilesCount: 0 },
    sessions: [],
    privacyGuarantee:
      'Zero-credential policy: ZamuVault never reads or displays passwords (Login Data), cookies (Cookies), tokens, or Local State.',
  };

  private lastActivityMs = Date.now();
  private locked = false;
  private lastLockEvent: LockLogEntry | null = null;

  private watchers = new Map<string, fs.FSWatcher>();
  private scanTimer: NodeJS.Timeout | null = null;
  private idleTimer: NodeJS.Timeout | null = null;
  private monitorTimer: NodeJS.Timeout | null = null;
  private browserTimer: NodeJS.Timeout | null = null;
  private locking = false;
  private warningShown = false;
  private openedBrowserSessionIds = new Set<string>();
  private closing = false;
  private closedPeriods: ClosedPeriod[] = [];
  /** The last stretch this shift did not watch, in ms: files saved in it are marked. */
  private gap: { kind: 'closed' | 'between'; from: number; to: number } | null = null;
  private fileStability = new Map<string, { fingerprint: string; since: number }>();
  private scanQueued: NodeJS.Timeout | null = null;
  private readonly shiftFile: string;
  /** The running shift as last written to disk ('' when no shift file exists). */
  private savedShift = '';

  constructor(private readonly host: DesktopHost) {
    const config = readConfig(host.configFile);
    this.activity = new ActivityLog(host.configFile);
    const folders = [...(config.watchedFolders ?? host.knownFolders)];
    const newDefaults = (config.foldersVersion ?? 1) < DEFAULT_FOLDERS_VERSION;
    for (const systemFolder of host.knownFolders.filter(folder => folder.systemFolder)) {
      const index = folders.findIndex(folder =>
        folder.id === systemFolder.id || path.relative(folder.path, systemFolder.path) === '');
      if (index === -1) {
        if (systemFolder.id === 'win-downloads') folders.unshift(systemFolder);
        else folders.push(systemFolder);
      } else {
        // Downloads was on from the first version, so there "off" was the owner's choice.
        const enabled = folders[index].enabled || (newDefaults && systemFolder.id !== 'win-downloads');
        folders[index] = { ...systemFolder, enabled };
      }
    }
    this.watchedFolders = folders
      .filter(folder => folder.path && path.isAbsolute(folder.path) && !folder.path.startsWith('\\\\'))
      .map(folder => ({ ...folder, path: path.resolve(folder.path), exists: fs.existsSync(folder.path) }));
    this.trustedItems = config.trustedItems ?? [];
    this.shiftHistory = config.shiftHistory ?? [];
    this.ownerPin = config.ownerPin ?? null;
    this.knownAccounts = config.knownAccounts?.every(isAccountId) ? new Set(config.knownAccounts) : null;
    this.browserAutoDetect = config.browserAutoDetect === true;
    this.cachedBrowsers.autoDetectEnabled = this.browserAutoDetect;
    this.protection = {
      enabled: config.protection?.enabled ?? true,
      idleTimeoutMinutes: validateTimeoutMinutes(config.protection?.idleTimeoutMinutes),
      warningSeconds: validateWarningSeconds(config.protection?.warningSeconds),
    };
    this.background = {
      runAtStartup: host.startupEnabled(),
      trayModeActive: host.launchedInTray,
      windowsStartupSupported: true,
    };
    if (newDefaults && config.watchedFolders) this.saveConfig();
    this.shiftFile = shiftFileFor(host.configFile);
    const stored = readActiveShift(this.shiftFile);
    // A shift file that cannot be read is left in place for inspection; the next shift replaces it.
    if (stored) this.resumeShift(stored);
    this.refreshWatchers();

    this.scanTimer = setInterval(() => {
      if (this.active) void this.scanFolders(false).catch(console.error);
      this.persistShift();
    }, 2000);

    this.idleTimer = setInterval(() => {
      void this.tickIdle().catch(console.error);
    }, 1000);

    this.monitorTimer = setInterval(() => {
      if (this.active) void this.refreshAppMonitor().catch(console.error);
    }, 5000);
    this.settingsTimer = setInterval(() => {
      if (this.active) void this.refreshSettings().catch(console.error);
    }, 15_000);
    this.browserTimer = setInterval(() => {
      if (this.browserAutoDetect) void this.refreshBrowserMonitor().catch(console.error);
    }, 3000);
    if (this.browserAutoDetect) void this.refreshBrowserMonitor().catch(console.error);
    if (this.active) {
      void this.refreshAppMonitor().catch(console.error);
      void this.refreshSettings().catch(console.error);
    }
  }

  /** Adds a line to the record of the running shift. */
  private record(kind: ActivityKind, subject = '', detail = '', at?: Date): void {
    if (this.active) this.activity.add(this.shiftId, kind, subject, detail, at);
  }

  public shiftActivity(shiftId: string): ActivityEntry[] {
    return this.activity.read(shiftId);
  }

  public recordPower(kind: 'computerSlept' | 'computerWoke'): void {
    this.record(kind);
  }

  public dispose(): void {
    this.closing = true;
    this.persistShift();
    for (const watcher of this.watchers.values()) watcher.close();
    if (this.scanQueued) clearTimeout(this.scanQueued);
    if (this.scanTimer) clearInterval(this.scanTimer);
    if (this.idleTimer) clearInterval(this.idleTimer);
    if (this.monitorTimer) clearInterval(this.monitorTimer);
    if (this.settingsTimer) clearInterval(this.settingsTimer);
    if (this.browserTimer) clearInterval(this.browserTimer);
    disposeWindowsHelper();
  }

  private storedShift(): StoredShift | null {
    if (!this.active || !this.startedAt) return null;
    return {
      version: 1,
      shiftId: this.shiftId,
      operatorLabel: this.operatorLabel,
      operatorName: this.operatorName,
      startedAt: this.startedAt,
      lockCount: this.lockCountInShift,
      files: [...this.filesMap.values()],
      apps: [...this.appsMap.entries()],
      notifications: this.notifications,
      notifiedKeys: [...this.notifiedKeys],
      folderNotices: [...this.folderNotices].map(([key, notice]) => [key, notice.id]),
      baselineAppKeys: this.appBaselineReady ? [...this.baselineAppKeys] : null,
      baselineApps: this.appBaselineReady ? [...this.baselineApps.values()] : null,
      baselineSettings: this.baselineSettings ? [...this.baselineSettings] : null,
      settingChanges: [...this.settingChanges],
      baselineBrowserIds: this.browserBaselineReady ? [...this.baselineBrowserIds] : null,
      clearedBrowserSessionIds: [...this.clearedBrowserSessionIds],
      openedBrowserSessionIds: [...this.openedBrowserSessionIds],
      // Whole minutes, so the file is not rewritten every 2 s only to say that ZamuVault still runs.
      lastAliveAt: new Date(this.closing ? Date.now() : Math.floor(Date.now() / 60_000) * 60_000).toISOString(),
      closedPeriods: this.closedPeriods,
    };
  }

  /** Writes the running shift to disk when it changed (checked every 2 s, and on close). */
  private persistShift(): void {
    this.activity.save();
    const shift = this.storedShift();
    const text = shift ? JSON.stringify(shift) : '';
    if (text === this.savedShift) return;
    try {
      writeActiveShift(this.shiftFile, shift);
      this.savedShift = text;
    } catch (error) {
      console.error('Could not save the running shift:', error);
    }
  }

  /**
   * Continues a shift that was running when ZamuVault closed. Files that appeared or changed after the
   * shift started count as new, so files saved while ZamuVault was closed are found too; files that
   * were already reviewed keep their decision.
   */
  private resumeShift(stored: StoredShift): void {
    this.shiftId = stored.shiftId;
    this.active = true;
    this.operatorLabel = stored.operatorLabel || resolveWorkstationLabel();
    this.operatorName = stored.operatorName;
    this.startedAt = stored.startedAt;
    this.endedAt = null;
    this.lockCountInShift = stored.lockCount;
    for (const file of stored.files) this.filesMap.set(file.path, file);
    for (const [key, item] of stored.apps) this.appsMap.set(key, item);
    this.notifications = stored.notifications;
    this.notifiedKeys = new Set(stored.notifiedKeys);
    for (const [key, id] of stored.folderNotices) {
      const notice = this.notifications.find(item => item.id === id);
      if (notice) this.folderNotices.set(key, notice);
    }
    if (stored.baselineAppKeys) {
      this.baselineAppKeys = new Set(stored.baselineAppKeys);
      this.appBaselineReady = true;
    }
    for (const item of stored.baselineApps ?? []) this.baselineApps.set(item.key, item);
    if (stored.baselineSettings) this.baselineSettings = new Map(stored.baselineSettings);
    this.settingChanges = new Map(stored.settingChanges);
    // A shift from before 2.0.5 has ids without a tag: the accounts are read again as they are now.
    if (stored.baselineBrowserIds?.every(isAccountId)) {
      this.baselineBrowserIds = new Set(stored.baselineBrowserIds);
      this.browserBaselineReady = true;
    }
    this.clearedBrowserSessionIds = new Set(stored.clearedBrowserSessionIds);
    this.openedBrowserSessionIds = new Set(stored.openedBrowserSessionIds);
    this.closedPeriods = stored.closedPeriods;
    const from = stored.lastAliveAt ? Date.parse(stored.lastAliveAt) : NaN;
    const to = Date.now();
    if (from < to) {
      this.gap = { kind: 'closed', from, to };
      // A short stop, such as the restart after an update, is not worth reporting.
      if (to - from >= 120_000) {
        this.record('vaultClosed', '', '', new Date(from));
        this.record('vaultOpened', '', '', new Date(to));
        this.closedPeriods = [...this.closedPeriods, { from: new Date(from).toISOString(), to: new Date(to).toISOString() }].slice(-50);
      }
    }
    this.captureBaseline(Date.parse(stored.startedAt));
    this.savedShift = JSON.stringify(this.storedShift());
  }

  private saveConfig(): void {
    writeConfig(this.host.configFile, {
      watchedFolders: this.watchedFolders,
      trustedItems: this.trustedItems,
      shiftHistory: this.shiftHistory,
      browserAutoDetect: this.browserAutoDetect,
      protection: this.protection,
      foldersVersion: DEFAULT_FOLDERS_VERSION,
      ...(this.ownerPin ? { ownerPin: this.ownerPin } : {}),
      ...(this.knownAccounts ? { knownAccounts: [...this.knownAccounts] } : {}),
    });
  }

  public ownerPinEnabled(): boolean {
    return this.ownerPin !== null;
  }

  /** Finished shifts hold names and file names, so with an owner PIN only the owner can open them. */
  public historyLocked(): boolean {
    return this.ownerPin !== null && Date.now() >= this.historyOpenUntil;
  }

  public openHistory(): void {
    this.historyOpenUntil = Date.now() + HISTORY_OPEN_MS;
  }

  public lockHistory(): void {
    this.historyOpenUntil = 0;
  }

  /** The record of a shift: the running one is open, a finished one follows the history. */
  public canReadActivity(shiftId: string): boolean {
    return (this.active && shiftId === this.shiftId) || !this.historyLocked();
  }

  public clearShiftHistory(): void {
    this.shiftHistory = [];
    this.activity.keepOnly(this.active ? [this.shiftId] : []);
    this.activity.save();
    this.saveConfig();
  }

  public hasActiveShift(): boolean {
    return this.active;
  }

  public findWatchedFolder(id: string): WatchedFolder | undefined {
    const folder = this.watchedFolders.find((item) => item.id === id);
    return folder ? { ...folder } : undefined;
  }

  /** Checks a PIN against the stored one, counting wrong attempts (see createPinAttemptGuard). */
  private verifyPinAttempt(pin: unknown): 'ok' | 'wrong' | 'locked' {
    if (this.pinGuard.lockedFor() > 0) return 'locked';
    if (verifyOwnerPin(pin, this.ownerPin)) {
      this.pinGuard.recordSuccess();
      return 'ok';
    }
    this.record('pinFailed');
    return this.pinGuard.recordFailure() ? 'locked' : 'wrong';
  }

  /** Seconds left of a PIN lock after too many wrong attempts; 0 when PIN entry is allowed. */
  public pinLockSeconds(): number {
    return Math.ceil(this.pinGuard.lockedFor() / 1000);
  }

  /** 'ok' when the action is allowed; 'missing', 'wrong' or 'locked' when the owner PIN is needed. */
  public checkOwnerPin(pin: unknown): 'ok' | 'missing' | 'wrong' | 'locked' {
    if (!this.ownerPin) return 'ok';
    if (typeof pin !== 'string' || pin.length === 0) return this.pinGuard.lockedFor() > 0 ? 'locked' : 'missing';
    return this.verifyPinAttempt(pin);
  }

  public setOwnerPin(newPin: unknown, currentPin: unknown): ActionResult {
    if (!isValidPin(newPin)) return failure('pinFormat', 'Use 4 to 8 digits for the owner PIN.');
    if (this.ownerPin) {
      const check = this.verifyPinAttempt(currentPin);
      if (check === 'locked') return failure('pinLocked', 'Too many wrong PIN attempts. Try again later.');
      if (check === 'wrong') return failure('pinInvalid', 'The current owner PIN is incorrect.');
    }
    this.ownerPin = hashOwnerPin(newPin);
    this.lockHistory();
    this.saveConfig();
    return { ok: true };
  }

  public removeOwnerPin(currentPin: unknown): ActionResult {
    if (!this.ownerPin) return { ok: true };
    const check = this.verifyPinAttempt(currentPin);
    if (check === 'locked') return failure('pinLocked', 'Too many wrong PIN attempts. Try again later.');
    if (check === 'wrong') return failure('pinInvalid', 'The current owner PIN is incorrect.');
    this.ownerPin = null;
    this.saveConfig();
    return { ok: true };
  }

  /** Settings backup without the owner PIN. */
  public exportSettings(): SettingsBackup {
    return {
      app: 'ZamuVault',
      kind: 'settings-backup',
      version: 1,
      exportedAt: new Date().toISOString(),
      settings: {
        watchedFolders: this.watchedFolders.map((folder) => ({ ...folder })),
        trustedItems: this.trustedItems.map((item) => ({ ...item })),
        shiftHistory: this.shiftHistory.map((entry) => ({ ...entry })),
        browserAutoDetect: this.browserAutoDetect,
        protection: { ...this.protection },
        runAtStartup: this.background.runAtStartup,
      },
    };
  }

  /** Restores settings, folders, trusted items and history from a validated backup file. */
  public importSettings(backup: unknown): ActionResult {
    const settings = sanitizeSettingsBackup(backup);
    if (!settings) return failure('backupInvalid', 'The backup file is not valid.');
    const folders = settings.watchedFolders.map((folder) => ({ ...folder, path: path.resolve(folder.path) }));
    for (const systemFolder of this.host.knownFolders.filter((folder) => folder.systemFolder)) {
      const index = folders.findIndex((folder) =>
        folder.id === systemFolder.id || path.relative(folder.path, systemFolder.path) === '');
      if (index === -1) {
        const exists = fs.existsSync(systemFolder.path);
        if (systemFolder.id === 'win-downloads') folders.unshift({ ...systemFolder, exists });
        else folders.push({ ...systemFolder, exists });
      } else {
        folders[index] = { ...systemFolder, enabled: folders[index].enabled, exists: fs.existsSync(systemFolder.path) };
      }
    }
    this.watchedFolders = folders
      .filter((folder) => folder.path && path.isAbsolute(folder.path) && !folder.path.startsWith('\\\\'))
      .map((folder) => ({ ...folder, path: path.resolve(folder.path), exists: fs.existsSync(folder.path) }));
    this.trustedItems = settings.trustedItems;
    this.shiftHistory = settings.shiftHistory;
    if (this.browserAutoDetect !== settings.browserAutoDetect) {
      this.browserAutoDetect = settings.browserAutoDetect;
      this.browserBaselineReady = false;
      this.browserGeneration++;
      this.browsersInFlight = null;
    }
    this.cachedBrowsers.autoDetectEnabled = this.browserAutoDetect;
    this.protection = {
      enabled: settings.protection.enabled,
      idleTimeoutMinutes: validateTimeoutMinutes(settings.protection.idleTimeoutMinutes),
      warningSeconds: validateWarningSeconds(settings.protection.warningSeconds),
    };
    if (settings.runAtStartup !== this.background.runAtStartup) {
      this.host.applyStartup(settings.runAtStartup);
      this.background.runAtStartup = this.host.startupEnabled();
    }
    // Folders from the backup start from what is already on disk (or from the shift start while active),
    // so restoring settings does not flood the current shift with old files.
    this.captureBaseline(this.shiftFilesSince());
    this.refreshWatchers();
    this.saveConfig();
    if (this.browserAutoDetect) void this.refreshBrowserMonitor().catch(console.error);
    return { ok: true };
  }

  private isTrustedValue(kind: TrustedItem['kind'], value: string): boolean {
    const normalized = value.trim().toLowerCase();
    return this.trustedItems.some((item) => {
      if (item.kind !== kind) return false;
      const target = item.value.trim().toLowerCase();
      return normalized === target;
    });
  }

  private pushNotification(
    dedupeKey: string,
    kind: NotificationItem['kind'],
    titleKey: NotificationItem['titleKey'],
    subject: string,
    detail: string,
    targetSection: NotificationItem['targetSection'],
    targetId?: string,
    count?: number
  ): NotificationItem | undefined {
    if (this.notifiedKeys.has(dedupeKey)) return undefined;
    this.notifiedKeys.add(dedupeKey);
    const entry: NotificationItem = {
      id: crypto.randomUUID(),
      kind,
      titleKey,
      subject,
      detail,
      targetSection,
      targetId,
      createdAt: new Date().toISOString(),
      read: false,
      ...(count ? { count } : {}),
    };
    this.notifications.unshift(entry);
    try {
      this.host.notify(entry);
    } catch (error) {
      console.error('Could not display the Windows notification:', error);
    }
    if (this.notifications.length > 60) {
      this.notifications = this.notifications.slice(0, 60);
    }
    return entry;
  }

  /** True when a folder directly inside a watched folder was created during this shift (for example an extracted zip). */
  private isNewFolder(directory: string): boolean {
    const cached = this.newFolderCache.get(directory);
    if (cached !== undefined) return cached;
    let created = false;
    try {
      const started = this.startedAt ? Date.parse(this.startedAt) : Date.now();
      created = fs.lstatSync(directory).birthtimeMs >= started - 2000;
    } catch { /* treat as existing */ }
    this.newFolderCache.set(directory, created);
    return created;
  }

  /** Files saved from this moment on belong to the running shift, in ms. */
  private shiftFilesSince(): number | undefined {
    if (!this.active || !this.startedAt) return undefined;
    return this.gap?.kind === 'between' ? this.gap.from : Date.parse(this.startedAt);
  }

  /** Says when a file was saved in the stretch that this shift did not watch. */
  private savedOutside(stats: fs.Stats): DetectedFile['savedOutside'] {
    if (!this.gap) return undefined;
    const { kind, from, to } = this.gap;
    const saved = stats.birthtimeMs >= from ? stats.birthtimeMs : stats.mtimeMs;
    return saved >= from && saved <= to ? kind : undefined;
  }

  /** One notification for everything saved in that stretch. */
  private notifySavedOutside(folder: WatchedFolder, name: string, kind: 'closed' | 'between'): void {
    if (isQuietFile(name) || !this.gap) return;
    const key = `${kind}:${this.shiftId}:${this.gap.to}`;
    const notice = this.folderNotices.get(key);
    if (notice) {
      notice.count = (notice.count ?? 1) + 1;
      return;
    }
    const title = kind === 'closed' ? 'whileClosed' : 'betweenShifts';
    const entry = this.pushNotification(key, 'file', title, name, folder.label, 'files', undefined, 1);
    if (entry) this.folderNotices.set(key, entry);
  }

  private notifyNewFile(folder: WatchedFolder, root: string, fullPath: string, name: string, fileId: string): void {
    if (isQuietFile(name)) return;
    const [top, ...rest] = path.relative(root, fullPath).split(path.sep);
    if (rest.length > 0 && this.isNewFolder(path.join(root, top))) {
      const key = `folder:${this.shiftId}:${folder.id}:${top.toLowerCase()}`;
      const notice = this.folderNotices.get(key);
      if (notice) {
        notice.count = (notice.count ?? 1) + 1;
        return;
      }
      const entry = this.pushNotification(key, 'file', 'newFolder', top, folder.label, 'files', undefined, 1);
      if (entry) this.folderNotices.set(key, entry);
      return;
    }
    // Saving the same document again updates its row; it is not announced every time.
    this.pushNotification(`file:${this.shiftId}:${fullPath.toLowerCase()}`, 'file', 'newFile', name, folder.label, 'files', fileId);
  }

  /**
   * Records the files that are already present, without holding up the window. Files created or changed
   * after `since` belong to the shift and are left out. Nothing is listed until this is complete.
   */
  private captureBaseline(since: number | undefined): void {
    const generation = ++this.baselineGeneration;
    if (since === undefined) return;
    this.baselineReady = false;
    this.lastFullScan = 0;
    void this.readBaseline(since, generation).then(baseline => {
      if (generation !== this.baselineGeneration) return;
      this.baselineFiles = baseline;
      this.baselineReady = true;
    }).catch(error => console.error('Could not record the files already present:', error));
  }

  private async readBaseline(since: number, generation: number): Promise<Map<string, string>> {
    const baseline = new Map<string, string>();
    const pause = createPauser();
    for (const folder of this.watchedFolders) {
      folder.exists = fs.existsSync(folder.path);
      const root = folder.enabled && folder.exists ? watchedRoot(folder.path) : null;
      if (!root) continue;
      for (const filename of folderFiles(root)) {
        await pause();
        if (generation !== this.baselineGeneration) return baseline;
        try {
          const stats = fs.lstatSync(filename);
          if (stats.isFile() && !changedSince(stats, since)) baseline.set(filename, fileFingerprint(stats));
        } catch {
          // A disappearing file is absent from the baseline.
        }
      }
    }
    return baseline;
  }

  private refreshWatchers(): void {
    for (const w of this.watchers.values()) {
      w.close();
    }
    this.watchers.clear();

    for (const folder of this.watchedFolders) {
      folder.exists = fs.existsSync(folder.path);
      if (!folder.enabled || !folder.exists) continue;
      try {
        const watcher = fs.watch(folder.path, { recursive: true }, () => {
          this.changedFolders.add(folder.id);
          this.queueScan();
        });
        // Without a watcher the folder is read every 2 s instead.
        watcher.on('error', () => { watcher.close(); this.watchers.delete(folder.id); });
        this.watchers.set(folder.id, watcher);
      } catch {
        // Polling timer handles fallback
      }
    }
  }

  /**
   * A download writes to its file many times a second, and each write is a change event. The events
   * are gathered into one scan a moment later instead of one full folder scan per event.
   */
  private queueScan(): void {
    if (!this.active || this.scanQueued) return;
    this.scanQueued = setTimeout(() => {
      this.scanQueued = null;
      void this.scanFolders(false).catch(console.error);
    }, 400);
  }

  /** Marks a file, and the installer entry that points to it, as removed. */
  private markFileRemoved(file: DetectedFile): void {
    file.status = 'deleted';
    file.reviewedAt = new Date().toISOString();
    this.record('fileRemoved', file.name, file.folderLabel);
    for (const app of this.appsMap.values()) {
      if (app.linkedFileId === file.id) {
        app.status = 'removed';
        app.reviewedAt = file.reviewedAt;
      }
    }
  }

  /** Files deleted or moved outside ZamuVault no longer wait for review. */
  private markMissingFiles(): void {
    for (const file of this.filesMap.values()) {
      if (file.status === 'deleted') continue;
      const folder = this.watchedFolders.find(item => item.id === file.folderId && item.enabled);
      // An unavailable folder (such as an unplugged drive) says nothing about its files.
      if (folder && watchedRoot(folder.path) && isMissing(file.path)) this.markFileRemoved(file);
    }
  }

  /**
   * Lists new and changed files. A folder that reports its changes is read only after one, so several
   * large folders cost nothing while nobody saves anything; `full` reads all of them.
   */
  public async scanFolders(full: boolean): Promise<void> {
    if (this.scanInFlight) {
      if (!full) return;
      await this.scanInFlight;
    }
    const task = this.scanNow(full);
    this.scanInFlight = task;
    try { await task; } finally {
      if (this.scanInFlight === task) this.scanInFlight = null;
    }
  }

  private async scanNow(requested: boolean): Promise<void> {
    if (!this.active || !this.baselineReady) return;
    const generation = this.baselineGeneration;
    const pause = createPauser();
    this.markMissingFiles();
    const full = requested || Date.now() - this.lastFullScan >= FULL_SCAN_MS;
    if (full) this.lastFullScan = Date.now();

    for (const folder of [...this.watchedFolders]) {
      folder.exists = fs.existsSync(folder.path);
      if (!folder.enabled || !folder.exists) continue;
      if (!full && this.watchers.has(folder.id) && !this.changedFolders.has(folder.id) && !this.unsettledFolders.has(folder.id)) continue;
      this.changedFolders.delete(folder.id);
      this.unsettledFolders.delete(folder.id);

      const realRoot = watchedRoot(folder.path);
      if (!realRoot) continue;
      for (const fullPath of folderFiles(realRoot)) {
        await pause();
        if (generation !== this.baselineGeneration || !folder.enabled) return;
        const name = path.basename(fullPath);
        if (isTemporaryFile(name)) continue;

        let stats: fs.Stats;
        try {
          stats = fs.lstatSync(fullPath);
          if (!stats.isFile()) continue;
        } catch {
          continue;
        }

        const trustedFile =
          this.isTrustedValue('file', name) || this.isTrustedValue('file', fullPath) ||
          this.trustedItems.some(item => item.kind === 'folder' && isPathInsideRoots(fullPath, [item.value]));

        const existing = this.filesMap.get(fullPath);
        const fingerprint = fileFingerprint(stats);
        if (this.baselineFiles.get(fullPath) === fingerprint) continue;
        const fileId = crypto.createHash('sha1').update(fullPath + fingerprint).digest('hex').slice(0, 20);
        if (existing?.id !== fileId) {
          const observed = this.fileStability.get(fullPath);
          if (!observed || observed.fingerprint !== fingerprint) {
            this.fileStability.set(fullPath, { fingerprint, since: Date.now() });
            this.unsettledFolders.add(folder.id);
            continue;
          }
          if (Date.now() - observed.since < 1800) {
            this.unsettledFolders.add(folder.id);
            continue;
          }
          this.fileStability.delete(fullPath);
          const nowIso = new Date().toISOString();
          const savedOutside = this.savedOutside(stats);
          this.filesMap.set(fullPath, {
            id: fileId,
            name,
            path: fullPath,
            folderId: folder.id,
            folderLabel: folder.label,
            sizeBytes: stats.size,
            detectedAt: nowIso,
            modifiedAt: stats.mtime.toISOString(),
            status: trustedFile ? 'kept' : 'pending',
            ...(savedOutside ? { savedOutside } : {}),
          });

          this.record('fileFound', name, folder.label);
          const installerType = classifyInstallerExtension(name);
          // An installer gets one notification (below, as an installer), not a second one as a file.
          if (savedOutside) {
            if (shouldEmitNotification('external-fs', trustedFile)) this.notifySavedOutside(folder, name, savedOutside);
          } else if (!installerType && shouldEmitNotification('external-fs', trustedFile)) {
            this.notifyNewFile(folder, realRoot, fullPath, name, fileId);
          }

          if (installerType) {
            const appKey = `installer:${fullPath}`;
            const trustedApp =
              this.isTrustedValue('app', name) || this.isTrustedValue('app', fullPath);
            if (this.appsMap.get(appKey)?.linkedFileId !== fileId) {
              const appId = crypto.createHash('sha1').update(appKey).digest('hex').slice(0, 12);
              this.appsMap.set(appKey, {
                id: appId,
                name,
                appType: installerType,
                installPath: fullPath,
                publisher: folder.label,
                detectedAt: nowIso,
                status: trustedApp ? 'trusted' : 'pending',
                source: 'installer-file',
                linkedFileId: fileId,
              });
              if (!savedOutside && shouldEmitNotification('external-fs', trustedApp)) {
                this.pushNotification(
                  `app:${this.shiftId}:${fullPath}`,
                  'app',
                  'newInstaller',
                  name,
                  folder.label,
                  'apps', appId
                );
              }
            }
          }
        } else {
          existing.sizeBytes = stats.size;
          existing.modifiedAt = stats.mtime.toISOString();
          if (existing.status === 'deleted') {
            // Restored from the Recycle Bin, or moved back.
            existing.status = trustedFile ? 'kept' : 'pending';
            delete existing.reviewedAt;
            for (const app of this.appsMap.values()) {
              if (app.linkedFileId !== existing.id) continue;
              app.status = this.isTrustedValue('app', app.name) || this.isTrustedValue('app', app.installPath) ? 'trusted' : 'pending';
              delete app.reviewedAt;
            }
          }
        }
      }
    }
  }

  public async refreshBrowserAndAppMonitors(): Promise<void> {
    await Promise.all([this.refreshAppMonitor(), this.refreshBrowserMonitor(), this.refreshSettings()]);
  }

  private async refreshAppMonitor(): Promise<void> {
    if (!this.active) return;
    if (this.appsInFlight) return this.appsInFlight;
    const task = this.reconcileApps(this.shiftId);
    this.appsInFlight = task;
    try { await task; } finally {
      if (this.appsInFlight === task) this.appsInFlight = null;
    }
  }

  public async refreshBrowserMonitor(): Promise<void> {
    if (this.browsersInFlight) return this.browsersInFlight;
    const task = this.reconcileBrowsers(this.browserGeneration, this.shiftId, this.active, this.browserAutoDetect);
    this.browsersInFlight = task;
    try { await task; } finally {
      if (this.browsersInFlight === task) this.browsersInFlight = null;
    }
  }

  private async reconcileApps(shiftId: string): Promise<void> {
    const snapshot = await (this.host.readInstalledApps ?? scanInstalledAppsSnapshot)();
    if (shiftId !== this.shiftId || !this.active) return;
    if (this.active && !this.appBaselineReady && snapshot !== null) {
      this.baselineAppKeys = new Set(snapshot.map(item => item.key));
      this.baselineApps = new Map(snapshot.map(item => [item.key, item]));
      this.appBaselineReady = true;
    }
    if (snapshot !== null && this.appBaselineReady) {
      const liveAppKeys = new Set(snapshot.map(item => item.key));
      for (const [key, item] of this.appsMap) {
        if (item.source !== 'installer-file' && !item.uninstalled && item.status !== 'removed' && !liveAppKeys.has(key)) {
          item.status = 'removed';
          item.reviewedAt ??= new Date().toISOString();
          this.record('appUninstalled', item.name, item.publisher);
        }
      }
      this.reconcileUninstalled(liveAppKeys);
    }
    const nowIso = new Date().toISOString();
    for (const item of snapshot ?? []) {
      if (this.baselineAppKeys.has(item.key)) continue;
      if (this.appsMap.has(item.key)) continue;

      const trustedApp =
        this.isTrustedValue('app', item.name) || this.isTrustedValue('app', item.installPath);

      const appId = crypto.createHash('sha1').update(item.key).digest('hex').slice(0, 12);
      this.appsMap.set(item.key, {
        id: appId,
        name: item.name,
        appType: item.appType,
        installPath: item.installPath,
        publisher: item.publisher,
        detectedAt: nowIso,
        status: trustedApp ? 'trusted' : 'pending',
        source: item.source,
      });
      this.record('appInstalled', item.name, item.publisher);

      if (shouldEmitNotification('external-os-app', trustedApp)) {
        this.pushNotification(
          `app:${this.shiftId}:${item.key}`,
          'app',
          'newApp',
          item.name,
          item.publisher || item.installPath,
          'apps', appId
        );
      }
    }

  }

  /** Lists programs that were on the computer when the shift started and are gone now. */
  private reconcileUninstalled(liveKeys: Set<string>): void {
    const missing = [...this.baselineApps.values()].filter(item => !liveKeys.has(item.key));
    // Half of all programs at once is a failed reading, not somebody uninstalling them.
    if (missing.length > 10 && missing.length > this.baselineApps.size / 2) return;
    for (const key of this.missingApps.keys()) {
      if (!liveKeys.has(key)) continue;
      this.missingApps.delete(key);
      this.appsMap.delete(`uninstalled:${key}`);
    }
    for (const item of missing) {
      const since = this.missingApps.get(item.key) ?? Date.now();
      this.missingApps.set(item.key, since);
      const key = `uninstalled:${item.key}`;
      if (this.appsMap.has(key) || Date.now() - since < (this.host.uninstalledAfterMs ?? UNINSTALLED_AFTER_MS[item.source])) continue;
      const id = crypto.createHash('sha1').update(key).digest('hex').slice(0, 12);
      this.appsMap.set(key, {
        id, name: item.name, appType: item.appType, installPath: item.installPath, publisher: item.publisher,
        detectedAt: new Date().toISOString(), status: 'pending', source: item.source, uninstalled: true,
      });
      this.record('appUninstalled', item.name, item.publisher);
      this.pushNotification(`${key}:${this.shiftId}`, 'app', 'appUninstalled', item.name, item.publisher, 'apps', id);
    }
  }

  public async refreshSettings(): Promise<void> {
    if (!this.active) return;
    if (this.settingsInFlight) return this.settingsInFlight;
    const task = this.reconcileSettings(this.shiftId);
    this.settingsInFlight = task;
    try { await task; } finally {
      if (this.settingsInFlight === task) this.settingsInFlight = null;
    }
  }

  /** Compares the Windows safety settings with how they were when the shift started. */
  private async reconcileSettings(shiftId: string): Promise<void> {
    const now = await (this.host.readSystemSettings ?? readSystemSettings)();
    if (!now || shiftId !== this.shiftId || !this.active) return;
    this.baselineSettings ??= new Map(now);
    for (const [id, reading] of now) {
      const start = this.baselineSettings.get(id);
      if (!start) {
        // Not readable when the shift started (for example the antivirus just after Windows did).
        this.baselineSettings.set(id, reading);
        continue;
      }
      const change = this.settingChanges.get(id);
      if (reading.value === start.value) {
        if (change) {
          this.settingChanges.delete(id);
          this.record('settingRestored', id);
        }
      } else if (!change || this.settings.get(id)?.value !== reading.value && this.settings.has(id)) {
        this.settingChanges.set(id, { at: new Date().toISOString(), status: 'pending' });
        const { added, removed } = listChanges(start.items, reading.items);
        this.record('settingChanged', id, [...added.map(item => `+${item}`), ...removed.map(item => `-${item}`)].join(', ').slice(0, 200));
        this.pushNotification(`setting:${shiftId}:${id}:${reading.value}`, 'app', 'settingChanged', id, '', 'apps', `setting-${id}`);
      }
    }
    this.settings = now;
  }

  public reviewSettings(ids: SettingId[]): void {
    for (const id of ids) {
      const change = this.settingChanges.get(id);
      if (change?.status !== 'pending') continue;
      change.status = 'reviewed';
      this.record('settingReviewed', id);
    }
  }

  public async openWindowsSetting(id: SettingId): Promise<void> {
    await this.host.openWindowsSetting?.(id);
  }

  private settingsState(): SystemSetting[] {
    if (!this.active) return [];
    return SETTING_IDS.flatMap((id): SystemSetting[] => {
      const reading = this.settings.get(id);
      const from = this.baselineSettings?.get(id);
      const change = this.settingChanges.get(id);
      if (!reading) return [];
      return [{ id, ...reading, ...(change && from ? { change: { ...change, from } } : {}) }];
    });
  }

  /** Records profiles that were opened or closed, and accounts that signed in or out, since the last check. */
  private recordBrowsers(sessions: BrowserAccountSummary[], before: BrowserAccountSummary[]): void {
    const names = new Map(sessions.filter(item => item.open).map(item => [`${item.browser}:${item.profileFolder}`, item]));
    for (const [key, item] of names) {
      if (!this.openProfileNames.has(key)) this.record('browserOpened', item.profileName, item.browserLabel);
    }
    for (const [key, label] of this.openProfileNames) {
      if (!names.has(key)) this.record('browserClosed', label.split('\n')[0], label.split('\n')[1]);
    }
    this.openProfileNames = new Map([...names].map(([key, item]) => [key, `${item.profileName}\n${item.browserLabel}`]));
    if (before.length === 0) return;
    const ids = new Set(sessions.map(item => item.id));
    const known = new Set(before.map(item => item.id));
    for (const item of sessions) if (!known.has(item.id)) this.record('accountSignedIn', item.maskedIdentity, item.browserLabel);
    for (const item of before) if (!ids.has(item.id)) this.record('accountSignedOut', item.maskedIdentity, item.browserLabel);
  }

  private async reconcileBrowsers(generation: number, shiftId: string, active: boolean, detectBrowsers: boolean) {
    const { readProfiles, ...liveBrowsers } = await (this.host.readBrowserActivity ?? inspectAllBrowsersActivity)(detectBrowsers);
    if (generation !== this.browserGeneration || shiftId !== this.shiftId || active !== this.active) return;

    // Opening a browser is routine and is shown on the Browsers page, not as a notification.
    // A notification is raised only when an account is signed in to a browser profile during the shift.
    const mergedSessions: BrowserAccountSummary[] = [];
    const actualProfiles = liveBrowsers.sessions.filter(session => session.verificationSource === 'browser-preferences');
    if (detectBrowsers && !this.browserBaselineReady) {
      this.baselineBrowserIds = new Set(actualProfiles.map(session => session.id));
      this.browserBaselineReady = true;
    }
    if (detectBrowsers && !this.knownAccounts) {
      // The first look: what was here before (or before the running shift) belongs to this computer.
      this.knownAccounts = new Set(this.active ? this.baselineBrowserIds : actualProfiles.map(session => session.id));
      this.saveConfig();
    }
    if (detectBrowsers) this.forgetSignedOut(readProfiles ?? [], actualProfiles);
    for (const sess of liveBrowsers.sessions) {
      // Only a profile opened during this shift can hold something the operator must review.
      const signedInNow = this.browserBaselineReady && !this.baselineBrowserIds.has(sess.id);
      if (this.active && (sess.open !== false || signedInNow)) this.openedBrowserSessionIds.add(sess.id);
      const status = this.clearedBrowserSessionIds.has(sess.id) ? 'cleared'
        : this.openedBrowserSessionIds.has(sess.id) ? 'detected' : 'idle';
      mergedSessions.push({ ...sess, status });
      if (this.active && status === 'detected' && sess.verificationSource === 'browser-preferences' &&
          !this.baselineBrowserIds.has(sess.id)) {
        this.pushNotification(
          `browser:${this.shiftId}:${sess.id}`,
          'browser',
          'browserAccount',
          sess.browserLabel,
          sess.maskedIdentity,
          'browsers', sess.id
        );
      }
    }

    if (this.active && detectBrowsers && liveBrowsers.lastCheckedAt) this.recordBrowsers(mergedSessions, this.cachedBrowsers.sessions);
    this.cachedBrowsers = {
      ...liveBrowsers,
      sessions: mergedSessions,
    };
  }

  /** An account of this computer that signed out is no longer one: whoever signs it in again must sign it out. */
  private forgetSignedOut(readProfiles: string[], sessions: BrowserAccountSummary[]): void {
    if (!this.knownAccounts) return;
    const present = new Set(sessions.map(session => session.id));
    const gone = [...this.knownAccounts].filter(id =>
      !present.has(id) && readProfiles.includes(id.split(':', 2).join(':')));
    if (gone.length === 0) return;
    for (const id of gone) this.knownAccounts.delete(id);
    this.saveConfig();
  }

  private async tickIdle(): Promise<void> {
    const status = this.getIdleState();
    if (status.phase === 'warning' && !this.warningShown) {
      this.warningShown = true;
      this.host.onWarning(true);
    } else if (status.phase !== 'warning' && this.warningShown) {
      this.warningShown = false;
      this.host.onWarning(false);
    }
    if (status.secondsUntilLock === 0 && this.active && this.protection.enabled && !this.locked && !this.locking) {
      await this.lockNow('idle-timeout');
    }
  }

  private getIdleState() {
    const raw = this.host.idleSeconds();
    const sinceReset = Math.floor((Date.now() - this.lastActivityMs) / 1000);
    const inputIdle = Number.isFinite(raw) && raw >= 0 ? Math.min(raw, sinceReset) : 0;
    const state = evaluateIdleState(computeEffectiveIdleWithGrace(inputIdle),
      { ...this.protection, enabled: this.active && this.protection.enabled }, this.locked, 'windows-input');
    return state.phase === 'locked' && !this.locked ? { ...state, phase: 'warning' as const } : state;
  }

  public recordActivity(): void {
    this.lastActivityMs = Date.now();
  }

  public setWindowsLocked(locked: boolean): void {
    if (locked !== this.locked) this.record(locked ? 'screenLocked' : 'screenUnlocked');
    if (locked) this.lockHistory();
    this.locked = locked;
    if (!locked) this.recordActivity();
  }

  private recordShiftSummary(endedAt: string): void {
    if (!this.startedAt) return;
    let filesKept = 0;
    let filesDeleted = 0;
    for (const f of this.filesMap.values()) {
      if (f.status === 'kept') filesKept += 1;
      if (f.status === 'deleted') filesDeleted += 1;
    }
    let appsReviewed = 0;
    for (const a of this.appsMap.values()) {
      if (a.status !== 'pending') appsReviewed += 1;
    }
    const browsersCleared = this.cachedBrowsers.sessions.filter((s) => s.status === 'cleared').length;

    this.shiftHistory.unshift({
      id: crypto.randomUUID(),
      shiftId: this.shiftId,
      operatorLabel: this.operatorLabel,
      operatorName: this.operatorName,
      startedAt: this.startedAt,
      endedAt,
      filesKept,
      filesDeleted,
      appsReviewed,
      browsersCleared,
      lockCount: this.lockCountInShift,
    });
    if (this.shiftHistory.length > 25) {
      this.shiftHistory = this.shiftHistory.slice(0, 25);
    }
    this.activity.keepOnly(this.shiftHistory.map(entry => entry.shiftId));
  }

  public startNewShift(operatorLabel?: string, operatorName?: string): void {
    if (this.active) return;
    this.lockHistory();
    this.saveConfig();
    this.shiftId = crypto.randomUUID();
    this.active = true;
    this.operatorLabel = operatorLabel?.trim().slice(0, 40) || resolveWorkstationLabel();
    this.operatorName = operatorName?.replace(/\s+/g, ' ').trim().slice(0, 40).trim() || undefined;
    this.startedAt = new Date().toISOString();
    this.endedAt = null;
    this.lockCountInShift = 0;
    this.filesMap.clear();
    this.appsMap.clear();
    this.notifications = [];
    this.notifiedKeys.clear();
    this.folderNotices.clear();
    this.newFolderCache.clear();
    this.clearedBrowserSessionIds.clear();
    this.openedBrowserSessionIds.clear();
    this.closedPeriods = [];
    this.baselineBrowserIds.clear();
    this.browserBaselineReady = false;
    this.baselineAppKeys.clear();
    this.appBaselineReady = false;
    this.appsInFlight = null;
    this.browsersInFlight = null;
    this.fileStability.clear();
    this.baselineApps.clear();
    this.missingApps.clear();
    this.settings = new Map();
    this.baselineSettings = null;
    this.settingChanges.clear();
    this.settingsInFlight = null;
    this.openProfileNames.clear();
    this.record('shiftStarted', this.operatorName ?? this.operatorLabel);
    // Files saved just after the previous shift ended belong to nobody's shift; this one shows them, marked.
    const to = Date.now();
    const from = Date.parse(this.shiftHistory[0]?.endedAt ?? '');
    this.gap = from < to && to - from <= BETWEEN_SHIFTS_MAX_MS ? { kind: 'between', from, to } : null;
    this.captureBaseline(this.shiftFilesSince());
    this.refreshWatchers();
    this.recordActivity();
    this.persistShift();
    void this.refreshBrowserAndAppMonitors().catch(console.error);
  }

  public endShift(): void {
    this.lockHistory();
    const endedAt = new Date().toISOString();
    if (this.active) {
      this.record('shiftEnded', this.operatorName ?? this.operatorLabel);
      this.recordShiftSummary(endedAt);
    }
    this.active = false;
    this.baselineGeneration += 1;
    this.baselineReady = true;
    this.endedAt = endedAt;
    this.filesMap.clear();
    this.appsMap.clear();
    this.notifications = [];
    this.fileStability.clear();
    this.clearedBrowserSessionIds.clear();
    this.saveConfig();
    this.persistShift();
  }

  public keepFile(id: string): DetectedFile | null {
    for (const file of this.filesMap.values()) {
      if (file.id === id) {
        file.status = 'kept';
        file.reviewedAt = new Date().toISOString();
        this.record('fileKept', file.name, file.folderLabel);
        return file;
      }
    }
    return null;
  }

  public keepFilesBatch(ids: string[]): number {
    const idSet = new Set(ids);
    let updated = 0;
    const now = new Date().toISOString();
    for (const file of this.filesMap.values()) {
      if (idSet.has(file.id) && file.status !== 'deleted') {
        file.status = 'kept';
        file.reviewedAt = now;
        this.record('fileKept', file.name, file.folderLabel);
        updated += 1;
      }
    }
    return updated;
  }

  public async deleteFilesBatchConfirmed(
    ids: string[],
    confirmed: boolean,
    permanent = false
  ): Promise<ActionResult & { deletedCount: number }> {
    if (!confirmed) {
      return { ...failure('confirmRequired', 'Explicit user confirmation is required before deletion.'), deletedCount: 0 };
    }
    let deletedCount = 0;
    let firstFailure: ActionResult | undefined;
    for (const id of new Set(ids)) {
      const res = await this.deleteFileConfirmed(id, true, permanent);
      if (res.ok) deletedCount += 1;
      else firstFailure ??= res;
    }
    return firstFailure ? { ...firstFailure, ok: false, deletedCount } : { ok: true, deletedCount };
  }

  public async deleteFileConfirmed(
    id: string,
    confirmed: boolean,
    permanent = false
  ): Promise<ActionResult & { file?: DetectedFile }> {
    if (!confirmed) {
      return failure('confirmRequired', 'Explicit user confirmation is required before deletion.');
    }

    let target: DetectedFile | undefined;
    for (const file of this.filesMap.values()) {
      if (file.id === id) {
        target = file;
        break;
      }
    }

    if (!target) {
      return failure('fileNotFound', 'File record not found in active shift.');
    }

    if (target.status === 'deleted') return { ok: true, file: target };
    const folder = this.watchedFolders.find(item => item.id === target.folderId && item.enabled);
    const root = folder ? watchedRoot(folder.path) : null;
    if (!folder || !root || !isPathInsideRoots(target.path, [root])) {
      return failure('fileOutsideFolders', 'The item is outside the enabled watch folders.');
    }

    if (isMissing(target.path)) {
      this.markFileRemoved(target);
      return { ok: true, file: target };
    }

    try {
      const stat = fs.lstatSync(target.path);
      const realFile = fs.realpathSync.native(target.path);
      const stamp = fileFingerprint(stat);
      const expectedId = crypto.createHash('sha1').update(target.path + stamp).digest('hex').slice(0, 20);
      if (!stat.isFile() || stat.isSymbolicLink() || !isPathInsideRoots(realFile, [root]) || target.id !== expectedId) {
        return failure('fileChanged', 'The file changed after detection. Review it again before removing it.');
      }
      if (permanent) fs.unlinkSync(realFile);
      else await this.host.trashItem(realFile);
      this.markFileRemoved(target);
      return { ok: true, file: target };
    } catch (err) {
      const code = (err as NodeJS.ErrnoException)?.code === 'ENOENT' ? 'fileChanged' : 'fileDeleteFailed';
      return failure(code, err instanceof Error ? err.message : 'Unable to delete file on disk.');
    }
  }

  public trustApp(id: string): DetectedApp | null {
    for (const app of this.appsMap.values()) {
      if (app.id === id) {
        app.status = 'trusted';
        app.reviewedAt = new Date().toISOString();
        this.record('appReviewed', app.name, app.publisher);
        if (!app.uninstalled) this.addTrustedItem('app', app.name, app.name);
        return app;
      }
    }
    return null;
  }

  public async removeAppConfirmed(
    id: string,
    confirmed: boolean
  ): Promise<ActionResult> {
    if (!confirmed) {
      return failure('confirmRequired', 'Explicit confirmation is required before removing an installer.');
    }
    for (const app of this.appsMap.values()) {
      if (app.id !== id) continue;
      if (app.linkedFileId) {
        const res = await this.deleteFileConfirmed(app.linkedFileId, true);
        if (!res.ok) return res;
        app.status = 'removed';
        app.reviewedAt = new Date().toISOString();
        return { ok: true };
      }
      await this.host.openInstalledApps();
      return { ok: true };
    }
    return failure('appNotFound', 'App record not found.');
  }

  public async clearBrowserSession(id: string, closeProcess: boolean): Promise<void> {
    this.clearedBrowserSessionIds.add(id);
    const target = this.cachedBrowsers.sessions.find((s) => s.id === id);
    if (closeProcess && target) {
      const result = await closeWindowsBrowser(target.browser);
      if (!result.closed) {
        this.clearedBrowserSessionIds.delete(id);
        throw new ActionError(result.code ?? 'browserCloseFailed', result.detail);
      }
    }
    if (target) this.record('browserReviewed', target.maskedIdentity, target.browserLabel);
    await this.refreshBrowserMonitor();
  }

  private leftKey(session: BrowserAccountSummary): string {
    return crypto.createHmac('sha256', this.leftKeySalt).update(`${session.browser}:${session.profileFolder}`).digest('hex').slice(0, 16);
  }

  private leftSessions(): BrowserAccountSummary[] {
    if (!this.browserAutoDetect || !this.knownAccounts) return [];
    return this.cachedBrowsers.sessions.filter(session =>
      session.verificationSource === 'browser-preferences' && !this.knownAccounts?.has(session.id));
  }

  /** Accounts that people signed in and did not sign out. The next shift cannot start until they are gone. */
  public leftAccounts(): LeftAccounts[] {
    const groups = new Map<string, LeftAccounts>();
    for (const session of this.leftSessions()) {
      const key = this.leftKey(session);
      const group = groups.get(key) ?? {
        key, browser: session.browser, browserLabel: session.browserLabel, count: 0, identities: [],
        shared: this.cachedBrowsers.sessions.some(other => this.knownAccounts?.has(other.id) && this.leftKey(other) === key),
      };
      group.count += 1;
      if (this.active) group.identities.push(session.maskedIdentity);
      groups.set(key, group);
    }
    return [...groups.values()];
  }

  public async openLeftAccount(key: string, action: BrowserProfileAction): Promise<void> {
    const target = this.leftSessions().find(session => this.leftKey(session) === key);
    await this.openBrowserProfile(target?.id ?? '', action);
  }

  /** The owner says that these accounts belong to this computer, so they may stay. */
  public keepLeftAccounts(key: string): void {
    for (const session of this.leftSessions()) if (this.leftKey(session) === key) this.knownAccounts?.add(session.id);
    this.saveConfig();
  }

  /** Opens the browser's own sign-out or clear-data page in the profile of a detected session. */
  public async openBrowserProfile(id: string, action: BrowserProfileAction): Promise<void> {
    const target = this.cachedBrowsers.sessions.find((s) => s.id === id);
    if (!target || !isSafeProfileFolder(target.profileFolder)) {
      throw new ActionError('browserSessionNotFound', 'Browser profile not found.');
    }
    const opened = this.host.openBrowserProfile
      ? await this.host.openBrowserProfile(target.browser, target.profileFolder, browserProfileTarget(target.browser, action))
      : false;
    if (!opened) throw new ActionError('browserOpenFailed', 'The browser could not be opened.');
  }

  public async clearAllBrowsers(closeProcess: boolean): Promise<void> {
    const browsersToClose = new Set<BrowserKind>();
    for (const s of this.cachedBrowsers.sessions) {
      if (s.status !== 'detected') continue;
      this.clearedBrowserSessionIds.add(s.id);
      this.record('browserReviewed', s.maskedIdentity, s.browserLabel);
      browsersToClose.add(s.browser);
    }
    if (closeProcess) {
      for (const b of browsersToClose) {
        const result = await closeWindowsBrowser(b);
        if (!result.closed) {
          for (const session of this.cachedBrowsers.sessions) {
            if (session.browser === b) this.clearedBrowserSessionIds.delete(session.id);
          }
          throw new ActionError(result.code ?? 'browserCloseFailed', result.detail);
        }
      }
    }
    await this.refreshBrowserAndAppMonitors();
  }

  public async setBrowserAutoDetect(enabled: boolean): Promise<void> {
    if (this.browserAutoDetect !== enabled) {
      this.browserAutoDetect = enabled;
      this.browserBaselineReady = false;
      this.browserGeneration++;
      this.browsersInFlight = null;
      this.saveConfig();
    }
    await this.refreshBrowserMonitor();
  }

  public addTrustedItem(kind: TrustedItem['kind'], value: string, label?: string): TrustedItem | null {
    const trimmed = value.trim();
    if (!trimmed) return null;
    const existing = this.trustedItems.find(
      (t) => t.kind === kind && t.value.toLowerCase() === trimmed.toLowerCase()
    );
    if (existing) return existing;

    const item: TrustedItem = {
      id: crypto.randomUUID(),
      kind,
      value: trimmed,
      label: (label || trimmed).trim().slice(0, 60),
      addedAt: new Date().toISOString(),
    };
    this.trustedItems.unshift(item);

    for (const f of this.filesMap.values()) {
      if (f.status === 'pending' && (this.isTrustedValue('file', f.name) || this.isTrustedValue('file', f.path))) {
        f.status = 'kept';
      }
    }
    for (const a of this.appsMap.values()) {
      if (a.status === 'pending' && !a.uninstalled && (this.isTrustedValue('app', a.name) || this.isTrustedValue('app', a.installPath))) {
        a.status = 'trusted';
      }
    }
    this.saveConfig();
    return item;
  }

  public removeTrustedItem(id: string): boolean {
    const before = this.trustedItems.length;
    this.trustedItems = this.trustedItems.filter((t) => t.id !== id);
    if (this.trustedItems.length !== before) this.saveConfig();
    return this.trustedItems.length !== before;
  }

  public markNotificationRead(id: string): void {
    const target = this.notifications.find((n) => n.id === id);
    if (target) target.read = true;
  }

  /** Removes one notification, or all of them. The files, apps and accounts themselves are not touched. */
  public clearNotifications(id?: string): void {
    this.notifications = id === undefined ? [] : this.notifications.filter((item) => item.id !== id);
    const left = new Set(this.notifications.map((item) => item.id));
    for (const [key, notice] of this.folderNotices) {
      if (left.has(notice.id)) continue;
      // More files in the same folder raise a new notification.
      this.folderNotices.delete(key);
      this.notifiedKeys.delete(key);
    }
  }

  public markAllNotificationsRead(): void {
    for (const n of this.notifications) {
      n.read = true;
    }
  }

  public startsWithWindows(): boolean {
    return this.background.runAtStartup;
  }

  public async updateBackgroundConfig(
    partial: Partial<Pick<BackgroundModeConfig, 'runAtStartup' | 'trayModeActive'>>
  ): Promise<void> {
    if (typeof partial.runAtStartup === 'boolean' && partial.runAtStartup !== this.background.runAtStartup) {
      this.host.applyStartup(partial.runAtStartup);
      this.background.runAtStartup = this.host.startupEnabled();
    }
    this.saveConfig();
  }

  public async completeCleanWizard(options: {
    keepFileIds: string[];
    deleteFileIds: string[];
    confirmDelete: boolean;
    trustAppIds: string[];
    reviewSettings: boolean;
    clearBrowsers: boolean;
    closeBrowsers: boolean;
    permanent: boolean;
    lockAfterClean: boolean;
  }): Promise<ActionResult> {
    if (options.deleteFileIds.length > 0 && !options.confirmDelete) {
      return failure('confirmRequired', 'Explicit confirmation required to delete selected files.');
    }
    if (options.keepFileIds.length > 0) {
      this.keepFilesBatch(options.keepFileIds);
    }
    if (options.deleteFileIds.length > 0) {
      const delRes = await this.deleteFilesBatchConfirmed(options.deleteFileIds, true, options.permanent);
      if (!delRes.ok) return delRes;
    }
    for (const appId of options.trustAppIds) {
      this.trustApp(appId);
    }
    if (options.reviewSettings) this.reviewSettings(SETTING_IDS);
    if (options.clearBrowsers) {
      await this.clearAllBrowsers(options.closeBrowsers);
    }
    this.markAllNotificationsRead();
    this.endShift();
    if (options.lockAfterClean) {
      const result = await this.lockNow('manual');
      if (!result.executed) return failure('lockFailed', result.detail);
    }
    return { ok: true };
  }

  /** True when these minutes would keep an unattended computer open for longer than now. */
  public lengthensAutoLock(minutes: unknown): boolean {
    if (minutes === undefined || !this.protection.enabled) return false;
    const current = this.protection.idleTimeoutMinutes;
    return validateTimeoutMinutes(minutes, current) > current;
  }

  public updateProtection(partial: Partial<ProtectionConfig>): ProtectionConfig {
    if (typeof partial.enabled === 'boolean') {
      this.protection.enabled = partial.enabled;
    }
    if (partial.idleTimeoutMinutes !== undefined) {
      this.protection.idleTimeoutMinutes = validateTimeoutMinutes(
        partial.idleTimeoutMinutes,
        this.protection.idleTimeoutMinutes
      );
    }
    if (partial.warningSeconds !== undefined) {
      this.protection.warningSeconds = validateWarningSeconds(
        partial.warningSeconds,
        this.protection.warningSeconds
      );
    }
    this.recordActivity();
    this.saveConfig();
    return { ...this.protection };
  }

  public async lockNow(reason: 'idle-timeout' | 'manual'): Promise<LockLogEntry> {
    if (this.locking || this.locked) return {
      id: crypto.randomUUID(), timestamp: new Date().toISOString(), mode: 'windows-native',
      reason, executed: false, detail: 'Windows locking is already in progress.',
    };
    this.locking = true;
    try {
      const outcome = await triggerWindowsLock();
      if (outcome.executed) this.lockCountInShift += 1;
      const entry: LockLogEntry = {
        id: crypto.randomUUID(), timestamp: new Date().toISOString(),
        mode: 'windows-native', reason, executed: outcome.executed, detail: outcome.detail,
      };
      this.lastLockEvent = entry;
      return entry;
    } finally {
      this.locking = false;
      this.recordActivity();
    }
  }

  public addWatchedFolder(
    folderPath: string,
    label?: string
  ): ActionResult & { folder?: WatchedFolder } {
    if (!path.isAbsolute(folderPath) || folderPath.startsWith('\\\\')) {
      return failure('invalidFolder', 'Choose an absolute path on a local drive.');
    }
    let resolved: string;
    try { resolved = fs.realpathSync.native(path.resolve(folderPath)); }
    catch { return failure('invalidFolder', 'The folder is unavailable.'); }
    const parsedRoot = path.parse(resolved).root;
    const appRoot = path.resolve(process.cwd());
    if (!resolved || resolved === parsedRoot || resolved === appRoot) {
      return failure('folderRefused', 'Refused: choose a specific user folder rather than drive root or app directory.');
    }
    if (!fs.existsSync(resolved)) {
      return failure('invalidFolder', 'Directory does not exist on disk.');
    }
    const stat = fs.statSync(resolved);
    if (!stat.isDirectory()) {
      return failure('invalidFolder', 'Provided path is not a directory.');
    }

    const existing = this.watchedFolders.find((f) => path.resolve(f.path) === resolved);
    if (existing) {
      existing.enabled = true;
      existing.exists = true;
      this.record('folderOn', existing.label);
      this.captureBaseline(this.shiftFilesSince());
      this.refreshWatchers();
      this.saveConfig();
      return { ok: true, folder: existing };
    }

    const folder: WatchedFolder = {
      id: crypto.createHash('sha1').update(resolved).digest('hex').slice(0, 10),
      label: sanitizeFolderLabel(label, resolved),
      path: resolved,
      enabled: true,
      exists: true,
    };
    this.watchedFolders.push(folder);
    this.record('folderOn', folder.label);
    this.captureBaseline(this.shiftFilesSince());
    this.refreshWatchers();
    this.saveConfig();
    return { ok: true, folder };
  }

  public toggleWatchedFolder(id: string, enabled?: boolean): WatchedFolder | null {
    const folder = this.watchedFolders.find((f) => f.id === id);
    if (!folder) return null;
    const next = enabled ?? !folder.enabled;
    if (next === folder.enabled) return folder;
    folder.enabled = next;
    this.record(next ? 'folderOn' : 'folderOff', folder.label);
    // Turned on during a shift: what was saved in it since the shift began is still part of the shift.
    if (next) this.captureBaseline(this.shiftFilesSince());
    this.refreshWatchers();
    this.saveConfig();
    return folder;
  }

  public removeWatchedFolder(id: string): boolean {
    const target = this.watchedFolders.find((f) => f.id === id);
    if (!target || target.systemFolder) return false;
    this.watchedFolders = this.watchedFolders.filter((f) => f.id !== id);
    this.record('folderOff', target.label);
    this.refreshWatchers();
    this.saveConfig();
    return true;
  }

  public getState(): ShiftSessionState {
    const idle = this.getIdleState();

    const files = Array.from(this.filesMap.values()).sort(
      (a, b) => new Date(b.detectedAt).getTime() - new Date(a.detectedAt).getTime()
    );
    const apps = Array.from(this.appsMap.values()).sort(
      (a, b) => new Date(b.detectedAt).getTime() - new Date(a.detectedAt).getTime()
    );

    return {
      shiftId: this.shiftId,
      active: this.active,
      operatorLabel: this.operatorLabel,
      operatorName: this.active ? this.operatorName : undefined,
      startedAt: this.startedAt,
      endedAt: this.endedAt,
      closedPeriods: this.active ? this.closedPeriods.map((period) => ({ ...period })) : [],
      platform: process.platform,
      windowsNativeLockSupported: process.platform === 'win32',
      watchedFolders: this.watchedFolders.map((f) => ({ ...f })),
      files,
      apps,
      settings: this.settingsState(),
      activity: this.active ? this.activity.read(this.shiftId, 30) : [],
      activityCount: this.active ? this.activity.count(this.shiftId) : 0,
      browsers: {
        ...this.cachedBrowsers,
        // Between shifts nobody holds the computer: no names of profiles or accounts.
        ...(this.active ? {} : {
          chrome: { ...this.cachedBrowsers.chrome, openProfiles: undefined },
          edge: { ...this.cachedBrowsers.edge, openProfiles: undefined },
        }),
        sessions: this.active ? this.cachedBrowsers.sessions.map((s) => ({ ...s })) : [],
      },
      leftAccounts: this.leftAccounts(),
      notifications: this.notifications.map((n) => ({ ...n })),
      trustedItems: this.trustedItems.map((t) => ({ ...t })),
      shiftHistory: this.historyLocked() ? [] : this.shiftHistory.map((h) => ({ ...h })),
      historyLocked: this.historyLocked(),
      completedShifts: this.shiftHistory.length,
      background: { ...this.background },
      protection: { ...this.protection },
      ownerSecurity: { pinEnabled: this.ownerPinEnabled() },
      idle,
      lastLockEvent: this.lastLockEvent,
    };
  }
}

export async function startServer(host: DesktopHost) {
  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy',
      "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'");
    next();
  });
  app.use('/api', (req, res, next) => {
    const token = Buffer.from(req.get('x-zamudesk-access') ?? '');
    const expected = Buffer.from(host.token);
    if (token.length !== expected.length || !crypto.timingSafeEqual(token, expected)) {
      res.status(403).json({ error: 'Local desktop session required.' });
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    next();
  });
  app.use(express.json({ limit: '256kb' }));
  const manager = new ShiftManager(host);

  /**
   * Optional owner PIN: when set, ending a running shift, switching monitoring off, and reading or clearing history need it.
   * Without a PIN every action is allowed as before.
   */
  const requireOwnerPin = (req: express.Request, res: express.Response): boolean => {
    const gate = manager.checkOwnerPin(req.body?.pin);
    if (gate === 'ok') return true;
    if (gate === 'locked') {
      res.status(429).json({
        error: 'Too many wrong PIN attempts. Try again later.',
        code: 'pinLocked',
        retryAfterSeconds: manager.pinLockSeconds(),
      });
      return false;
    }
    res.status(403).json({
      error: gate === 'missing' ? 'Owner PIN required.' : 'Owner PIN incorrect.',
      code: gate === 'missing' ? 'pinRequired' : 'pinInvalid',
    });
    return false;
  };

  app.get('/api/state', (_req, res) => {
    res.json(manager.getState());
  });

  app.post('/api/shift/start', async (req, res) => {
    if (!manager.hasActiveShift()) {
      await manager.refreshBrowserMonitor().catch(console.error);
      if (manager.leftAccounts().length > 0) {
        res.status(409).json({ error: 'An account of an earlier person is still signed in.', code: 'accountsLeft' });
        return;
      }
    }
    const operatorLabel = typeof req.body?.operatorLabel === 'string' ? req.body.operatorLabel : undefined;
    const operatorName = typeof req.body?.operatorName === 'string' ? req.body.operatorName : undefined;
    manager.startNewShift(operatorLabel, operatorName);
    res.json(manager.getState());
  });

  app.post('/api/shift/end', (req, res) => {
    if (manager.hasActiveShift() && !requireOwnerPin(req, res)) return;
    manager.endShift();
    res.json(manager.getState());
  });

  app.post('/api/history/open', (req, res) => {
    if (!requireOwnerPin(req, res)) return;
    manager.openHistory();
    res.json(manager.getState());
  });

  app.post('/api/history/lock', (_req, res) => {
    manager.lockHistory();
    res.json(manager.getState());
  });

  app.post('/api/history/clear', (req, res) => {
    if (manager.ownerPinEnabled() && !requireOwnerPin(req, res)) return;
    manager.clearShiftHistory();
    res.json(manager.getState());
  });

  app.post('/api/shift/complete-clean', async (req, res) => {
    if (manager.hasActiveShift() && !requireOwnerPin(req, res)) return;
    const body = req.body || {};
    const result = await manager.completeCleanWizard({
      keepFileIds: Array.isArray(body.keepFileIds) ? body.keepFileIds.filter((x: unknown): x is string => typeof x === 'string') : [],
      deleteFileIds: Array.isArray(body.deleteFileIds) ? body.deleteFileIds.filter((x: unknown): x is string => typeof x === 'string') : [],
      confirmDelete: body.confirmDelete === true,
      trustAppIds: Array.isArray(body.trustAppIds) ? body.trustAppIds.filter((x: unknown): x is string => typeof x === 'string') : [],
      reviewSettings: body.reviewSettings === true,
      clearBrowsers: body.clearBrowsers === true,
      closeBrowsers: body.closeBrowsers === true,
      permanent: body.permanent === true,
      lockAfterClean: body.lockAfterClean === true,
    });
    if (!result.ok) {
      res.status(400).json({ error: result.error || 'Clean wizard failed', code: result.code ?? 'generic' });
      return;
    }
    res.json(manager.getState());
  });

  app.post('/api/files/scan', async (_req, res) => {
    await manager.scanFolders(true);
    await manager.refreshBrowserAndAppMonitors();
    res.json(manager.getState());
  });

  app.post('/api/files/keep', (req, res) => {
    const id = typeof req.body?.id === 'string' ? req.body.id : '';
    const updated = manager.keepFile(id);
    if (!updated) {
      res.status(404).json({ error: 'File not found', code: 'fileNotFound' });
      return;
    }
    res.json(manager.getState());
  });

  app.post('/api/files/keep-batch', (req, res) => {
    const ids = Array.isArray(req.body?.ids)
      ? req.body.ids.filter((x: unknown): x is string => typeof x === 'string')
      : [];
    manager.keepFilesBatch(ids);
    res.json(manager.getState());
  });

  app.post('/api/files/delete', async (req, res) => {
    const id = typeof req.body?.id === 'string' ? req.body.id : '';
    const confirmed = req.body?.confirmed === true;
    const result = await manager.deleteFileConfirmed(id, confirmed, req.body?.permanent === true);
    if (!result.ok) {
      res.status(400).json({ error: result.error || 'Delete rejected', code: result.code ?? 'generic' });
      return;
    }
    res.json(manager.getState());
  });

  app.post('/api/files/delete-batch', async (req, res) => {
    const ids = Array.isArray(req.body?.ids)
      ? req.body.ids.filter((x: unknown): x is string => typeof x === 'string')
      : [];
    const confirmed = req.body?.confirmed === true;
    const result = await manager.deleteFilesBatchConfirmed(ids, confirmed, req.body?.permanent === true);
    if (!result.ok) {
      res.status(400).json({ error: result.error || 'Batch delete rejected', code: result.code ?? 'generic' });
      return;
    }
    res.json(manager.getState());
  });

  app.post('/api/apps/trust', (req, res) => {
    const id = typeof req.body?.id === 'string' ? req.body.id : '';
    const updated = manager.trustApp(id);
    if (!updated) {
      res.status(404).json({ error: 'App not found', code: 'appNotFound' });
      return;
    }
    res.json(manager.getState());
  });

  app.post('/api/apps/remove', async (req, res) => {
    const id = typeof req.body?.id === 'string' ? req.body.id : '';
    const confirmed = req.body?.confirmed === true;
    const result = await manager.removeAppConfirmed(id, confirmed);
    if (!result.ok) {
      res.status(400).json({ error: result.error || 'App removal rejected', code: result.code ?? 'generic' });
      return;
    }
    res.json(manager.getState());
  });

  app.post('/api/settings/review', (req, res) => {
    const ids: unknown[] = Array.isArray(req.body?.ids) ? req.body.ids : [];
    manager.reviewSettings(SETTING_IDS.filter(id => ids.includes(id)));
    res.json(manager.getState());
  });

  app.post('/api/settings/open', async (req, res) => {
    const id = SETTING_IDS.find(item => item === req.body?.id);
    if (id) await manager.openWindowsSetting(id);
    res.json(manager.getState());
  });

  app.get('/api/activity/:shiftId', (req, res) => {
    if (!manager.canReadActivity(req.params.shiftId)) {
      res.status(403).json({ error: 'Owner PIN required.', code: 'pinRequired' });
      return;
    }
    res.json(manager.shiftActivity(req.params.shiftId));
  });

  app.post('/api/browsers/refresh', async (_req, res) => {
    await manager.refreshBrowserMonitor();
    res.json(manager.getState());
  });

  app.post('/api/accounts/open', async (req, res) => {
    const key = typeof req.body?.key === 'string' ? req.body.key : '';
    const action = req.body?.action;
    if (!key || !isBrowserProfileAction(action)) {
      res.status(400).json({ error: 'Browser profile not found.', code: 'browserSessionNotFound' });
      return;
    }
    await manager.openLeftAccount(key, action);
    res.json(manager.getState());
  });

  app.post('/api/accounts/keep', (req, res) => {
    if (!requireOwnerPin(req, res)) return;
    manager.keepLeftAccounts(typeof req.body?.key === 'string' ? req.body.key : '');
    res.json(manager.getState());
  });

  app.post('/api/browsers/toggle', async (req, res) => {
    const enabled = req.body?.enabled === true;
    // Switching the check off would also be a way around an account that is still signed in.
    if (!enabled && (manager.hasActiveShift() || manager.leftAccounts().length > 0) && !requireOwnerPin(req, res)) return;
    await manager.setBrowserAutoDetect(enabled);
    res.json(manager.getState());
  });

  app.post('/api/browsers/clear', async (req, res) => {
    const id = typeof req.body?.id === 'string' ? req.body.id : '';
    const closeProcess = req.body?.closeProcess === true;
    if (id) {
      await manager.clearBrowserSession(id, closeProcess);
    } else {
      await manager.clearAllBrowsers(closeProcess);
    }
    res.json(manager.getState());
  });

  app.post('/api/browsers/open-profile', async (req, res) => {
    const id = typeof req.body?.id === 'string' ? req.body.id : '';
    const action = req.body?.action;
    if (!id || !isBrowserProfileAction(action)) {
      res.status(400).json({ error: 'Browser profile not found.', code: 'browserSessionNotFound' });
      return;
    }
    await manager.openBrowserProfile(id, action);
    res.json(manager.getState());
  });

  app.post('/api/notifications/read', (req, res) => {
    const id = typeof req.body?.id === 'string' ? req.body.id : '';
    if (id) manager.markNotificationRead(id);
    res.json(manager.getState());
  });

  app.post('/api/notifications/read-all', (_req, res) => {
    manager.markAllNotificationsRead();
    res.json(manager.getState());
  });

  app.post('/api/notifications/clear', (req, res) => {
    const id: unknown = req.body?.id;
    if (id === undefined || typeof id === 'string') manager.clearNotifications(id);
    res.json(manager.getState());
  });

  app.post('/api/trusted', (req, res) => {
    const kind =
      req.body?.kind === 'app' || req.body?.kind === 'folder' || req.body?.kind === 'file'
        ? req.body.kind
        : 'file';
    const value = typeof req.body?.value === 'string' ? req.body.value : '';
    const label = typeof req.body?.label === 'string' ? req.body.label : undefined;
    const item = manager.addTrustedItem(kind, value, label);
    if (!item) {
      res.status(400).json({ error: 'Provide a valid file, folder, or app name.', code: 'trustedInvalid' });
      return;
    }
    res.json(manager.getState());
  });

  app.delete('/api/trusted/:id', (req, res) => {
    manager.removeTrustedItem(req.params.id);
    res.json(manager.getState());
  });

  app.post('/api/background', async (req, res) => {
    // Without it, nothing is watched after a restart until somebody opens ZamuVault, so the owner decides at any time.
    const switchingOff = req.body?.runAtStartup === false && manager.startsWithWindows();
    if (switchingOff && manager.ownerPinEnabled() && !requireOwnerPin(req, res)) return;
    await manager.updateBackgroundConfig(req.body || {});
    res.json(manager.getState());
  });

  app.post('/api/folders', (req, res) => {
    const folderPath = typeof req.body?.path === 'string' ? req.body.path : '';
    const label = typeof req.body?.label === 'string' ? req.body.label : undefined;
    const result = manager.addWatchedFolder(folderPath, label);
    if (!result.ok) {
      res.status(400).json({ error: result.error, code: result.code ?? 'generic' });
      return;
    }
    res.json(manager.getState());
  });

  app.post('/api/folders/:id/toggle', (req, res) => {
    const enabled = typeof req.body?.enabled === 'boolean' ? req.body.enabled : undefined;
    const folder = manager.findWatchedFolder(req.params.id);
    const switchingOff = Boolean(folder?.enabled) && (enabled === undefined || enabled === false);
    if (switchingOff && manager.hasActiveShift() && !requireOwnerPin(req, res)) return;
    const updated = manager.toggleWatchedFolder(req.params.id, enabled);
    if (!updated) {
      res.status(404).json({ error: 'Folder not found', code: 'folderNotFound' });
      return;
    }
    res.json(manager.getState());
  });

  app.delete('/api/folders/:id', (req, res) => {
    if (manager.hasActiveShift() && !requireOwnerPin(req, res)) return;
    const ok = manager.removeWatchedFolder(req.params.id);
    if (!ok) {
      res.status(400).json({ error: 'Cannot remove folder', code: 'folderRemoveRefused' });
      return;
    }
    res.json(manager.getState());
  });

  app.post('/api/protection', (req, res) => {
    // During a shift, switching auto-lock off or making it wait longer is the owner's decision.
    const loosens = req.body?.enabled === false || manager.lengthensAutoLock(req.body?.idleTimeoutMinutes);
    if (loosens && manager.hasActiveShift() && !requireOwnerPin(req, res)) return;
    manager.updateProtection(req.body || {});
    res.json(manager.getState());
  });

  // The backup holds the shift history too.
  app.post('/api/settings/export', (req, res) => {
    if (!requireOwnerPin(req, res)) return;
    res.json(manager.exportSettings());
  });

  app.post('/api/settings/import', (req, res) => {
    if (manager.ownerPinEnabled() && !requireOwnerPin(req, res)) return;
    const result = manager.importSettings(req.body?.backup);
    if (!result.ok) {
      res.status(400).json({ error: result.error || 'Import rejected', code: result.code ?? 'generic' });
      return;
    }
    res.json(manager.getState());
  });

  app.post('/api/security/pin', (req, res) => {
    const result = manager.setOwnerPin(req.body?.newPin, req.body?.currentPin);
    if (!result.ok) {
      res.status(400).json({ error: result.error || 'PIN rejected', code: result.code ?? 'generic' });
      return;
    }
    res.json(manager.getState());
  });

  app.post('/api/security/pin/remove', (req, res) => {
    const result = manager.removeOwnerPin(req.body?.pin);
    if (!result.ok) {
      res.status(400).json({ error: result.error || 'PIN rejected', code: result.code ?? 'generic' });
      return;
    }
    res.json(manager.getState());
  });

  app.post('/api/activity/ping', (_req, res) => {
    manager.recordActivity();
    res.json(manager.getState());
  });

  app.post('/api/lock', async (_req, res) => {
    const result = await manager.lockNow('manual');
    if (!result.executed) { res.status(503).json({ error: result.detail, code: 'lockFailed' }); return; }
    res.json(manager.getState());
  });

  app.use('/api', (_req, res) => { res.status(404).json({ error: 'Action unavailable.', code: 'generic' }); });
  app.use(express.static(host.rendererDirectory));
  app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    if (error instanceof ActionError) {
      res.status(400).json({ error: error.message, code: error.code });
      return;
    }
    console.error(error);
    res.status(400).json({ error: 'ZamuVault could not complete that action.', code: 'generic' });
  });

  const server = await new Promise<Server>((resolve, reject) => {
    const instance = app.listen(0, '127.0.0.1', () => resolve(instance));
    instance.once('error', reject);
  }).catch(error => { manager.dispose(); throw error; });
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Local service unavailable.');
  return {
    url: `http://127.0.0.1:${address.port}`,
    setWindowsLocked: (locked: boolean) => manager.setWindowsLocked(locked),
    recordPower: (kind: 'computerSlept' | 'computerWoke') => manager.recordPower(kind),
    resumeDownloads: () => manager.toggleWatchedFolder('win-downloads', true),
    close: () => { manager.dispose(); server.close(); },
  };
}


