import assert from 'node:assert/strict';
import test from 'node:test';
import { scanIsClean, summarizeScan } from './scanSummary';
import type { BrowserAccountSummary, DetectedApp, DetectedFile, ShiftSessionState } from './types';

type ScanState = Pick<ShiftSessionState, 'active' | 'files' | 'apps' | 'browsers' | 'watchedFolders'>;

const file = (id: string, status: DetectedFile['status'] = 'pending') => ({ id, name: id + '.pdf', status }) as DetectedFile;
const app = (id: string, status: DetectedApp['status'] = 'pending') => ({ id, name: 'App ' + id, status }) as DetectedApp;
const session = (id: string, status: BrowserAccountSummary['status'] = 'detected') =>
  ({ id, browserLabel: 'Google Chrome', profileName: 'Person ' + id, status }) as BrowserAccountSummary;

function state(partial: Partial<ScanState> = {}): ScanState {
  return {
    active: true,
    files: [],
    apps: [],
    watchedFolders: [
      { id: 'a', label: 'Downloads', path: 'C:\\D', enabled: true, exists: true },
      { id: 'b', label: 'Desktop', path: 'C:\\E', enabled: true, exists: false },
      { id: 'c', label: 'Other', path: 'C:\\F', enabled: false, exists: true },
    ],
    browsers: {
      autoDetectEnabled: true,
      lastCheckedAt: null,
      chrome: { installed: true, running: true, activeProfilesCount: 1 },
      edge: { installed: true, running: false, activeProfilesCount: 0 },
      sessions: [],
      privacyGuarantee: '',
    },
    ...partial,
  };
}

test('a scan reports what is new and what still waits for review', () => {
  const before = state({ files: [file('old')], apps: [app('x')], browsers: { ...state().browsers, sessions: [session('s1')] } });
  const after = state({
    files: [file('old'), file('new1'), file('kept', 'kept')],
    apps: [app('x'), app('y'), app('z', 'trusted')],
    browsers: { ...state().browsers, sessions: [session('s1'), session('s2'), session('s3', 'cleared')] },
  });
  const summary = summarizeScan(before, after);
  assert.deepEqual(summary.newFiles, ['new1.pdf']);
  assert.equal(summary.pendingFiles, 2);
  assert.deepEqual(summary.newApps, ['App y']);
  assert.equal(summary.pendingApps, 2);
  assert.deepEqual(summary.newSessions, ['Google Chrome · Person s2']);
  assert.equal(summary.detectedSessions, 2);
  assert.equal(summary.foldersChecked, 1);
  assert.equal(summary.foldersMissing, 1);
  assert.deepEqual(summary.openBrowsers, ['Google Chrome']);
  assert.equal(scanIsClean(summary), false);
});

test('a scan with nothing waiting is clean', () => {
  const summary = summarizeScan(state(), state({ files: [file('k', 'kept')], apps: [app('t', 'trusted')] }));
  assert.equal(scanIsClean(summary), true);
  assert.deepEqual(summary.newFiles, []);
  assert.equal(summary.shiftActive, true);
});
