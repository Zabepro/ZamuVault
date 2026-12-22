import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { setTimeout as delay } from 'node:timers/promises';
import { startServer } from '../../server';
import type { NotificationItem, ShiftSessionState } from '../shared/types';

test('notifications: one per new folder, one per installer, none for temporary files or opened browsers', async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'zamuvault-notifications-'));
  const watched = path.join(directory, 'Downloads');
  await fs.mkdir(watched);
  const configFile = path.join(directory, 'config.json');
  await fs.writeFile(configFile, JSON.stringify({ browserAutoDetect: true }));
  const toasts: NotificationItem[] = [];
  const token = 'notification-test-token';
  const local = await startServer({
    token, rendererDirectory: directory, configFile, launchedInTray: false,
    knownFolders: [{ id: 'win-downloads', label: 'Downloads', path: watched, enabled: true, systemFolder: true }],
    idleSeconds: () => 0,
    trashItem: async () => {},
    openInstalledApps: async () => {},
    applyStartup: () => {},
    startupEnabled: () => false,
    onWarning: () => {},
    notify: item => { toasts.push(item); },
    readSystemSettings: async () => null, readInstalledApps: async () => [],
    readBrowserActivity: async enabled => ({
      autoDetectEnabled: enabled,
      lastCheckedAt: new Date().toISOString(),
      chrome: { installed: true, running: true, activeProfilesCount: 0 },
      edge: { installed: true, running: true, activeProfilesCount: 0 },
      sessions: [],
      privacyGuarantee: '',
    }),
  });
  const http = (endpoint: string, body?: object) => fetch(local.url + endpoint, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', 'X-ZamuDesk-Access': token },
    body: body && JSON.stringify(body),
  });
  const state = async (): Promise<ShiftSessionState> => (await http('/api/state')).json();

  try {
    assert.equal((await http('/api/shift/start', {})).status, 200);
    await delay(300);
    const project = path.join(watched, 'Project');
    await fs.mkdir(project);
    for (const name of ['a.txt', 'b.txt', 'c.txt']) await fs.writeFile(path.join(project, name), name);
    await fs.writeFile(path.join(watched, 'notes.txt'), 'notes');
    await fs.writeFile(path.join(watched, 'setup.exe'), 'not a real installer');
    await fs.writeFile(path.join(watched, '~$draft.docx'), 'office owner file');
    await fs.writeFile(path.join(watched, 'desktop.ini'), '[.ShellClassInfo]');
    await fs.writeFile(path.join(watched, 'Shortcut.lnk'), 'shortcut');

    let current = await state();
    for (let index = 0; index < 20 && current.files.length < 6; index += 1) {
      await delay(500);
      current = await state();
    }
    await http('/api/browsers/refresh', {});
    current = await state();

    const names = current.files.map(file => file.name).sort();
    assert.deepEqual(names, ['Shortcut.lnk', 'a.txt', 'b.txt', 'c.txt', 'notes.txt', 'setup.exe']);

    const byKey = (key: NotificationItem['titleKey']) => current.notifications.filter(item => item.titleKey === key);
    assert.equal(byKey('newFolder').length, 1);
    assert.equal(byKey('newFolder')[0].subject, 'Project');
    assert.equal(byKey('newFolder')[0].count, 3);
    assert.deepEqual(byKey('newFile').map(item => item.subject), ['notes.txt']);
    assert.deepEqual(byKey('newInstaller').map(item => item.subject), ['setup.exe']);
    assert.equal(current.notifications.length, 3, 'no notification for the shortcut, temporary files or opened browsers');
    assert.equal(toasts.length, 3);
  } finally {
    local.close();
    await fs.rm(directory, { recursive: true, force: true }).catch(() => {});
  }
});
