import test from 'node:test';
import assert from 'node:assert/strict';
import { DICTIONARIES } from '../shared/i18n';
import { buildReportCsv, buildReportHtml } from '../shared/report';
import type { ShiftSessionState } from '../shared/types';

const state: ShiftSessionState = {
  shiftId: 'shift-1',
  active: true,
  operatorLabel: 'Kituo 1',
  startedAt: '2026-03-10T08:00:00.000Z',
  endedAt: null,
  platform: 'win32',
  windowsNativeLockSupported: true,
  watchedFolders: [],
  files: [
    {
      id: 'f1', name: 'CV, "final".pdf', path: 'C:\\Users\\Public\\Downloads\\CV, "final".pdf',
      folderId: 'win-downloads', folderLabel: 'Downloads', sizeBytes: 2048,
      detectedAt: '2026-03-10T08:05:00.000Z', modifiedAt: '2026-03-10T08:05:00.000Z',
      status: 'pending',
    },
    {
      id: 'f2', name: 'notes.txt', path: 'C:\\Users\\Public\\Downloads\\notes.txt',
      folderId: 'win-downloads', folderLabel: 'Downloads', sizeBytes: 12,
      detectedAt: '2026-03-10T08:06:00.000Z', modifiedAt: '2026-03-10T08:06:00.000Z',
      status: 'kept', reviewedAt: '2026-03-10T08:07:00.000Z',
    },
  ],
  apps: [
    {
      id: 'a1', name: 'VLC <media player>', appType: 'EXE', installPath: 'C:\\Tools\\vlc.exe',
      publisher: 'VideoLAN', detectedAt: '2026-03-10T08:08:00.000Z', status: 'trusted',
      source: 'installer-file',
    },
  ],
  browsers: {
    autoDetectEnabled: true, lastCheckedAt: null,
    chrome: { installed: true, running: false, activeProfilesCount: 0 },
    edge: { installed: true, running: false, activeProfilesCount: 0 },
    sessions: [], privacyGuarantee: '',
  },
  settings: [], activity: [], activityCount: 0,
  notifications: [],
  trustedItems: [],
  historyLocked: false,
  leftAccounts: [],
  completedShifts: 1,
  shiftHistory: [
    {
      id: 'h1', shiftId: 'shift-0', operatorLabel: 'Kituo 2',
      startedAt: '2026-03-09T08:00:00.000Z', endedAt: '2026-03-09T09:00:00.000Z',
      filesKept: 3, filesDeleted: 1, appsReviewed: 2, browsersCleared: 1, lockCount: 0,
    },
  ],
  background: { runAtStartup: false, trayModeActive: false, windowsStartupSupported: true },
  protection: { enabled: true, idleTimeoutMinutes: 5, warningSeconds: 15 },
  ownerSecurity: { pinEnabled: false },
  idle: {
    idleSeconds: 0, timeoutSeconds: 300, warningThresholdSeconds: 285, warningTotalSeconds: 15,
    phase: 'active', secondsUntilLock: 15, isCounting: true, source: 'windows-input',
  },
  lastLockEvent: null,
};

test('report CSV: Excel-friendly BOM, CRLF and quoted cells with commas or quotes', () => {
  const dict = DICTIONARIES.sw;
  const csv = buildReportCsv(state, 'sw', dict);
  assert.equal(csv.startsWith('\uFEFF'), true);
  assert.equal(csv.includes('\r\n'), true);
  assert.equal(csv.includes(dict.report.documentTitle), true);
  assert.equal(csv.includes(dict.shiftStatus.operatorLabel), true);
  assert.equal(csv.includes(dict.history.keptLabel), true);
  assert.equal(csv.includes('"CV, ""final"".pdf"'), true);
  assert.equal(csv.includes('C:\\Users\\Public\\Downloads\\notes.txt'), true);
  assert.equal(csv.includes('notes.txt'), true);
  assert.equal(csv.includes('VLC <media player>'), true);
  assert.equal(csv.includes('Kituo 2'), true);
  assert.equal(csv.includes('\r\n' + dict.report.filesTitle + '\r\n'), true);
  assert.equal(csv.includes('\r\n' + dict.report.appsTitle + '\r\n'), true);

  const english = buildReportCsv({ ...state, active: false, startedAt: null, files: [], apps: [] }, 'en', DICTIONARIES.en);
  assert.equal(english.includes(DICTIONARIES.en.report.noFiles), true);
  assert.equal(english.includes(DICTIONARIES.en.report.noApps), true);
  assert.equal(english.includes(DICTIONARIES.en.report.completedShift), true);
  // With the past shifts locked, the report does not claim that there were none.
  const locked = buildReportCsv({ ...state, active: false, startedAt: null, files: [], apps: [], shiftHistory: [], historyLocked: true }, 'en', DICTIONARIES.en);
  assert.equal(locked.includes(DICTIONARIES.en.report.noShifts), false);
  const empty = buildReportCsv({ ...state, active: false, startedAt: null, files: [], apps: [], shiftHistory: [] }, 'en', DICTIONARIES.en);
  assert.equal(empty.includes(DICTIONARIES.en.report.noShifts), true);
});

test('report HTML: printable document escapes every value and covers shift, files, apps and history', () => {
  const dict = DICTIONARIES.en;
  const html = buildReportHtml(state, 'en', dict, '1.6.0');
  assert.equal(html.includes('ZamuVault'), true);
  assert.equal(html.includes('v1.6.0'), true);
  assert.equal(html.includes(dict.report.currentShift), true);
  assert.equal(html.includes(dict.report.historyTitle), true);
  assert.equal(html.includes(dict.report.filesTitle), true);
  assert.equal(html.includes(dict.report.appsTitle), true);
  assert.equal(html.includes('VLC &lt;media player&gt;'), true);
  assert.equal(html.includes('<media player>'), false);
  assert.equal(html.includes('CV, &quot;final&quot;.pdf'), true);
  assert.equal(html.includes('class="rp-table"'), true);
  assert.equal(html.includes('Kituo 2'), true);
  assert.equal(html.includes(dict.report.footer), true);

  const standby = buildReportHtml({ ...state, active: false, startedAt: null }, 'sw', DICTIONARIES.sw, '1.6.0');
  assert.equal(standby.includes(DICTIONARIES.sw.report.currentShift), false);
  assert.equal(standby.includes(DICTIONARIES.sw.report.noShifts), false);
});
