import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { setTimeout as delay } from 'node:timers/promises';
import { startServer } from '../../server';

test('local service guards actions and reviews a real new file during a shift', async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'zamudesk-verification-'));
  const watched = path.join(directory, 'Downloads');
  await fs.mkdir(watched);
  const filename = path.join(watched, 'handover-notes.txt');
  const existingFilename = path.join(watched, 'existing-notes.txt');
  await fs.writeFile(existingFilename, 'Before this shift');
  const configFile = path.join(directory, 'config.json');
  await fs.writeFile(configFile, JSON.stringify({
    watchedFolders: [{ id: 'win-downloads', label: 'Downloads', path: watched, enabled: false }],
    browserAutoDetect: true,
  }));
  let chromeOpen = false;
  let edgeOpen = false;
  const token = 'token-for-this-process-only';
  const moved: string[] = [];
  const local = await startServer({
    token, rendererDirectory: directory, configFile,
    launchedInTray: false,
    knownFolders: [{ id: 'win-downloads', label: 'Downloads', path: watched, enabled: true, systemFolder: true }],
    idleSeconds: () => 0,
    trashItem: async (item) => {
      moved.push(item);
      await fs.rename(item, path.join(directory, 'recycled.txt'));
    },
    openInstalledApps: async () => {},
    applyStartup: () => {},
    startupEnabled: () => false,
    onWarning: () => {},
    notify: () => {},
    readInstalledApps: async () => [],
    readBrowserActivity: async enabled => ({
      autoDetectEnabled: enabled,
      lastCheckedAt: enabled ? new Date().toISOString() : null,
      chrome: { installed: true, running: enabled && chromeOpen, activeProfilesCount: 0 },
      edge: { installed: true, running: enabled && edgeOpen, activeProfilesCount: 0 },
      sessions: [],
      privacyGuarantee: '',
    }),
  });
  const http = (endpoint: string, body?: object) => fetch(local.url + endpoint, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', 'X-ZamuDesk-Access': token },
    body: body && JSON.stringify(body),
  });

  try {
    assert.equal((await fetch(local.url + '/api/state')).status, 403);
    const initial = await http('/api/state');
    assert.equal(initial.status, 200);
    const { watchedFolders } = await initial.json();
    assert.equal(watchedFolders[0]?.id, 'win-downloads');
    assert.equal(watchedFolders[0]?.enabled, false);
    local.resumeDownloads();
    local.resumeDownloads();
    const restored = await (await http('/api/state')).json();
    assert.equal(restored.watchedFolders[0]?.enabled, true);
    assert.equal((await fetch(local.url + '/api/folders/win-downloads', {
      method: 'DELETE',
      headers: { 'X-ZamuDesk-Access': token },
    })).status, 400);
    assert.equal((await http('/api/shift/start', {})).status, 200);
    const activeConfig = JSON.parse(await fs.readFile(configFile, 'utf8'));
    assert.equal(activeConfig.watchedFolders[0]?.id, 'win-downloads');
    await fs.writeFile(filename + '.crdownload', 'Draft', 'utf8');
    await delay(2500);
    assert.deepEqual((await (await http('/api/state')).json()).files, []);
    await fs.rename(filename + '.crdownload', filename);

    let item: { id: string; name: string } | undefined;
    for (let index = 0; index < 12 && !item; index += 1) {
      await delay(500);
      const state = await (await http('/api/state')).json();
      item = state.files[0];
    }
    assert.equal(item?.name, 'handover-notes.txt');
    const detected = await (await http('/api/state')).json();
    assert.equal(detected.notifications.filter((notice: { kind: string }) => notice.kind === 'file').length, 1);
    assert.equal(detected.notifications[0].subject, 'handover-notes.txt');
    assert.equal(detected.notifications[0].targetId, item?.id);

    edgeOpen = true;
    chromeOpen = true;
    await http('/api/browsers/refresh', {});
    await http('/api/browsers/refresh', {});
    const browsers = await (await http('/api/state')).json();
    assert.equal(browsers.browsers.edge.running, true);
    assert.equal(browsers.browsers.chrome.running, true);
    assert.deepEqual(browsers.browsers.sessions, []);
    // Opening a browser is shown on the Browsers page only; it raises no notification.
    assert.equal(browsers.notifications.filter((notice: { kind: string }) => notice.kind === 'browser').length, 0);
    const id = item!.id;
    assert.equal((await http('/api/files/delete', { id, confirmed: false })).status, 400);
    await fs.access(filename);
    assert.equal((await http('/api/files/delete', { id, confirmed: true })).status, 200);
    assert.equal(moved.length, 1);
    // The service works with the full long path; the temp folder may be given with a short (8.3) name.
    assert.equal(path.relative(path.join(await fs.realpath(watched), 'handover-notes.txt'), moved[0]), '');

    await fs.writeFile(existingFilename, 'Updated in this shift with a different size');
    let replacementDetected = false;
    for (let index = 0; index < 12 && !replacementDetected; index += 1) {
      await delay(500);
      const state = await (await http('/api/state')).json();
      replacementDetected = state.files.some((file: { name: string }) => file.name === 'existing-notes.txt');
    }
    assert.equal(replacementDetected, true);
    const ended = await http('/api/shift/end', {});
    assert.equal(ended.status, 200);
    assert.deepEqual((await ended.json()).files, []);
    const config = JSON.parse(await fs.readFile(configFile, 'utf8'));
    assert.equal(config.watchedFolders[0]?.id, 'win-downloads');
    assert.equal(config.shiftHistory[0].filesDeleted, 1);
    assert.equal((await http('/api/protection/test-warning', {})).status, 404);
  } finally {
    local.close();
    for (const name of ['config.json', 'recycled.txt']) await fs.unlink(path.join(directory, name)).catch(() => {});
    for (const name of ['handover-notes.txt', 'handover-notes.txt.crdownload', 'existing-notes.txt']) {
      await fs.unlink(path.join(watched, name)).catch(() => {});
    }
    await fs.rmdir(watched).catch(() => {});
    await fs.rmdir(directory).catch(() => {});
  }
});

