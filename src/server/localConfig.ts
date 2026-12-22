import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import type {
  ClosedPeriod,
  DetectedApp, DetectedFile, NotificationItem, ProtectionConfig, SettingId, SettingReading, ShiftHistoryEntry,
  TrustedItem, WatchedFolder,
} from '../shared/types';
import { SETTING_IDS } from '../shared/systemSettings';
import type { OsInstalledAppSnapshot } from './windowsHost';

/** Salted scrypt hash of the optional owner PIN. The PIN itself is never stored or exported. */
export interface OwnerPinRecord {
  salt: string;
  hash: string;
}

export interface LocalConfig {
  watchedFolders?: WatchedFolder[];
  trustedItems?: TrustedItem[];
  shiftHistory?: ShiftHistoryEntry[];
  browserAutoDetect?: boolean;
  protection?: ProtectionConfig;
  ownerPin?: OwnerPinRecord;
  /** Browser accounts that belong to this computer (masked session ids); any other one was left by a person. */
  knownAccounts?: string[];
  /** The set of standard folders this file already knows; see DEFAULT_FOLDERS_VERSION in server.ts. */
  foldersVersion?: number;
}

function isRecord(x: unknown): x is Record<string, unknown> {
  return x !== null && typeof x === 'object' && !Array.isArray(x);
}

function isFolder(x: unknown): x is WatchedFolder {
  return isRecord(x) && typeof x.id === 'string' && typeof x.label === 'string' &&
    typeof x.path === 'string' && path.isAbsolute(x.path) && path.parse(x.path).root !== x.path &&
    !x.path.startsWith('\\\\') && typeof x.enabled === 'boolean';
}

function isTrusted(x: unknown): x is TrustedItem {
  return isRecord(x) && typeof x.id === 'string' && typeof x.value === 'string' &&
    typeof x.label === 'string' && typeof x.addedAt === 'string' &&
    (x.kind === 'app' || x.kind === 'file' || x.kind === 'folder');
}

function isShift(x: unknown): x is ShiftHistoryEntry {
  if (!isRecord(x)) return false;
  return ['id','shiftId','operatorLabel','startedAt','endedAt'].every(key => typeof x[key] === 'string') &&
    (x.operatorName === undefined || typeof x.operatorName === 'string') &&
    ['filesKept','filesDeleted','appsReviewed','browsersCleared','lockCount'].every(key => typeof x[key] === 'number');
}

function isOwnerPinRecord(x: unknown): x is OwnerPinRecord {
  return isRecord(x) && typeof x.salt === 'string' && typeof x.hash === 'string' &&
    /^[0-9a-f]{16,128}$/.test(x.salt) && /^[0-9a-f]{32,256}$/.test(x.hash);
}

/** Settings that can be exported to a backup file and restored on this or another PC (never the owner PIN). */
export interface SanitizedSettings {
  watchedFolders: WatchedFolder[];
  trustedItems: TrustedItem[];
  shiftHistory: ShiftHistoryEntry[];
  browserAutoDetect: boolean;
  protection: ProtectionConfig;
  runAtStartup: boolean;
}

/** Validates the contents of a settings backup file. Returns null when the file is not a ZamuVault backup. */
export function sanitizeSettingsBackup(value: unknown): SanitizedSettings | null {
  if (!isRecord(value) || value.app !== 'ZamuVault' || value.kind !== 'settings-backup' || value.version !== 1) {
    return null;
  }
  const s = value.settings;
  if (!isRecord(s)) return null;
  const { watchedFolders, trustedItems, shiftHistory, browserAutoDetect, protection, runAtStartup } = s;
  if (!Array.isArray(watchedFolders) || !Array.isArray(trustedItems) || !Array.isArray(shiftHistory)) return null;
  if (typeof browserAutoDetect !== 'boolean' || typeof runAtStartup !== 'boolean') return null;
  if (!isRecord(protection) || typeof protection.enabled !== 'boolean' ||
      typeof protection.idleTimeoutMinutes !== 'number' || !Number.isFinite(protection.idleTimeoutMinutes) ||
      typeof protection.warningSeconds !== 'number' || !Number.isFinite(protection.warningSeconds)) return null;
  if (!watchedFolders.every(isFolder) || !trustedItems.every(isTrusted) || !shiftHistory.every(isShift)) return null;
  if (watchedFolders.length > 50 || trustedItems.length > 1000 || shiftHistory.length > 25) return null;
  return {
    watchedFolders: watchedFolders.map(folder => ({ ...folder, exists: fs.existsSync(folder.path) })),
    trustedItems: trustedItems.map(item => ({ ...item })),
    shiftHistory: shiftHistory.map(entry => ({ ...entry })),
    browserAutoDetect,
    protection: {
      enabled: protection.enabled,
      idleTimeoutMinutes: protection.idleTimeoutMinutes,
      warningSeconds: protection.warningSeconds,
    },
    runAtStartup,
  };
}

/** Reads a JSON file, also when an editor saved it with a UTF-8 byte order mark (Notepad, PowerShell 5). */
function readJson(file: string): unknown {
  return JSON.parse(fs.readFileSync(file, 'utf-8').replace(/^\uFEFF/, ''));
}

export function readConfig(file: string): LocalConfig {
  if (!fs.existsSync(file)) return {};
  try {
    const value = readJson(file);
    if (!isRecord(value)) return {};
    const p = value.protection;
    return {
      watchedFolders: Array.isArray(value.watchedFolders) ? value.watchedFolders.filter(isFolder) : undefined,
      trustedItems: Array.isArray(value.trustedItems) ? value.trustedItems.filter(isTrusted) : undefined,
      shiftHistory: Array.isArray(value.shiftHistory) ? value.shiftHistory.filter(isShift).slice(0, 25) : undefined,
      browserAutoDetect: value.browserAutoDetect === true,
      protection: isRecord(p) && typeof p.enabled === 'boolean' && typeof p.idleTimeoutMinutes === 'number' &&
        typeof p.warningSeconds === 'number' ? {
          enabled: p.enabled, idleTimeoutMinutes: p.idleTimeoutMinutes, warningSeconds: p.warningSeconds,
        } : undefined,
      foldersVersion: typeof value.foldersVersion === 'number' ? value.foldersVersion : undefined,
      knownAccounts: isStringArray(value.knownAccounts) ? value.knownAccounts.slice(0, 500) : undefined,
      ownerPin: isOwnerPinRecord(value.ownerPin) ? { salt: value.ownerPin.salt, hash: value.ownerPin.hash } : undefined,
    };
  } catch (error) {
    console.error('Could not load ZamuVault preferences:', error);
    return {};
  }
}

export function writeJsonAtomic(file: string, value: unknown, indent?: number): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temp = `${file}.${randomUUID()}.tmp`;
  try {
    fs.writeFileSync(temp, JSON.stringify(value, null, indent), { encoding: 'utf-8', mode: 0o600, flag: 'wx' });
    fs.renameSync(temp, file);
  } finally {
    if (fs.existsSync(temp)) fs.unlinkSync(temp);
  }
}

export function writeConfig(file: string, config: LocalConfig): void {
  writeJsonAtomic(file, config, 2);
}

/**
 * The shift that is running, saved next to config.json so that it survives ZamuVault closing: an
 * update (the setup closes the app), a restart of Windows, or a crash. The file exists only while a
 * shift runs.
 */
export interface StoredShift {
  version: 1;
  shiftId: string;
  operatorLabel: string;
  operatorName?: string;
  startedAt: string;
  lockCount: number;
  files: DetectedFile[];
  /** Detected apps with their internal keys (registry/Store key, or installer:<path>). */
  apps: Array<[string, DetectedApp]>;
  notifications: NotificationItem[];
  notifiedKeys: string[];
  /** New-folder notification keys and the id of their notification, so later files raise its count. */
  folderNotices: Array<[string, string]>;
  /** Apps and browser accounts present when the shift started; null when not read yet. */
  baselineAppKeys: string[] | null;
  baselineBrowserIds: string[] | null;
  /** The programs behind baselineAppKeys, and the Windows settings, as they were when the shift started. */
  baselineApps: OsInstalledAppSnapshot[] | null;
  baselineSettings: Array<[SettingId, SettingReading]> | null;
  settingChanges: Array<[SettingId, { at: string; status: 'pending' | 'reviewed' }]>;
  clearedBrowserSessionIds: string[];
  /** Browser accounts whose profile was opened during the shift. */
  openedBrowserSessionIds: string[];
  /** Last moment ZamuVault was known to run: every minute, and exactly when it closes. */
  lastAliveAt: string | null;
  closedPeriods: ClosedPeriod[];
}

const isString = (x: unknown): x is string => typeof x === 'string';
const isStringArray = (x: unknown): x is string[] => Array.isArray(x) && x.every(isString);

function isDetectedFile(x: unknown): x is DetectedFile {
  return isRecord(x) && ['id', 'name', 'path', 'folderId', 'folderLabel', 'detectedAt', 'modifiedAt'].every(key => isString(x[key])) &&
    typeof x.sizeBytes === 'number' && (x.status === 'pending' || x.status === 'kept' || x.status === 'deleted') &&
    path.isAbsolute(x.path as string);
}

function isDetectedApp(x: unknown): x is DetectedApp {
  return isRecord(x) && ['id', 'name', 'appType', 'installPath', 'publisher', 'detectedAt', 'source'].every(key => isString(x[key])) &&
    (x.status === 'pending' || x.status === 'trusted' || x.status === 'removed');
}

function isNotification(x: unknown): x is NotificationItem {
  return isRecord(x) && ['id', 'kind', 'titleKey', 'subject', 'detail', 'targetSection', 'createdAt'].every(key => isString(x[key])) &&
    typeof x.read === 'boolean';
}

const isSettingId = (x: string): x is SettingId => (SETTING_IDS as string[]).includes(x);
const isReading = (x: unknown): x is SettingReading => isRecord(x) && isString(x.value) && isStringArray(x.items);

function isAppSnapshot(x: unknown): x is OsInstalledAppSnapshot {
  return isRecord(x) && ['key', 'name', 'installPath', 'publisher', 'appType', 'source'].every(key => isString(x[key]));
}

function isClosedPeriod(x: unknown): x is ClosedPeriod {
  return isRecord(x) && [x.from, x.to].every(value => isString(value) && !Number.isNaN(Date.parse(value)));
}

export function shiftFileFor(configFile: string): string {
  return path.join(path.dirname(configFile), 'active-shift.json');
}

export function readActiveShift(file: string): StoredShift | null {
  if (!fs.existsSync(file)) return null;
  try {
    const value = readJson(file);
    if (!isRecord(value) || value.version !== 1 || !isString(value.shiftId) || !isString(value.operatorLabel) ||
        !isString(value.startedAt) || Number.isNaN(Date.parse(value.startedAt))) return null;
    const pairs = (x: unknown) => Array.isArray(x) ? x.filter((pair): pair is [string, unknown] =>
      Array.isArray(pair) && pair.length === 2 && isString(pair[0])) : [];
    return {
      version: 1,
      shiftId: value.shiftId,
      operatorLabel: value.operatorLabel.slice(0, 40),
      ...(isString(value.operatorName) ? { operatorName: value.operatorName.slice(0, 40) } : {}),
      startedAt: value.startedAt,
      lockCount: typeof value.lockCount === 'number' ? value.lockCount : 0,
      files: Array.isArray(value.files) ? value.files.filter(isDetectedFile) : [],
      apps: pairs(value.apps).filter((pair): pair is [string, DetectedApp] => isDetectedApp(pair[1])),
      notifications: Array.isArray(value.notifications) ? value.notifications.filter(isNotification).slice(0, 60) : [],
      notifiedKeys: isStringArray(value.notifiedKeys) ? value.notifiedKeys : [],
      folderNotices: pairs(value.folderNotices).filter((pair): pair is [string, string] => isString(pair[1])),
      baselineAppKeys: isStringArray(value.baselineAppKeys) ? value.baselineAppKeys : null,
      baselineBrowserIds: isStringArray(value.baselineBrowserIds) ? value.baselineBrowserIds : null,
      baselineApps: Array.isArray(value.baselineApps) ? value.baselineApps.filter(isAppSnapshot) : null,
      baselineSettings: Array.isArray(value.baselineSettings)
        ? pairs(value.baselineSettings).filter((pair): pair is [SettingId, SettingReading] => isSettingId(pair[0]) && isReading(pair[1]))
        : null,
      settingChanges: pairs(value.settingChanges).filter(
        (pair): pair is [SettingId, { at: string; status: 'pending' | 'reviewed' }] => isSettingId(pair[0]) &&
          isRecord(pair[1]) && isString(pair[1].at) && (pair[1].status === 'pending' || pair[1].status === 'reviewed')),
      clearedBrowserSessionIds: isStringArray(value.clearedBrowserSessionIds) ? value.clearedBrowserSessionIds : [],
      openedBrowserSessionIds: isStringArray(value.openedBrowserSessionIds) ? value.openedBrowserSessionIds : [],
      lastAliveAt: isString(value.lastAliveAt) && !Number.isNaN(Date.parse(value.lastAliveAt)) ? value.lastAliveAt : null,
      closedPeriods: Array.isArray(value.closedPeriods) ? value.closedPeriods.filter(isClosedPeriod).slice(-50) : [],
    };
  } catch (error) {
    console.error('Could not load the running ZamuVault shift:', error);
    return null;
  }
}

/** Saves the running shift, or removes the file when no shift runs (null). */
export function writeActiveShift(file: string, shift: StoredShift | null): void {
  if (shift) writeJsonAtomic(file, shift);
  else fs.rmSync(file, { force: true });
}
