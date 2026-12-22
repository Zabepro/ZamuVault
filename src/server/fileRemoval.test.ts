import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { setTimeout as delay } from 'node:timers/promises';
import { startServer } from '../../server';
import type { ShiftSessionState } from '../shared/types';

/** Starts a shift on an empty watched folder; the Recycle Bin is a folder next to it. */
async function shiftWith(names: string[], run: (context: {
  watched: string; bin: string;
  http: (endpoint: string, body?: object) => Promise<Response>;
  waitFor: (check: (value: ShiftSessionState) => boolean) => Promise<ShiftSessionState>;
}) => Promise<void>) {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'zamuvault-removal-'));
  const watched = path.join(directory, 'Downloads');
  const bin = path.join(directory, 'bin');
  await fs.mkdir(watched);
  await fs.mkdir(bin);
  const token = 'removal-test-token';
  const local = await startServer({
    token, rendererDirectory: directory, configFile: path.join(directory, 'config.json'), launchedInTray: false,
    knownFolders: [{ id: 'win-downloads', label: 'Downloads', path: watched, enabled: true, systemFolder: true }],
    idleSeconds: () => 0,
    trashItem: file => fs.rename(file, path.join(bin, path.basename(file))),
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
  const waitFor = async (check: (value: ShiftSessionState) => boolean) => {
    for (let index = 0; index < 25; index += 1) {
      const value: ShiftSessionState = await (await http('/api/state')).json();
      if (check(value)) return value;
      await delay(300);
    }
    assert.fail('The expected state was not reached.');
  };
  try {
    await http('/api/shift/start', { operatorLabel: 'Test' });
    await delay(200);
    for (const name of names) await fs.writeFile(path.join(watched, name), name);
    await waitFor(value => value.files.length === names.length);
    await run({ watched, bin, http, waitFor });
  } finally {
    local.close();
    await fs.rm(directory, { recursive: true, force: true });
  }
}

const status = (value: ShiftSessionState, name: string) => value.files.find(file => file.name === name)?.status;

test('permanent and Recycle Bin removal take the files off the disk', () =>
  shiftWith(['one.txt', 'two.txt', 'bin.txt'], async ({ watched, bin, http, waitFor }) => {
    const { files } = await waitFor(() => true);
    const id = (name: string) => files.find(file => file.name === name)!.id;
    const batch = await http('/api/files/delete-batch', { ids: [id('one.txt'), id('two.txt')], confirmed: true, permanent: true });
    assert.equal(batch.status, 200);
    assert.equal((await http('/api/files/delete', { id: id('bin.txt'), confirmed: true })).status, 200);
    assert.deepEqual(await fs.readdir(watched), []);
    assert.deepEqual(await fs.readdir(bin), ['bin.txt']);
  }));

test('a file deleted outside ZamuVault stops waiting for review', () =>
  shiftWith(['gone.txt', 'stays.txt', 'setup.exe'], async ({ watched, waitFor }) => {
    await fs.rm(path.join(watched, 'gone.txt'));
    await fs.rm(path.join(watched, 'setup.exe'));
    const value = await waitFor(state => status(state, 'gone.txt') === 'deleted' && status(state, 'setup.exe') === 'deleted');
    assert.equal(status(value, 'stays.txt'), 'pending');
    assert.equal(value.apps.find(app => app.name === 'setup.exe')?.status, 'removed');
  }));

test('removing files that are already gone succeeds and does not hold back the rest', () =>
  shiftWith(['gone.txt', 'here.txt'], async ({ watched, http, waitFor }) => {
    const { files } = await waitFor(() => true);
    await fs.rm(path.join(watched, 'gone.txt'));
    const response = await http('/api/files/delete-batch', { ids: files.map(file => file.id), confirmed: true, permanent: true });
    assert.equal(response.status, 200);
    const value: ShiftSessionState = await response.json();
    assert.ok(value.files.every(file => file.status === 'deleted'));
    assert.deepEqual(await fs.readdir(watched), []);
  }));

test('a file restored from the Recycle Bin waits for review again', () =>
  shiftWith(['back.txt'], async ({ watched, bin, http, waitFor }) => {
    const { files } = await waitFor(() => true);
    await http('/api/files/delete', { id: files[0].id, confirmed: true });
    await fs.rename(path.join(bin, 'back.txt'), path.join(watched, 'back.txt'));
    await waitFor(state => status(state, 'back.txt') === 'pending');
  }));
