import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { setTimeout as delay } from 'node:timers/promises';
import { startServer } from '../../server';
import type { BrowserAccountSummary, ShiftSessionState } from '../shared/types';

const session = (folder: string, open: boolean): BrowserAccountSummary => ({
  id: `chrome:${folder}`, browser: 'chrome', browserLabel: 'Google Chrome', profileFolder: folder, profileName: folder,
  maskedIdentity: 'a***b@example.com', syncActive: false, verificationSource: 'browser-preferences',
  detectedAt: new Date().toISOString(), status: 'detected', open,
});

async function open(directory: string, watched: string, sessions: () => BrowserAccountSummary[] = () => []) {
  const token = 'closed-test-token';
  const local = await startServer({
    token, rendererDirectory: directory, configFile: path.join(directory, 'config.json'), launchedInTray: false,
    knownFolders: [{ id: 'win-downloads', label: 'Downloads', path: watched, enabled: true, systemFolder: true }],
    idleSeconds: () => 0, trashItem: async () => {}, openInstalledApps: async () => {}, applyStartup: () => {},
    startupEnabled: () => false, onWarning: () => {}, notify: () => {}, readSystemSettings: async () => null, readInstalledApps: async () => [],
    readBrowserActivity: async enabled => ({
      autoDetectEnabled: enabled, lastCheckedAt: new Date().toISOString(),
      chrome: { installed: true, running: true, activeProfilesCount: 1 },
      edge: { installed: true, running: false, activeProfilesCount: 0 },
      sessions: sessions(), privacyGuarantee: '',
    }),
  });
  const post = async (endpoint: string, body: object = {}): Promise<ShiftSessionState> => (await fetch(local.url + endpoint, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'X-ZamuDesk-Access': token }, body: JSON.stringify(body),
  })).json();
  const state = async (): Promise<ShiftSessionState> =>
    (await fetch(local.url + '/api/state', { headers: { 'X-ZamuDesk-Access': token } })).json();
  const waitFor = async (check: (value: ShiftSessionState) => boolean) => {
    for (let index = 0; index < 25; index += 1) {
      const value = await state();
      if (check(value)) return value;
      await delay(300);
    }
    return assert.fail('The expected state was not reached.');
  };
  return { local, post, state, waitFor };
}

test('files saved while ZamuVault is closed are marked, and only when a shift was running', async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'zamuvault-closed-'));
  const watched = path.join(directory, 'Downloads');
  await fs.mkdir(watched);
  try {
    // No shift: what is downloaded before a shift starts never belongs to it.
    const before = await open(directory, watched);
    before.local.close();
    await fs.writeFile(path.join(watched, 'no-shift.txt'), 'x');

    const first = await open(directory, watched);
    await first.post('/api/shift/start');
    await delay(200);
    await fs.writeFile(path.join(watched, 'normal.txt'), 'x');
    await first.waitFor(value => value.files.length === 1);
    first.local.close();
    await delay(50);
    await fs.writeFile(path.join(watched, 'hidden-1.txt'), 'x');
    await fs.writeFile(path.join(watched, 'hidden-2.txt'), 'x');
    await delay(50);

    // As if ZamuVault had been closed for an hour.
    const shiftFile = path.join(directory, 'active-shift.json');
    const stored = JSON.parse(await fs.readFile(shiftFile, 'utf8'));
    await fs.writeFile(shiftFile, JSON.stringify({ ...stored, lastAliveAt: new Date(Date.parse(stored.lastAliveAt) - 3_600_000).toISOString() }));

    const second = await open(directory, watched);
    try {
      const value = await second.waitFor(current => current.files.length === 3);
      const flags = Object.fromEntries(value.files.map(file => [file.name, file.savedOutside]));
      assert.deepEqual(flags, { 'normal.txt': undefined, 'hidden-1.txt': 'closed', 'hidden-2.txt': 'closed' });
      assert.equal(value.closedPeriods?.length, 1);
      const notices = value.notifications.filter(item => item.titleKey === 'whileClosed');
      assert.equal(notices.length, 1, 'one notification for all of them');
      assert.equal(notices[0].count, 2);

      await fs.writeFile(path.join(watched, 'after.txt'), 'x');
      const later = await second.waitFor(current => current.files.some(file => file.name === 'after.txt'));
      assert.equal(later.files.find(file => file.name === 'after.txt')?.savedOutside, undefined);
    } finally {
      second.local.close();
    }
  } finally {
    await fs.rm(directory, { recursive: true, force: true });
  }
});

test('only profiles opened during the shift wait for review; notifications can be cleared', async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'zamuvault-profiles-'));
  const watched = path.join(directory, 'Downloads');
  await fs.mkdir(watched);
  await fs.writeFile(path.join(directory, 'config.json'), JSON.stringify({ browserAutoDetect: true }));
  let openProfile = 'Profile 2';
  const app = await open(directory, watched, () => ['Default', 'Profile 1', 'Profile 2'].map(name => session(name, name === openProfile)));
  const statuses = (value: ShiftSessionState) => value.browsers.sessions.map(item => item.status);
  try {
    await app.post('/api/shift/start');
    assert.deepEqual(statuses(await app.post('/api/browsers/refresh')), ['idle', 'idle', 'detected']);
    openProfile = 'Default';
    assert.deepEqual(statuses(await app.post('/api/browsers/refresh')), ['detected', 'idle', 'detected'], 'a closed profile still waits');
    assert.deepEqual(statuses(await app.post('/api/browsers/clear')), ['cleared', 'idle', 'cleared']);

    await fs.writeFile(path.join(watched, 'a.txt'), 'x');
    await fs.writeFile(path.join(watched, 'b.txt'), 'x');
    const { notifications } = await app.waitFor(value => value.notifications.length === 2);
    const one = await app.post('/api/notifications/clear', { id: notifications[0].id });
    assert.deepEqual(one.notifications.map(item => item.id), [notifications[1].id]);
    const none = await app.post('/api/notifications/clear');
    assert.equal(none.notifications.length, 0);
    assert.equal(none.files.length, 2, 'the files stay in the review list');
    await delay(2500);
    assert.equal((await app.state()).notifications.length, 0, 'cleared notifications do not come back');
  } finally {
    app.local.close();
    await fs.rm(directory, { recursive: true, force: true });
  }
});

test('files saved between two shifts are shown, marked, in the next one', async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'zamuvault-between-'));
  const watched = path.join(directory, 'Downloads');
  await fs.mkdir(watched);
  const app = await open(directory, watched);
  try {
    await app.post('/api/shift/start');
    await delay(100);
    await fs.writeFile(path.join(watched, 'first-shift.txt'), 'x');
    await app.waitFor(value => value.files.length === 1);
    await app.post('/api/shift/end');
    await delay(50);
    await fs.writeFile(path.join(watched, 'between.txt'), 'x');
    await delay(50);
    await app.post('/api/shift/start');
    const value = await app.waitFor(current => current.files.length > 0);
    assert.deepEqual(value.files.map(file => [file.name, file.savedOutside]), [['between.txt', 'between']]);
    assert.deepEqual(value.notifications.map(item => item.titleKey), ['betweenShifts']);
  } finally {
    app.local.close();
    await fs.rm(directory, { recursive: true, force: true });
  }
});

test('turning a folder on during a shift lists what was saved in it since the shift began', async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'zamuvault-late-'));
  const watched = path.join(directory, 'Downloads');
  await fs.mkdir(watched);
  await fs.writeFile(path.join(watched, 'old.txt'), 'x');
  const app = await open(directory, watched);
  try {
    const { watchedFolders } = await app.waitFor(() => true);
    const id = watchedFolders.find(folder => folder.path === watched)!.id;
    await delay(50);
    await app.post('/api/shift/start');
    await app.post(`/api/folders/${id}/toggle`, { enabled: false });
    await delay(50);
    await fs.writeFile(path.join(watched, 'during.txt'), 'x');
    await app.post(`/api/folders/${id}/toggle`, { enabled: true });
    const value = await app.waitFor(current => current.files.length > 0);
    assert.deepEqual(value.files.map(file => [file.name, file.savedOutside]), [['during.txt', undefined]]);
  } finally {
    app.local.close();
    await fs.rm(directory, { recursive: true, force: true });
  }
});
