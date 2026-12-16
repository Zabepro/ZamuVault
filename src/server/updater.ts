import { createHash } from 'node:crypto';
import { createWriteStream, existsSync, mkdirSync, readdirSync, renameSync, rmSync, statSync } from 'node:fs';
import path from 'node:path';
import { Readable, Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import type { UpdateErrorCode, UpdateNotes, UpdatePhase, UpdateSnapshot } from '../shared/updates';

export type { UpdateErrorCode, UpdateNotes, UpdatePhase, UpdateSnapshot } from '../shared/updates';

/**
 * In-app update check for the ZamuVault desktop build.
 *
 * The app reads one small JSON file (the update feed) from an HTTPS address. The file names the
 * newest version, its release notes and the setup program to download. The setup is checked against
 * the SHA-256 hash in the same file before it is allowed to run, so a tampered download is rejected.
 *
 * The feed is a static file, so it can be hosted anywhere: GitHub Releases, an Azure static site, a
 * university web folder. See project-notes/UPDATES.md. Installs that come from the Microsoft Store
 * are updated by Windows itself; this module is for the standalone setup only.
 */

/** The public release repository that hosts the update feed and the setup. */
export const DEFAULT_UPDATE_FEED = 'https://github.com/Zabepro/ZamuVault/releases/latest/download/update.json';

/** A setup larger than this is treated as a broken feed, not as a real update. */
const MAX_SETUP_BYTES = 600 * 1024 * 1024;
const CHECK_TIMEOUT_MS = 12_000;
const VERSION_PATTERN = /^(\d{1,5})\.(\d{1,5})(?:\.(\d{1,5}))?(?:-([0-9A-Za-z.-]{1,40}))?$/;

export interface UpdateManifest {
  version: string;
  releasedAt: string | null;
  notes: UpdateNotes;
  url: string;
  sizeBytes: number;
  sha256: string;
  mandatory: boolean;
}

export type ProgressListener = (snapshot: UpdateSnapshot) => void;

interface UpdaterOptions {
  currentVersion: string;
  feedUrl: string;
  downloadDirectory: string;
  onChange?: ProgressListener;
  /** Only used by tests, so a local HTTP server can stand in for the real feed. */
  fetchImpl?: typeof fetch;
  /** A plain HTTP feed is accepted only for these hosts (local preview during development). */
  allowHttpHosts?: string[];
}

export class UpdateError extends Error {
  readonly code: UpdateErrorCode;

  constructor(code: UpdateErrorCode, message: string) {
    super(message);
    this.name = 'UpdateError';
    this.code = code;
  }
}

interface ParsedVersion {
  major: number;
  minor: number;
  patch: number;
  prerelease: string | null;
}

export function parseVersion(text: string): ParsedVersion | null {
  const match = VERSION_PATTERN.exec(text.trim());
  if (!match) return null;
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: match[3] === undefined ? 0 : Number(match[3]),
    prerelease: match[4] ?? null,
  };
}

function comparePrerelease(a: string | null, b: string | null): number {
  if (a === b) return 0;
  // A release (1.6.1) is newer than its own preview (1.6.1-beta).
  if (a === null) return 1;
  if (b === null) return -1;
  const left = a.split('.');
  const right = b.split('.');
  for (let index = 0; index < Math.max(left.length, right.length); index += 1) {
    const x = left[index];
    const y = right[index];
    if (x === undefined) return -1;
    if (y === undefined) return 1;
    const xNumeric = /^\d+$/.test(x);
    const yNumeric = /^\d+$/.test(y);
    if (xNumeric && yNumeric) {
      const diff = Number(x) - Number(y);
      if (diff !== 0) return diff < 0 ? -1 : 1;
    } else if (xNumeric) {
      return -1;
    } else if (yNumeric) {
      return 1;
    } else if (x !== y) {
      return x < y ? -1 : 1;
    }
  }
  return 0;
}

/** Negative when `a` is older, positive when it is newer, 0 when both are the same version. */
export function compareVersions(a: string, b: string): number {
  const left = parseVersion(a);
  const right = parseVersion(b);
  if (!left || !right) return 0;
  const parts: Array<[number, number]> = [
    [left.major, right.major],
    [left.minor, right.minor],
    [left.patch, right.patch],
  ];
  for (const [x, y] of parts) {
    if (x !== y) return x < y ? -1 : 1;
  }
  return comparePrerelease(left.prerelease, right.prerelease);
}

export function isNewerVersion(candidate: string, current: string): boolean {
  return compareVersions(candidate, current) > 0;
}

function textList(value: unknown): string[] {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed ? [trimmed] : [];
  }
  if (Array.isArray(value)) {
    return value
      .filter((entry): entry is string => typeof entry === 'string')
      .map(entry => entry.trim())
      .filter(Boolean)
      .slice(0, 12);
  }
  return [];
}

function normalizeNotes(raw: unknown): UpdateNotes {
  if (!raw || typeof raw !== 'object') return { sw: [], en: [] };
  const source = raw as Record<string, unknown>;
  const sw = textList(source.sw ?? source.SW ?? source.kiswahili);
  const en = textList(source.en ?? source.EN ?? source.english);
  return { sw: sw.length ? sw : en, en: en.length ? en : sw };
}

function isTrustedFeedUrl(value: string, allowHttpHosts: string[]): boolean {
  try {
    const parsed = new URL(value);
    if (parsed.protocol === 'https:') return true;
    return parsed.protocol === 'http:' && allowHttpHosts.includes(parsed.hostname);
  } catch {
    return false;
  }
}

function optionalSize(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  return Math.round(value);
}

/** Reads the manifest published by `Publish-Update.ps1` and rejects anything unsafe. */
export function normalizeManifest(raw: unknown, allowHttpHosts: string[] = []): UpdateManifest {
  if (!raw || typeof raw !== 'object') {
    throw new UpdateError('invalidManifest', 'The update feed is not a JSON object.');
  }
  const source = raw as Record<string, unknown>;
  const installer = (source.installer && typeof source.installer === 'object'
    ? source.installer
    : {}) as Record<string, unknown>;

  const version = typeof source.version === 'string' ? source.version.trim() : '';
  if (!parseVersion(version)) {
    throw new UpdateError('invalidManifest', 'The update feed has no valid version.');
  }

  const url = [source.url, installer.url].find(entry => typeof entry === 'string' && entry.trim()) as string | undefined;
  if (!url || !isTrustedFeedUrl(url.trim(), allowHttpHosts)) {
    throw new UpdateError('invalidManifest', 'The update feed has no safe download address.');
  }

  const sha256 = [source.sha256, installer.sha256]
    .find(entry => typeof entry === 'string' && /^[a-f0-9]{64}$/i.test(entry.trim())) as string | undefined;
  if (!sha256) {
    throw new UpdateError('invalidManifest', 'The update feed has no SHA-256 checksum.');
  }

  const sizeBytes = optionalSize(source.size ?? installer.size);
  if (sizeBytes < 0 || sizeBytes > MAX_SETUP_BYTES) {
    throw new UpdateError('invalidManifest', 'The update file size is not acceptable.');
  }

  const releasedAtRaw = source.releasedAt ?? source.released ?? null;
  const releasedAt = typeof releasedAtRaw === 'string' && !Number.isNaN(Date.parse(releasedAtRaw))
    ? new Date(releasedAtRaw).toISOString()
    : null;

  return {
    version,
    releasedAt,
    notes: normalizeNotes(source.notes),
    url: url.trim(),
    sizeBytes,
    sha256: sha256.toLowerCase(),
    mandatory: source.mandatory === true,
  };
}

export interface Updater {
  getSnapshot: () => UpdateSnapshot;
  /** Reads the feed. Returns the snapshot after the check so the caller can report the result. */
  check: () => Promise<UpdateSnapshot>;
  /** Downloads and checks the setup named by the feed. */
  download: () => Promise<UpdateSnapshot>;
  /** Remembers the path to the downloaded, verified installer. */
  markReady: (installerPath: string) => void;
  /** Moves a verified installer into the installation/restart phase. */
  markInstalling: () => UpdateSnapshot;
  /** Restores the retryable ready state if Windows could not start the installer. */
  markInstallFailed: (detail: string) => UpdateSnapshot;
  getInstallerPath: () => string | null;
  /** Removes setups left behind by earlier versions. */
  cleanup: (keepVersion?: string | null) => void;
}

export function createUpdater(options: UpdaterOptions): Updater {
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const allowHttpHosts = options.allowHttpHosts ?? ['127.0.0.1', 'localhost'];
  let manifest: UpdateManifest | null = null;
  let installerPath: string | null = null;
  let inFlight: 'check' | 'download' | null = null;
  let checkPromise: Promise<UpdateSnapshot> | null = null;
  let lastProgressEmit = 0;

  let snapshot: UpdateSnapshot = {
    phase: 'idle',
    currentVersion: options.currentVersion,
    latestVersion: null,
    releasedAt: null,
    notes: { sw: [], en: [] },
    mandatory: false,
    sizeBytes: 0,
    downloadedBytes: 0,
    progress: 0,
    checkedAt: null,
    errorCode: null,
    errorDetail: null,
  };

  const emit = () => options.onChange?.({ ...snapshot, notes: { ...snapshot.notes } });
  const update = (partial: Partial<UpdateSnapshot>) => {
    snapshot = { ...snapshot, ...partial };
    emit();
  };

  const fail = (code: UpdateErrorCode, detail: string, phase: UpdatePhase = 'error') => {
    update({ phase, errorCode: code, errorDetail: detail });
    return { ...snapshot };
  };

  const setupFileName = (version: string) => `ZamuVault-Setup-${version}-x64.exe`;

  return {
    getSnapshot: () => snapshot,

    check() {
      if (snapshot.phase === 'ready' && installerPath && existsSync(installerPath)) return Promise.resolve(snapshot);
      if (checkPromise) return checkPromise;
      if (inFlight) return Promise.resolve(snapshot);
      inFlight = 'check';
      manifest = null;
      installerPath = null;
      update({
        phase: 'checking',
        latestVersion: null,
        releasedAt: null,
        notes: { sw: [], en: [] },
        mandatory: false,
        sizeBytes: 0,
        downloadedBytes: 0,
        progress: 0,
        errorCode: null,
        errorDetail: null,
      });

      checkPromise = Promise.resolve().then(async () => {
        try {
          if (!options.feedUrl) {
            throw new UpdateError('feedMissing', 'No update feed is configured.');
          }
          const response = await fetchImpl(options.feedUrl, {
            headers: { Accept: 'application/json', 'Cache-Control': 'no-cache' },
            redirect: 'follow',
            signal: AbortSignal.timeout(CHECK_TIMEOUT_MS),
          });
          if (!response.ok) {
            throw new UpdateError('offline', `The update feed answered ${response.status}.`);
          }
          let raw: unknown;
          try {
            raw = await response.json();
          } catch {
            throw new UpdateError('invalidManifest', 'The update feed is not valid JSON.');
          }
          const next = normalizeManifest(raw, allowHttpHosts);
          manifest = next;
          const checkedAt = new Date().toISOString();
          if (!isNewerVersion(next.version, options.currentVersion)) {
            update({ phase: 'upToDate', latestVersion: next.version, checkedAt, errorCode: null, errorDetail: null });
            return snapshot;
          }
          update({
            phase: 'available',
            latestVersion: next.version,
            releasedAt: next.releasedAt,
            notes: next.notes,
            mandatory: next.mandatory,
            sizeBytes: next.sizeBytes,
            checkedAt,
            errorCode: null,
            errorDetail: null,
          });
          return snapshot;
        } catch (error) {
          const code = error instanceof UpdateError ? error.code : 'offline';
          return fail(code, error instanceof Error ? error.message : String(error));
        } finally {
          inFlight = null;
          checkPromise = null;
        }
      });
      return checkPromise;
    },

    async download() {
      if (inFlight || !manifest || snapshot.phase !== 'available') return snapshot;
      const target = manifest;
      inFlight = 'download';
      const directory = options.downloadDirectory;
      const finalPath = path.join(directory, setupFileName(target.version));
      const partPath = `${finalPath}.part`;
      update({ phase: 'downloading', downloadedBytes: 0, progress: 0, errorCode: null, errorDetail: null });

      try {
        mkdirSync(directory, { recursive: true });
        rmSync(partPath, { force: true });
        const response = await fetchImpl(target.url, {
          headers: { Accept: 'application/octet-stream' },
          redirect: 'follow',
        });
        if (!response.ok || !response.body) {
          throw new UpdateError('downloadFailed', `The download answered ${response.status}.`);
        }
        const total = Number(response.headers.get('content-length')) || target.sizeBytes;
        if (total > MAX_SETUP_BYTES) {
          throw new UpdateError('downloadFailed', 'The update file is too large.');
        }
        const hash = createHash('sha256');
        let bytes = 0;
        const meter = new Transform({
          transform(chunk: Buffer, _encoding, done) {
            bytes += chunk.length;
            hash.update(chunk);
            if (bytes > MAX_SETUP_BYTES) {
              done(new UpdateError('downloadFailed', 'The update file is too large.'));
              return;
            }
            const now = Date.now();
            if (now - lastProgressEmit > 120) {
              lastProgressEmit = now;
              update({
                downloadedBytes: bytes,
                progress: total > 0 ? Math.min(0.99, bytes / total) : 0,
              });
            }
            done(null, chunk);
          },
        });
        await pipeline(Readable.fromWeb(response.body as never), meter, createWriteStream(partPath));
        const written = statSync(partPath).size;
        update({
          phase: 'verifying',
          downloadedBytes: written,
          progress: 1,
        });
        const digest = hash.digest('hex');
        if (digest !== target.sha256) {
          rmSync(partPath, { force: true });
          return fail('checksumMismatch', 'The downloaded setup did not match its checksum.', 'available');
        }
        if (target.sizeBytes > 0 && written !== target.sizeBytes) {
          rmSync(partPath, { force: true });
          return fail('downloadFailed', 'The downloaded setup has the wrong size.', 'available');
        }
        rmSync(finalPath, { force: true });
        renameSync(partPath, finalPath);
        installerPath = finalPath;
        update({
          phase: 'ready',
          downloadedBytes: written,
          progress: 1,
          sizeBytes: target.sizeBytes || written,
          errorCode: null,
          errorDetail: null,
        });
        return snapshot;
      } catch (error) {
        rmSync(partPath, { force: true });
        const code = error instanceof UpdateError ? error.code : 'downloadFailed';
        return fail(code, error instanceof Error ? error.message : String(error), 'available');
      } finally {
        inFlight = null;
      }
    },

    markReady(nextInstallerPath: string) {
      installerPath = nextInstallerPath;
    },

    markInstalling() {
      if (snapshot.phase !== 'ready' || !installerPath) return { ...snapshot };
      update({ phase: 'installing', progress: 1, errorCode: null, errorDetail: null });
      return { ...snapshot };
    },

    markInstallFailed(detail: string) {
      const installerIsAvailable = Boolean(installerPath && existsSync(installerPath));
      if (!installerIsAvailable) installerPath = null;
      update({
        phase: installerIsAvailable ? 'ready' : 'available',
        errorCode: 'installFailed',
        errorDetail: detail,
      });
      return { ...snapshot };
    },

    getInstallerPath: () => installerPath,

    cleanup(keepVersion?: string | null) {
      try {
        const keep = keepVersion ? setupFileName(keepVersion) : null;
        for (const entry of readdirSync(options.downloadDirectory)) {
          if (!entry.startsWith('ZamuVault-Setup-') || (!entry.endsWith('.exe') && !entry.endsWith('.part'))) continue;
          if (keep && entry === keep) continue;
          rmSync(path.join(options.downloadDirectory, entry), { force: true });
        }
      } catch {
        // A missing folder or a file still held by Windows is not worth reporting.
      }
    },
  };
}
