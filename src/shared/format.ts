import type { DetectedApp, DetectedFile } from './types';

export interface ShiftFileCounts {
  total: number;
  pending: number;
  kept: number;
  deleted: number;
}

export function computeShiftCounts(files: DetectedFile[]): ShiftFileCounts {
  let pending = 0;
  let kept = 0;
  let deleted = 0;

  for (const file of files) {
    if (file.status === 'pending') pending += 1;
    else if (file.status === 'kept') kept += 1;
    else if (file.status === 'deleted') deleted += 1;
  }

  return {
    total: files.length,
    pending,
    kept,
    deleted,
  };
}

export interface ShiftAppCounts {
  total: number;
  pending: number;
  trusted: number;
  removed: number;
}

export function computeAppCounts(apps: DetectedApp[]): ShiftAppCounts {
  let pending = 0;
  let trusted = 0;
  let removed = 0;

  for (const app of apps) {
    if (app.status === 'pending') pending += 1;
    else if (app.status === 'trusted') trusted += 1;
    else if (app.status === 'removed') removed += 1;
  }

  return {
    total: apps.length,
    pending,
    trusted,
    removed,
  };
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(1)} MB`;
  const gb = mb / 1024;
  return `${gb.toFixed(2)} GB`;
}

export function formatCountdown(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatElapsed(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(clamped / 3600);
  const mins = Math.floor(clamped / 60) % 60;
  const secs = clamped % 60;
  return [hours, mins, secs].map((part) => String(part).padStart(2, '0')).join(':');
}

/** "4 minutes ago" style text in the interface language; falls back to a clock time after a day. */
export function formatRelativeTime(iso: string, locale: string, now = Date.now()): string {
  const seconds = Math.round((Date.parse(iso) - now) / 1000);
  const abs = Math.abs(seconds);
  try {
    const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
    if (abs < 45) return rtf.format(0, 'second');
    if (abs < 3600) return rtf.format(Math.round(seconds / 60), 'minute');
    if (abs < 86400) return rtf.format(Math.round(seconds / 3600), 'hour');
  } catch {
    // Older runtimes without RelativeTimeFormat use the absolute time below.
  }
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));
}

export function getFileExtensionLabel(fileName: string): string {
  const parts = fileName.split('.');
  if (parts.length < 2) return 'FILE';
  const ext = parts[parts.length - 1].trim().toUpperCase();
  return ext.slice(0, 5) || 'FILE';
}
