import fs from 'node:fs';
import path from 'node:path';
import { ACTIVITY_KINDS, type ActivityEntry, type ActivityKind } from '../shared/types';
import { writeJsonAtomic } from './localConfig';

/** Events of the same kind and place this close together become one line with a count. */
const MERGE_MS = 6000;
const MAX_ENTRIES = 1000;

function isEntry(x: unknown): x is ActivityEntry {
  if (x === null || typeof x !== 'object') return false;
  const entry = x as Record<string, unknown>;
  return typeof entry.at === 'string' && !Number.isNaN(Date.parse(entry.at)) &&
    ACTIVITY_KINDS.includes(entry.kind as ActivityKind);
}

/**
 * The record of what happened in each shift, with the time of every event. It is kept on this
 * computer in activity-log.json, for the running shift and the shifts still in the history. It holds
 * names and times only: never file contents, websites, keystrokes or window titles.
 */
export class ActivityLog {
  private readonly file: string;
  private shifts = new Map<string, ActivityEntry[]>();
  private dirty = false;

  constructor(configFile: string) {
    this.file = path.join(path.dirname(configFile), 'activity-log.json');
    try {
      const value = JSON.parse(fs.readFileSync(this.file, 'utf-8')) as { shifts?: unknown };
      for (const pair of Array.isArray(value.shifts) ? value.shifts : []) {
        if (Array.isArray(pair) && typeof pair[0] === 'string' && Array.isArray(pair[1])) {
          this.shifts.set(pair[0], pair[1].filter(isEntry).slice(-MAX_ENTRIES));
        }
      }
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') console.error('Could not load the activity record:', error);
    }
  }

  add(shiftId: string, kind: ActivityKind, subject = '', detail = '', at = new Date()): void {
    const entries = this.shifts.get(shiftId) ?? [];
    this.shifts.set(shiftId, entries);
    this.dirty = true;
    const last = entries.at(-1);
    if (last && subject && last.kind === kind && (last.detail ?? '') === detail && at.getTime() - Date.parse(last.at) < MERGE_MS) {
      last.count = (last.count ?? 1) + 1;
      return;
    }
    entries.push({ at: at.toISOString(), kind, ...(subject ? { subject } : {}), ...(detail ? { detail } : {}) });
    // The first entry (the start of the shift) is kept; the oldest events after it go first.
    if (entries.length > MAX_ENTRIES) entries.splice(1, entries.length - MAX_ENTRIES);
  }

  /** Newest first. */
  read(shiftId: string, limit = MAX_ENTRIES): ActivityEntry[] {
    return (this.shifts.get(shiftId) ?? []).slice(-limit).reverse().map((entry) => ({ ...entry }));
  }

  count(shiftId: string): number {
    return this.shifts.get(shiftId)?.length ?? 0;
  }

  /** Forgets every shift that is not in the list. */
  keepOnly(shiftIds: string[]): void {
    const keep = new Set(shiftIds);
    for (const id of this.shifts.keys()) {
      if (keep.has(id)) continue;
      this.shifts.delete(id);
      this.dirty = true;
    }
  }

  save(): void {
    if (!this.dirty) return;
    try {
      writeJsonAtomic(this.file, { version: 1, shifts: [...this.shifts] });
      this.dirty = false;
    } catch (error) {
      console.error('Could not save the activity record:', error);
    }
  }
}
