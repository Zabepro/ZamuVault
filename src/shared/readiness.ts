import { computeAppCounts, computeShiftCounts } from './format';
import { pendingSettings } from './systemSettings';
import type { ShiftSessionState } from './types';

export interface Readiness {
  /** Things a person still has to look at: files, programs and changed Windows settings. */
  waiting: number;
  checks: Record<'files' | 'apps' | 'settings' | 'browsers' | 'folders', boolean>;
  /** 0 to 1: the share of the checks above that are done. */
  value: number;
  ready: boolean;
}

/** The single answer to "can this computer be handed over?", used by every page. */
export function handoverReadiness(state: ShiftSessionState): Readiness {
  const files = computeShiftCounts(state.files).pending;
  const apps = computeAppCounts(state.apps).pending;
  const settings = pendingSettings(state.settings).length;
  const checks = {
    files: files === 0,
    apps: apps === 0,
    settings: settings === 0,
    browsers: !state.browsers.chrome.running && !state.browsers.edge.running &&
      state.browsers.sessions.every((session) => session.status !== 'detected'),
    folders: state.watchedFolders.some((folder) => folder.enabled && folder.exists),
  };
  const results = Object.values(checks);
  const done = results.filter(Boolean).length;
  return { waiting: files + apps + settings, checks, value: done / results.length, ready: done === results.length };
}
