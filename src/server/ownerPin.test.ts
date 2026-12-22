import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { startServer } from '../../server';
import { createPinAttemptGuard, hashOwnerPin, isValidPin, verifyOwnerPin } from './ownerPin';
import { sanitizeSettingsBackup } from './localConfig';

test('owner PIN: hashed with a random salt, never stored or accepted in clear text', () => {
  assert.equal(isValidPin('1234'), true);
  assert.equal(isValidPin('12345678'), true);
  assert.equal(isValidPin('123'), false);
  assert.equal(isValidPin('123456789'), false);
  assert.equal(isValidPin('12a4'), false);
  assert.equal(isValidPin(1234), false);

  const first = hashOwnerPin('2468');
  const second = hashOwnerPin('2468');
  assert.notEqual(first.salt, second.salt);
  assert.notEqual(first.hash, second.hash);
  assert.equal(verifyOwnerPin('2468', first), true);
  assert.equal(verifyOwnerPin('2468', second), true);
  assert.equal(verifyOwnerPin('1357', first), false);
  assert.equal(verifyOwnerPin('', first), false);
  assert.equal(verifyOwnerPin('2468', null), false);
});

test('owner PIN: five wrong attempts lock PIN entry for five minutes; a correct PIN resets the count', () => {
  let clock = 1_000_000;
  const guard = createPinAttemptGuard({ now: () => clock });
  for (let attempt = 1; attempt <= 4; attempt += 1) assert.equal(guard.recordFailure(), false);
  guard.recordSuccess();
  for (let attempt = 1; attempt <= 4; attempt += 1) assert.equal(guard.recordFailure(), false);
  assert.equal(guard.lockedFor(), 0);
  assert.equal(guard.recordFailure(), true);
  assert.equal(guard.lockedFor(), 5 * 60_000);
  clock += 4 * 60_000;
  assert.equal(guard.lockedFor(), 60_000);
  clock += 60_000;
  assert.equal(guard.lockedFor(), 0);
  // After the lock the count starts again from zero.
  assert.equal(guard.recordFailure(), false);
});

test('settings backup validation accepts only the ZamuVault v1 format', () => {
  const folder = path.join(os.tmpdir(), 'ZamuVault-backup-check');
  const backup = {
    app: 'ZamuVault', kind: 'settings-backup', version: 1, exportedAt: new Date().toISOString(),
    settings: {
      watchedFolders: [{ id: 'f1', label: 'Downloads', path: folder, enabled: true, exists: true }],
      trustedItems: [],
      shiftHistory: [],
      browserAutoDetect: false,
      protection: { enabled: true, idleTimeoutMinutes: 5, warningSeconds: 15 },
      hideFromTaskbarOnMinimize: true,
      runAtStartup: false,
    },
  };
  const cleaned = sanitizeSettingsBackup(backup);
  assert.equal(cleaned?.watchedFolders.length, 1);
  assert.equal(sanitizeSettingsBackup({ ...backup, app: 'Other' }), null);
  assert.equal(sanitizeSettingsBackup({ ...backup, version: 2 }), null);
  assert.equal(sanitizeSettingsBackup({
    ...backup, settings: { ...backup.settings, protection: { ...backup.settings.protection, enabled: 'yes' } },
  }), null);
  assert.equal(sanitizeSettingsBackup({ ...backup, settings: { ...backup.settings, watchedFolders: [{ path: 'relative' }] } }), null);
});

test('owner PIN protects ending a shift and turning monitoring off; settings backup excludes the PIN', async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'zamuvault-pin-'));
  const watched = path.join(directory, 'Downloads');
  await fs.mkdir(watched);
  const configFile = path.join(directory, 'config.json');
  const token = 'pin-test-token';
  const local = await startServer({
    token, rendererDirectory: directory, configFile,
    launchedInTray: false,
    knownFolders: [{ id: 'win-downloads', label: 'Downloads', path: watched, enabled: true, systemFolder: true }],
    idleSeconds: () => 0,
    trashItem: async () => {},
    openInstalledApps: async () => {},
    applyStartup: () => {},
    startupEnabled: () => false,
    onWarning: () => {},
    notify: () => {},
    readSystemSettings: async () => null, readInstalledApps: async () => [],
    readBrowserActivity: async enabled => ({
      autoDetectEnabled: enabled,
      lastCheckedAt: enabled ? new Date().toISOString() : null,
      chrome: { installed: true, running: enabled, activeProfilesCount: 0 },
      edge: { installed: true, running: enabled, activeProfilesCount: 0 },
      sessions: [],
      privacyGuarantee: '',
    }),
  });
  const call = (endpoint: string, options: { method?: string; body?: object } = {}) => fetch(local.url + endpoint, {
    method: options.method ?? (options.body ? 'POST' : 'GET'),
    headers: { 'Content-Type': 'application/json', 'X-ZamuDesk-Access': token },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  try {
    const initial = await (await call('/api/state')).json();
    assert.equal(initial.ownerSecurity.pinEnabled, false);

    const initialShift = await (await call('/api/shift/start', { body: {} })).json();
    assert.equal(initialShift.active, true);
    const badFormat = await call('/api/security/pin', { body: { newPin: '12' } });
    assert.equal(badFormat.status, 400);
    assert.equal((await badFormat.json()).code, 'pinFormat');

    const setPin = await call('/api/security/pin', { body: { newPin: '2468' } });
    assert.equal(setPin.status, 200);
    assert.equal((await setPin.json()).ownerSecurity.pinEnabled, true);
    const savedConfig = await fs.readFile(configFile, 'utf8');
    assert.equal(savedConfig.includes('2468'), false);
    assert.match(savedConfig, /"ownerPin":\s*\{\s*"salt":/);

    const refused = await call('/api/shift/end', { body: {} });
    assert.equal(refused.status, 403);
    assert.equal((await refused.json()).code, 'pinRequired');
    assert.equal((await (await call('/api/state')).json()).active, true);

    const wrong = await call('/api/shift/end', { body: { pin: '0000' } });
    assert.equal(wrong.status, 403);
    assert.equal((await wrong.json()).code, 'pinInvalid');

    const disableProtection = await call('/api/protection', { body: { enabled: false } });
    assert.equal(disableProtection.status, 403);
    assert.equal((await disableProtection.json()).code, 'pinRequired');
    const disableWithPin = await call('/api/protection', { body: { enabled: false, pin: '2468' } });
    assert.equal(disableWithPin.status, 200);
    assert.equal((await disableWithPin.json()).protection.enabled, false);
    // Turning protection back on is always allowed.
    assert.equal((await call('/api/protection', { body: { enabled: true } })).status, 200);

    // A shorter auto-lock time is safer, so it is free; a longer one needs the PIN.
    const minutes = async (body: object) => {
      const response = await call('/api/protection', { body });
      const reply = await response.json();
      return [response.status, reply.code ?? reply.protection.idleTimeoutMinutes];
    };
    assert.deepEqual(await minutes({ idleTimeoutMinutes: 2 }), [200, 2]);
    assert.deepEqual(await minutes({ idleTimeoutMinutes: 2 }), [200, 2]);
    assert.deepEqual(await minutes({ idleTimeoutMinutes: 30 }), [403, 'pinRequired']);
    assert.deepEqual(await minutes({ enabled: true, idleTimeoutMinutes: 30 }), [403, 'pinRequired']);
    assert.deepEqual(await minutes({ idleTimeoutMinutes: 5, pin: '0000' }), [403, 'pinInvalid']);
    assert.deepEqual(await minutes({ idleTimeoutMinutes: 5, pin: '2468' }), [200, 5]);

    const disableBrowsers = await call('/api/browsers/toggle', { body: { enabled: false } });
    assert.equal(disableBrowsers.status, 403);
    assert.equal((await call('/api/browsers/toggle', { body: { enabled: false, pin: '2468' } })).status, 200);
    assert.equal((await call('/api/browsers/toggle', { body: { enabled: true } })).status, 200);

    const toggleFolderOff = await call('/api/folders/win-downloads/toggle', { body: {} });
    assert.equal(toggleFolderOff.status, 403);
    assert.equal((await call('/api/folders/win-downloads/toggle', { body: { pin: '2468' } })).status, 200);
    const afterToggle = await (await call('/api/state')).json();
    assert.equal(afterToggle.watchedFolders[0].enabled, false);
    assert.equal((await call('/api/folders/win-downloads/toggle', { body: { enabled: true } })).status, 200);

    await call('/api/trusted', { body: { kind: 'file', value: 'handover.txt', label: 'handover.txt' } });
    // The backup holds the shift history, so it needs the PIN too.
    assert.equal((await call('/api/settings/export', { body: {} })).status, 403);
    const exported = await (await call('/api/settings/export', { body: { pin: '2468' } })).json();
    assert.equal(exported.app, 'ZamuVault');
    assert.equal(exported.kind, 'settings-backup');
    assert.equal(exported.settings.trustedItems[0].value, 'handover.txt');
    const exportedText = JSON.stringify(exported);
    assert.equal(exportedText.includes('ownerPin'), false);
    assert.equal(exportedText.includes('2468'), false);

    const importWithoutPin = await call('/api/settings/import', { body: { backup: exported } });
    assert.equal(importWithoutPin.status, 403);
    assert.equal((await importWithoutPin.json()).code, 'pinRequired');
    const firstTrusted = exported.settings.trustedItems[0].id;
    await call(`/api/trusted/${encodeURIComponent(firstTrusted)}`, { method: 'DELETE' });
    assert.equal((await (await call('/api/state')).json()).trustedItems.length, 0);
    const imported = await call('/api/settings/import', { body: { backup: exported, pin: '2468' } });
    assert.equal(imported.status, 200);
    assert.equal((await imported.json()).trustedItems[0].value, 'handover.txt');

    const invalidImport = await call('/api/settings/import', { body: { backup: { app: 'ZamuVault' }, pin: '2468' } });
    assert.equal(invalidImport.status, 400);
    assert.equal((await invalidImport.json()).code, 'backupInvalid');

    const ended = await call('/api/shift/end', { body: { pin: '2468' } });
    assert.equal(ended.status, 200);
    const endedState = await ended.json();
    assert.equal(endedState.active, false);
    // The next person sees that a shift ended, but nothing about it.
    const { shiftId } = initialShift;
    assert.deepEqual([endedState.shiftHistory, endedState.historyLocked, endedState.completedShifts], [[], true, 1]);
    assert.equal((await call(`/api/activity/${shiftId}`)).status, 403);
    assert.equal((await call('/api/history/open', { body: {} })).status, 403);
    assert.equal((await call('/api/history/open', { body: { pin: '0000' } })).status, 403);
    assert.equal((await (await call('/api/state')).json()).historyLocked, true);

    // The owner opens it: the entry leads to its own record.
    const open = async () => (await call('/api/history/open', { body: { pin: '2468' } })).json();
    const opened = await open();
    assert.deepEqual([opened.shiftHistory.length, opened.historyLocked, opened.shiftHistory[0].shiftId], [1, false, shiftId]);
    const record = await (await call(`/api/activity/${opened.shiftHistory[0].shiftId}`)).json();
    assert.equal(record.at(-1).kind, 'shiftStarted');

    // It closes by hand, when a shift starts or ends, and after five minutes.
    assert.deepEqual((await (await call('/api/history/lock', { body: {} })).json()).shiftHistory, []);
    await open();
    const next = await (await call('/api/shift/start', { body: {} })).json();
    assert.equal(next.historyLocked, true);
    assert.equal((await call(`/api/activity/${next.shiftId}`)).status, 200);
    assert.equal((await call(`/api/activity/${shiftId}`)).status, 403);
    await open();
    assert.equal((await (await call('/api/shift/end', { body: { pin: '2468' } })).json()).historyLocked, true);
    await open();
    const clock = Date.now;
    Date.now = () => clock() + 5 * 60_000 + 1000;
    try {
      assert.equal((await (await call('/api/state')).json()).historyLocked, true);
    } finally {
      Date.now = clock;
    }

    const clearHistoryWithoutPin = await call('/api/history/clear', { body: {} });
    assert.equal(clearHistoryWithoutPin.status, 403);
    assert.equal((await clearHistoryWithoutPin.json()).code, 'pinRequired');
    const clearHistoryWrongPin = await call('/api/history/clear', { body: { pin: '0000' } });
    assert.equal(clearHistoryWrongPin.status, 403);
    assert.equal((await clearHistoryWrongPin.json()).code, 'pinInvalid');
    const clearedHistory = await call('/api/history/clear', { body: { pin: '2468' } });
    assert.equal(clearedHistory.status, 200);
    const clearedState = await clearedHistory.json();
    assert.equal(clearedState.shiftHistory.length, 0);
    assert.equal(clearedState.active, false);
    const savedAfterClear = JSON.parse(await fs.readFile(configFile, 'utf8'));
    assert.deepEqual(savedAfterClear.shiftHistory, []);

    await call('/api/shift/start', { body: {} });
    const clearedDuringShift = await call('/api/history/clear', { body: { pin: '2468' } });
    assert.equal(clearedDuringShift.status, 200);
    const activeState = await clearedDuringShift.json();
    assert.equal(activeState.shiftHistory.length, 0);
    assert.equal(activeState.active, true);

    const wrongChange = await call('/api/security/pin', { body: { newPin: '1357', currentPin: '0000' } });
    assert.equal(wrongChange.status, 400);
    assert.equal((await wrongChange.json()).code, 'pinInvalid');
    assert.equal((await call('/api/security/pin', { body: { newPin: '1357', currentPin: '2468' } })).status, 200);
    assert.equal((await call('/api/security/pin/remove', { body: { pin: '2468' } })).status, 400);
    const removed = await call('/api/security/pin/remove', { body: { pin: '1357' } });
    assert.equal(removed.status, 200);
    assert.equal((await removed.json()).ownerSecurity.pinEnabled, false);
    const historyAfterRemovingPin = await call('/api/history/clear', { body: {} });
    assert.equal(historyAfterRemovingPin.status, 200);
    const unprotectedState = await historyAfterRemovingPin.json();
    assert.equal(unprotectedState.active, true);
    assert.equal(unprotectedState.shiftHistory.length, 0);

    // Too many wrong PINs lock PIN entry for a while, even for the correct PIN.
    assert.equal((await call('/api/security/pin', { body: { newPin: '1111' } })).status, 200);
    for (let attempt = 1; attempt <= 4; attempt += 1) {
      const guess = await call('/api/history/clear', { body: { pin: '9999' } });
      assert.equal(guess.status, 403);
      assert.equal((await guess.json()).code, 'pinInvalid');
    }
    const fifth = await call('/api/history/clear', { body: { pin: '9999' } });
    assert.equal(fifth.status, 429);
    const fifthBody = await fifth.json();
    assert.equal(fifthBody.code, 'pinLocked');
    assert.ok(fifthBody.retryAfterSeconds > 0 && fifthBody.retryAfterSeconds <= 300);
    const correctWhileLocked = await call('/api/history/clear', { body: { pin: '1111' } });
    assert.equal(correctWhileLocked.status, 429);
    const changeWhileLocked = await call('/api/security/pin', { body: { newPin: '2222', currentPin: '1111' } });
    assert.equal(changeWhileLocked.status, 400);
    assert.equal((await changeWhileLocked.json()).code, 'pinLocked');
  } finally {
    local.close();
    await fs.rm(directory, { recursive: true, force: true }).catch(() => {});
  }
});

test('stopping ZamuVault from opening with Windows needs the owner PIN, also outside a shift', async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'zamuvault-startup-pin-'));
  const token = 'startup-pin-token';
  let startup = false;
  const local = await startServer({
    token, rendererDirectory: directory, configFile: path.join(directory, 'config.json'), launchedInTray: false, knownFolders: [],
    idleSeconds: () => 0, trashItem: async () => {}, openInstalledApps: async () => {},
    applyStartup: enabled => { startup = enabled; }, startupEnabled: () => startup, onWarning: () => {}, notify: () => {},
    readSystemSettings: async () => null, readInstalledApps: async () => [],
  });
  const post = async (endpoint: string, body: object) => {
    const response = await fetch(local.url + endpoint, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'X-ZamuDesk-Access': token }, body: JSON.stringify(body),
    });
    return [response.status, startup, (await response.json()).code];
  };
  try {
    assert.deepEqual(await post('/api/background', { runAtStartup: true }), [200, true, undefined]);
    assert.deepEqual(await post('/api/background', { runAtStartup: false }), [200, false, undefined]);
    await post('/api/security/pin', { newPin: '4821' });
    // Switching it on makes the computer safer, so it stays free.
    assert.deepEqual(await post('/api/background', { runAtStartup: true }), [200, true, undefined]);
    assert.deepEqual(await post('/api/background', { runAtStartup: false }), [403, true, 'pinRequired']);
    assert.deepEqual(await post('/api/background', { runAtStartup: false, pin: '1111' }), [403, true, 'pinInvalid']);
    assert.deepEqual(await post('/api/background', { runAtStartup: false, pin: '4821' }), [200, false, undefined]);
  } finally {
    local.close();
    await fs.rm(directory, { recursive: true, force: true }).catch(() => {});
  }
});
