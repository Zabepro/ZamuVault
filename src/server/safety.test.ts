import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { setTimeout as delay } from 'node:timers/promises';
import { startServer } from '../../server';
import { settingLevel } from '../shared/systemSettings';
import type { ActivityEntry, ShiftSessionState } from '../shared/types';
import { parseSettings, type OsInstalledAppSnapshot, type SettingsSnapshot } from './windowsHost';

const program = (name: string): OsInstalledAppSnapshot => ({
  key: `registry:${name}`, name, installPath: '', publisher: 'Maker', appType: 'EXE', source: 'windows-registry',
});
const settings = (firewall: 'on' | 'off', startup: string[]): SettingsSnapshot => new Map([
  ['firewall', { value: firewall, items: [] }],
  ['startup', { value: startup.join('|'), items: startup }],
]);

async function setup(config?: (directory: string) => object) {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'zamuvault-safety-'));
  const folder = async (name: string) => {
    const target = path.join(directory, name);
    await fs.mkdir(target, { recursive: true });
    return target;
  };
  const [downloads, documents] = [await folder('Downloads'), await folder('Documents')];
  const configFile = path.join(directory, 'config.json');
  if (config) await fs.writeFile(configFile, JSON.stringify(config(directory)));
  const live = { apps: [program('Office'), program('Player')], settings: settings('on', ['Updater']) };
  const token = 'safety-test-token';
  const open = () => startServer({
    token, rendererDirectory: directory, configFile, launchedInTray: false, uninstalledAfterMs: 0,
    knownFolders: [
      { id: 'win-downloads', label: 'Downloads', path: downloads, enabled: true, systemFolder: true },
      { id: 'win-documents', label: 'Documents', path: documents, enabled: true, systemFolder: true },
    ],
    idleSeconds: () => 0, trashItem: async () => {}, openInstalledApps: async () => {}, applyStartup: () => {},
    startupEnabled: () => false, onWarning: () => {}, notify: () => {},
    readInstalledApps: async () => live.apps, readSystemSettings: async () => live.settings,
    readBrowserActivity: async enabled => ({
      autoDetectEnabled: enabled, lastCheckedAt: null, sessions: [], privacyGuarantee: '',
      chrome: { installed: false, running: false, activeProfilesCount: 0 },
      edge: { installed: false, running: false, activeProfilesCount: 0 },
    }),
  });
  let local = await open();
  const call = async <T = ShiftSessionState>(endpoint: string, body?: object): Promise<T> => (await fetch(local.url + endpoint, {
    method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', 'X-ZamuDesk-Access': token },
    body: body && JSON.stringify(body),
  })).json() as Promise<T>;
  return {
    live, call, documents, configFile,
    restart: async () => { local.close(); local = await open(); },
    close: async () => { local.close(); await fs.rm(directory, { recursive: true, force: true }); },
  };
}

test('the standard folders are on for a new computer, and switched on once for an older installation', async () => {
  const fresh = await setup();
  const older = await setup(directory => ({
    watchedFolders: [
      { id: 'win-downloads', label: 'Downloads', path: path.join(directory, 'Downloads'), enabled: false },
      { id: 'win-documents', label: 'Documents', path: path.join(directory, 'Documents'), enabled: false },
    ],
  }));
  try {
    const enabled = (state: ShiftSessionState) => state.watchedFolders.map(folder => [folder.id, folder.enabled]);
    assert.deepEqual(enabled(await fresh.call('/api/state')), [['win-downloads', true], ['win-documents', true]]);
    assert.deepEqual(enabled(await older.call('/api/state')), [['win-downloads', false], ['win-documents', true]]);
    // Switched off afterwards, it stays off.
    await older.call('/api/folders/win-documents/toggle', { enabled: false });
    await older.restart();
    assert.deepEqual(enabled(await older.call('/api/state')), [['win-downloads', false], ['win-documents', false]]);
  } finally {
    await fresh.close();
    await older.close();
  }
});

test('an uninstalled program and a changed Windows setting wait for review, also after a restart', async () => {
  const app = await setup();
  try {
    await app.call('/api/shift/start', {});
    await delay(200);
    app.live.apps = [program('Office')];
    app.live.settings = settings('off', ['Updater', 'Unknown']);
    let state = await app.call('/api/files/scan', {});
    assert.deepEqual(state.apps.map(item => [item.name, item.uninstalled, item.status]), [['Player', true, 'pending']]);
    assert.deepEqual(state.settings.map(item => [item.id, item.value, item.change?.status, item.change?.from.items]),
      [['firewall', 'off', 'pending', []], ['startup', 'Updater|Unknown', 'pending', ['Updater']]]);
    assert.deepEqual(state.notifications.map(item => item.titleKey).sort(), ['appUninstalled', 'settingChanged', 'settingChanged']);

    state = await app.call('/api/settings/review', { ids: ['startup', 'made-up'] });
    assert.equal(state.settings[1].change?.status, 'reviewed');
    await app.restart();
    state = await app.call('/api/files/scan', {});
    assert.deepEqual(state.settings.map(item => item.change?.status), ['pending', 'reviewed']);
    assert.equal(state.apps.length, 1);

    // Put back as it was, nothing waits any more.
    app.live.apps = [program('Office'), program('Player')];
    app.live.settings = settings('on', ['Updater']);
    state = await app.call('/api/files/scan', {});
    assert.deepEqual(state.settings.map(item => item.change), [undefined, undefined]);
    assert.deepEqual(state.apps, []);
  } finally {
    await app.close();
  }
});

test('the record of a shift keeps every event with its time, and is cleared with the history', async () => {
  const app = await setup();
  try {
    const { shiftId } = await app.call('/api/shift/start', {});
    await delay(200);
    await Promise.all([1, 2, 3].map(index => fs.writeFile(path.join(app.documents, `letter-${index}.docx`), 'x')));
    let state = await app.call('/api/state');
    for (let index = 0; index < 25 && state.files.length < 3; index += 1) {
      await delay(300);
      state = await app.call('/api/state');
    }
    await app.call('/api/files/keep', { id: state.files[0].id });
    app.live.settings = settings('off', ['Updater']);
    await app.call('/api/files/scan', {});
    await app.restart();
    await app.call('/api/shift/end', {});

    const record = await app.call<ActivityEntry[]>(`/api/activity/${shiftId}`);
    assert.deepEqual(record.map(entry => [entry.kind, entry.count ?? 1]).reverse(),
      [['shiftStarted', 1], ['fileFound', 3], ['fileKept', 1], ['settingChanged', 1], ['shiftEnded', 1]]);
    assert.equal(record.every(entry => !Number.isNaN(Date.parse(entry.at))), true);
    await app.call('/api/history/clear', {});
    assert.deepEqual(await app.call(`/api/activity/${shiftId}`), []);
  } finally {
    await app.close();
  }
});

test('Windows settings are read from the helper replies', () => {
  const reply = JSON.stringify({
    firewall: ['2', '|1', '|0', '|1'], tamper: ['off'], uac: ['1', '5'], remoteDesktop: ['off'], startup: ['', 'Spotify\tC:\\s.exe', 'electron.app.ZamuVault\tz.exe'],
    proxy: ['', '10.0.0.1:80'], dns: [''], hosts: [''], defaultBrowser: ['ChromeHTML'],
  });
  const read = parseSettings(reply, '["off|Old AV","on|Windows Defender"]')!;
  assert.deepEqual(read.get('startup')!.items, ['Spotify']);
  assert.deepEqual(read.get('antivirus'), { value: 'on', items: ['Windows Defender'] });
  assert.equal(settingLevel('tamper', read.get('tamper')!), 'risk');
  // Another antivirus is in charge: Tamper Protection does not apply.
  assert.equal(parseSettings(reply, '["off|Windows Defender","on|Other AV"]')!.has('tamper'), false);
  assert.equal(settingLevel('firewall', read.get('firewall')!), 'risk');
  assert.equal(settingLevel('proxy', read.get('proxy')!), 'info');
  assert.equal(settingLevel('dns', read.get('dns')!), 'ok');
  assert.deepEqual(read.get('defaultBrowser')!.items, ['Google Chrome']);
  // Without an antivirus answer the setting is unknown, not "off".
  assert.equal(parseSettings(reply, 'error')!.has('antivirus'), false);
  assert.equal(parseSettings('error', null), null);
});

test('the firewall and UAC are read as they really work on different computers', () => {
  const read = (firewall: string[], uac: string[], firewalls: string | null = null) => {
    const settings = parseSettings(JSON.stringify({
      firewall, tamper: [''], uac, remoteDesktop: ['off'], startup: [''], proxy: [''], dns: [''], hosts: [''], defaultBrowser: [''],
    }), null, firewalls)!;
    return [settings.get('firewall')?.value, settings.get('firewall')?.items.join(), settings.get('uac')?.value];
  };
  const on = ['2', '|1', '|1', '|1'];
  const off = ['2', '|0', '|0', '|0'];
  assert.deepEqual(read(on, ['1', '5']), ['on', '', 'on']);
  // "Never notify" and UAC switched off entirely.
  assert.equal(read(on, ['1', '0'])[2], 'off');
  assert.equal(read(on, ['0', '5'])[2], 'off');
  // An office policy decides over the computer's own setting, in both directions.
  assert.equal(read(['2', '|1', '0|1', '|1'], ['1', '5'])[0], 'off');
  assert.equal(read(['2', '1|0', '1|0', '1|0'], ['1', '5'])[0], 'on');
  // The firewall service is disabled; nothing could be read.
  assert.equal(read(['4', '|1', '|1', '|1'], ['1', '5'])[0], 'off');
  assert.equal(read(['', '|', '|', '|'], ['1', '5'])[0], undefined);
  // A firewall from another maker counts only while it is on.
  assert.deepEqual(read(off, ['1', '5'], '["on|Kaspersky"]').slice(0, 2), ['on', 'Kaspersky']);
  assert.deepEqual(read(off, ['1', '5'], '["off|Kaspersky"]').slice(0, 2), ['off', '']);
  assert.equal(read(off, ['1', '5'], 'error')[0], 'off');
});

test('the name of the shift holder is optional, survives a restart and stays in the history', async () => {
  const app = await setup();
  try {
    assert.equal((await app.call('/api/shift/start', { operatorName: `  Asha   Juma ${'x'.repeat(60)}` })).operatorName, `Asha Juma ${'x'.repeat(30)}`);
    await app.call('/api/shift/end', {});
    const { shiftId } = await app.call('/api/shift/start', { operatorName: 'Asha Juma' });
    await app.restart();
    assert.equal((await app.call('/api/state')).operatorName, 'Asha Juma');
    const record = await app.call<ActivityEntry[]>(`/api/activity/${shiftId}`);
    assert.equal(record.find(item => item.kind === 'shiftStarted')?.subject, 'Asha Juma');
    const ended = await app.call('/api/shift/end', {});
    assert.equal(ended.shiftHistory[0].operatorName, 'Asha Juma');
    assert.equal(ended.operatorName, undefined);
    // No name: the next shift does not inherit the last one.
    assert.equal((await app.call('/api/shift/start', { operatorName: '   ' })).operatorName, undefined);
  } finally {
    await app.close();
  }
});
