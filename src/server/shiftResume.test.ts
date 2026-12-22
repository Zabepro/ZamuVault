import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { setTimeout as delay } from 'node:timers/promises';
import { startServer } from '../../server';
import type { ShiftSessionState } from '../shared/types';

async function open(directory: string, watched: string) {
  const token = 'resume-test-token';
  const local = await startServer({
    token, rendererDirectory: directory, configFile: path.join(directory, 'config.json'), launchedInTray: false,
    knownFolders: [{ id: 'win-downloads', label: 'Downloads', path: watched, enabled: true, systemFolder: true }],
    idleSeconds: () => 0,
    trashItem: async () => {},
    openInstalledApps: async () => {},
    applyStartup: () => {},
    startupEnabled: () => false,
    onWarning: () => {},
    notify: () => {},
    readSystemSettings: async () => null, readInstalledApps: async () => [],
  });
  const http = (endpoint: string, body?: object) => fetch(local.url + endpoint, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', 'X-ZamuDesk-Access': token },
    body: body && JSON.stringify(body),
  });
  const state = async (): Promise<ShiftSessionState> => (await http('/api/state')).json();
  const waitFor = async (check: (value: ShiftSessionState) => boolean) => {
    for (let index = 0; index < 20; index += 1) {
      const value = await state();
      if (check(value)) return value;
      await delay(400);
    }
    return state();
  };
  return { local, http, state, waitFor };
}

test('a running shift continues after ZamuVault closes and opens again', async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'zamuvault-resume-'));
  const watched = path.join(directory, 'Downloads');
  await fs.mkdir(watched);
  await fs.writeFile(path.join(watched, 'before-shift.txt'), 'already here');
  const shiftFile = path.join(directory, 'active-shift.json');

  const first = await open(directory, watched);
  let shiftId = '';
  let startedAt: string | null = null;
  try {
    const started: ShiftSessionState = await (await first.http('/api/shift/start', { operatorLabel: 'Kituo 1' })).json();
    shiftId = started.shiftId;
    startedAt = started.startedAt;
    await fs.access(shiftFile);
    await delay(300);
    await fs.writeFile(path.join(watched, 'kept.txt'), 'kept');
    await fs.writeFile(path.join(watched, 'pending.txt'), 'pending');
    const detected = await first.waitFor(value => value.files.length === 2);
    assert.equal(detected.files.length, 2);
    const kept = detected.files.find(file => file.name === 'kept.txt')!;
    assert.equal((await first.http('/api/files/keep', { id: kept.id })).status, 200);
    const read = detected.notifications.find(notice => notice.subject === 'pending.txt')!;
    assert.equal((await first.http('/api/notifications/read', { id: read.id })).status, 200);
  } finally {
    first.local.close(); // Saves the shift, as when the setup closes ZamuVault for an update.
  }

  // Saved while ZamuVault was closed.
  await fs.writeFile(path.join(watched, 'while-closed.txt'), 'new');

  const second = await open(directory, watched);
  try {
    const resumed = await second.state();
    assert.equal(resumed.active, true);
    assert.equal(resumed.shiftId, shiftId);
    assert.equal(resumed.startedAt, startedAt);
    assert.equal(resumed.operatorLabel, 'Kituo 1');
    assert.equal(resumed.files.find(file => file.name === 'kept.txt')?.status, 'kept');
    assert.equal(resumed.files.find(file => file.name === 'pending.txt')?.status, 'pending');
    assert.equal(resumed.notifications.find(notice => notice.subject === 'pending.txt')?.read, true);

    const later = await second.waitFor(value => value.files.some(file => file.name === 'while-closed.txt'));
    assert.ok(later.files.some(file => file.name === 'while-closed.txt'));
    assert.ok(!later.files.some(file => file.name === 'before-shift.txt'));
    // Files from before the restart are not announced again.
    assert.equal(later.notifications.filter(notice => notice.subject === 'kept.txt').length, 1);
    assert.equal(later.notifications.filter(notice => notice.subject === 'while-closed.txt').length, 1);

    // Refusals carry a code the interface translates.
    const pending = later.files.find(file => file.name === 'pending.txt')!;
    const refused = await second.http('/api/files/delete', { id: pending.id, confirmed: false });
    assert.equal(refused.status, 400);
    assert.equal((await refused.json()).code, 'confirmRequired');
    const badFolder = await second.http('/api/folders', { path: 'relative\\folder' });
    assert.equal((await badFolder.json()).code, 'invalidFolder');

    const ended: ShiftSessionState = await (await second.http('/api/shift/end', {})).json();
    assert.equal(ended.active, false);
    assert.equal(ended.shiftHistory[0].shiftId, shiftId);
    assert.equal(ended.shiftHistory[0].filesKept, 1);
    await assert.rejects(fs.access(shiftFile));
  } finally {
    second.local.close();
  }

  // With no shift running, opening again starts with no shift.
  const third = await open(directory, watched);
  try {
    assert.equal((await third.state()).active, false);
  } finally {
    third.local.close();
    await fs.rm(directory, { recursive: true, force: true });
  }
});
