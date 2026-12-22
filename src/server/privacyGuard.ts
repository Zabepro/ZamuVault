import { createHash } from 'node:crypto';
import path from 'node:path';
import type { AppInstallType, BrowserKind } from '../shared/types';

const FORBIDDEN_BROWSER_FILES = new Set([
  'login data',
  'login data for account',
  'cookies',
  'local state',
  'web data',
  'history',
  'top sites',
  'shortcuts',
  'network action predictor',
  'extension cookies',
  'favoretes',
  'favicons',
  'bookmarks',
]);

/**
 * Normalizes and verifies that candidatePath is strictly inside one of allowedRoots.
 * Rejects root equality itself so directories themselves cannot be deleted as files.
 */
export function isPathInsideRoots(candidatePath: string, allowedRoots: string[]): boolean {
  if (!candidatePath || typeof candidatePath !== 'string') return false;
  const resolvedCandidate = path.resolve(candidatePath);

  for (const root of allowedRoots) {
    if (!root || typeof root !== 'string') continue;
    const resolvedRoot = path.resolve(root);
    const rootPrefix = resolvedRoot.endsWith(path.sep) ? resolvedRoot : resolvedRoot + path.sep;
    const candidateCompare = process.platform === 'win32' ? resolvedCandidate.toLowerCase() : resolvedCandidate;
    const prefixCompare = process.platform === 'win32' ? rootPrefix.toLowerCase() : rootPrefix;
    if (candidateCompare.startsWith(prefixCompare)) {
      return true;
    }
  }
  return false;
}

/**
 * Guards against ever touching sensitive Chrome or Edge credential, cookie, history, or token storage.
 */
export function isForbiddenSensitiveBrowserArtifact(filePath: string): boolean {
  if (!filePath || typeof filePath !== 'string') return true;
  const normalized = filePath.replace(/\\/g, '/').toLowerCase();
  const baseName = path.posix.basename(normalized);
  if (FORBIDDEN_BROWSER_FILES.has(baseName.replace(/-(wal|shm|journal)$/, ''))) return true;
  if (normalized.includes('/network/cookies')) return true;
  if (normalized.includes('/local storage/')) return true;
  if (normalized.includes('/session storage/')) return true;
  if (normalized.includes('/indexeddb/')) return true;
  if (normalized.includes('token')) return true;
  if (normalized.includes('password')) return true;
  return false;
}

export const isForbiddenSensitiveEdgeArtifact = isForbiddenSensitiveBrowserArtifact;

/**
 * Masks an email or account identifier for shoulder-surfing protection on a shared PC.
 */
export function maskIdentity(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return 'Active Profile';
  const atIndex = trimmed.indexOf('@');
  if (atIndex > 0) {
    const local = trimmed.slice(0, atIndex);
    const domain = trimmed.slice(atIndex + 1);
    if (local.length <= 2) {
      return `${local[0]}***@${domain}`;
    }
    return `${local[0]}***${local[local.length - 1]}@${domain}`;
  }
  if (trimmed.length <= 3) return `${trimmed[0]}**`;
  return `${trimmed.slice(0, 2)}***${trimmed.slice(-1)}`;
}

/** Tells apart two accounts that look the same once masked, without keeping the address itself. */
export function identityTag(raw: string): string {
  return createHash('sha256').update(`zamuvault:${raw.trim().toLowerCase()}`).digest('hex').slice(0, 10);
}

export interface SanitizedBrowserPref {
  browser: BrowserKind;
  profileName: string;
  syncActive: boolean;
  accounts: Array<{
    profileName: string;
    maskedIdentity: string;
    tag: string;
    syncActive: boolean;
  }>;
}

/**
 * Extracts ONLY non-sensitive display metadata from Chrome or Edge Preferences JSON.
 * Never extracts tokens, cookies, passwords, browsing URLs, or auth headers.
 */
export function sanitizeBrowserPreferences(
  rawJson: unknown,
  browser: BrowserKind = 'edge'
): SanitizedBrowserPref {
  if (!rawJson || typeof rawJson !== 'object') {
    return { browser, profileName: 'Default', syncActive: false, accounts: [] };
  }

  const data = rawJson as Record<string, unknown>;
  const profileObj = (data.profile && typeof data.profile === 'object' ? data.profile : {}) as Record<string, unknown>;
  const profileName =
    typeof profileObj.name === 'string' && profileObj.name.trim() ? profileObj.name.trim() : 'Default';

  const syncObj = (data.sync && typeof data.sync === 'object' ? data.sync : {}) as Record<string, unknown>;
  const googleServices = (
    data.google &&
    typeof data.google === 'object' &&
    (data.google as Record<string, unknown>).services &&
    typeof (data.google as Record<string, unknown>).services === 'object'
      ? (data.google as Record<string, unknown>).services
      : {}
  ) as Record<string, unknown>;

  const syncActive = Boolean(syncObj.requested || googleServices.account_id);

  const accounts: SanitizedBrowserPref['accounts'] = [];
  if (Array.isArray(data.account_info)) {
    for (const entry of data.account_info) {
      if (!entry || typeof entry !== 'object') continue;
      const item = entry as Record<string, unknown>;
      const rawEmail = typeof item.email === 'string' ? item.email : '';
      const rawName = typeof item.full_name === 'string' ? item.full_name : '';
      if (rawEmail || rawName) {
        accounts.push({
          profileName: maskIdentity(profileName),
          maskedIdentity: maskIdentity(rawEmail || rawName),
          tag: identityTag(rawEmail || rawName),
          syncActive,
        });
      }
    }
  } else if (typeof googleServices.username === 'string' && googleServices.username.trim()) {
    accounts.push({
      profileName: maskIdentity(profileName),
      maskedIdentity: maskIdentity(googleServices.username),
      tag: identityTag(googleServices.username),
      syncActive: true,
    });
  }

  return { browser, profileName, syncActive, accounts };
}

export function sanitizeEdgePreferences(rawJson: unknown) {
  return sanitizeBrowserPreferences(rawJson, 'edge');
}

export function classifyInstallerExtension(fileName: string): AppInstallType | null {
  const lower = (fileName || '').toLowerCase();
  if (lower.endsWith('.msi')) return 'MSI';
  if (lower.endsWith('.msix') || lower.endsWith('.msixbundle') || lower.endsWith('.appx') || lower.endsWith('.appinstaller')) return 'MSIX';
  if (lower.endsWith('.exe')) return 'EXE';
  if (lower.endsWith('.crx')) return 'Extension';
  if (lower.endsWith('.deb') || lower.endsWith('.appimage')) return 'Desktop App';
  return null;
}

export function validateTimeoutMinutes(value: unknown, fallback = 5): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(120, Math.max(1, Math.round(num)));
}

export function validateWarningSeconds(value: unknown, fallback = 15): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(60, Math.max(5, Math.round(num)));
}
