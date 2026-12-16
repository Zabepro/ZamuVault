import test from 'node:test';
import assert from 'node:assert/strict';
import { computeAppCounts, formatCountdown, getFileExtensionLabel } from '../shared/format';
import {
  computeEffectiveIdleWithGrace,
  computeShiftCounts,
  evaluateIdleState,
  formatBytes,
  shouldEmitNotification,
} from './shiftLogic';
import type { DetectedApp, DetectedFile, ProtectionConfig } from '../shared/types';

test('computeShiftCounts tallies pending, kept, and deleted files accurately', () => {
  const files: DetectedFile[] = [
    {
      id: '1',
      name: 'a.pdf',
      path: '/watch/a.pdf',
      folderId: 'f1',
      folderLabel: 'Downloads',
      sizeBytes: 1200,
      detectedAt: '2026-12-04T10:00:00.000Z',
      modifiedAt: '2026-12-04T10:00:00.000Z',
      status: 'pending',
    },
    {
      id: '2',
      name: 'b.docx',
      path: '/watch/b.docx',
      folderId: 'f1',
      folderLabel: 'Downloads',
      sizeBytes: 2400,
      detectedAt: '2026-12-04T10:01:00.000Z',
      modifiedAt: '2026-12-04T10:01:00.000Z',
      status: 'kept',
    },
    {
      id: '3',
      name: 'c.zip',
      path: '/watch/c.zip',
      folderId: 'f1',
      folderLabel: 'Downloads',
      sizeBytes: 5000,
      detectedAt: '2026-12-04T10:02:00.000Z',
      modifiedAt: '2026-12-04T10:02:00.000Z',
      status: 'deleted',
    },
  ];

  const counts = computeShiftCounts(files);
  assert.deepEqual(counts, { total: 3, pending: 1, kept: 1, deleted: 1 });
});

test('computeAppCounts tallies pending, trusted, and removed installed apps accurately', () => {
  const apps: DetectedApp[] = [
    {
      id: 'a1',
      name: 'DemoApp.msi',
      appType: 'MSI',
      installPath: '/watch/DemoApp.msi',
      publisher: 'Unknown',
      detectedAt: '2026-12-04T10:00:00.000Z',
      status: 'pending',
      source: 'installer-file',
    },
    {
      id: 'a2',
      name: 'OfficeTool',
      appType: 'MSIX',
      installPath: 'C:\\Program Files\\OfficeTool',
      publisher: 'Contoso',
      detectedAt: '2026-12-04T10:01:00.000Z',
      status: 'trusted',
      source: 'windows-registry',
    },
  ];

  assert.deepEqual(computeAppCounts(apps), { total: 2, pending: 1, trusted: 1, removed: 0 });
});

test('computeEffectiveIdleWithGrace keeps idle paused during active cursor/key movement', () => {
  assert.equal(computeEffectiveIdleWithGrace(0), 0);
  assert.equal(computeEffectiveIdleWithGrace(2), 0);
  assert.equal(computeEffectiveIdleWithGrace(3), 0);
  assert.equal(computeEffectiveIdleWithGrace(10), 7);
});

test('evaluateIdleState transitions active -> warning -> locked correctly', () => {
  const config: ProtectionConfig = {
    enabled: true,
    idleTimeoutMinutes: 1,
    warningSeconds: 15,
  };

  const paused = evaluateIdleState(0, config, false, 'session-activity');
  assert.equal(paused.isCounting, false);
  assert.equal(paused.warningTotalSeconds, 15);

  const active = evaluateIdleState(30, config, false, 'windows-input');
  assert.equal(active.phase, 'active');
  assert.equal(active.secondsUntilLock, 30);
  assert.equal(active.isCounting, true);

  const warning = evaluateIdleState(48, config, false, 'windows-input');
  assert.equal(warning.phase, 'warning');
  assert.equal(warning.secondsUntilLock, 12);

  const locked = evaluateIdleState(60, config, false, 'windows-input');
  assert.equal(locked.phase, 'locked');
  assert.equal(locked.secondsUntilLock, 0);

  const disabled = evaluateIdleState(999, { ...config, enabled: false }, false);
  assert.equal(disabled.phase, 'active');
  assert.equal(disabled.isCounting, false);
});

test('shouldEmitNotification emits only for untrusted external PC/OS detections', () => {
  assert.equal(shouldEmitNotification('external-fs', false), true);
  assert.equal(shouldEmitNotification('external-os-app', false), true);
  assert.equal(shouldEmitNotification('external-browser', false), true);
  assert.equal(shouldEmitNotification('external-fs', true), false);
  assert.equal(shouldEmitNotification('user-ui-action', false), false);
});

test('formatBytes formats byte sizes cleanly', () => {
  assert.equal(formatBytes(0), '0 B');
  assert.equal(formatBytes(512), '512 B');
  assert.equal(formatBytes(1536), '1.5 KB');
  assert.equal(formatBytes(2 * 1024 * 1024), '2.0 MB');
});

test('formatCountdown and getFileExtensionLabel format display tokens cleanly', () => {
  assert.equal(formatCountdown(0), '00:00');
  assert.equal(formatCountdown(65), '01:05');
  assert.equal(formatCountdown(300), '05:00');
  assert.equal(getFileExtensionLabel('report.pdf'), 'PDF');
  assert.equal(getFileExtensionLabel('README'), 'FILE');
});
