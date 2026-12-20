import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { createRequire } from 'node:module';
import { PassThrough } from 'node:stream';
import test from 'node:test';
import { updateStep } from '../shared/updates';

const require = createRequire(import.meta.url);
const { createStoreShortcut, createStoreStartup, createStoreUpdater } = require('../../store-updates.cjs');

/** A fake helper process that prints the given JSON lines and exits. */
function fakeSpawn(scripts: Record<string, object[]>, calls: string[][]) {
  return (_file: string, args: string[]) => {
    calls.push(args);
    const child = new EventEmitter() as EventEmitter & { stdout: PassThrough };
    child.stdout = new PassThrough();
    const lines = scripts[args[0]] ?? [];
    setImmediate(() => {
      for (const line of lines) child.stdout.write(JSON.stringify(line) + '\n');
      child.stdout.end();
      setImmediate(() => child.emit('close', 0));
    });
    return child;
  };
}

function updater(scripts: Record<string, object[]>, supported = true) {
  const calls: string[][] = [];
  const phases: string[] = [];
  const instance = createStoreUpdater({
    helperPath: 'helper.exe',
    currentVersion: '2.0.0',
    supported,
    getWindowHandle: () => '4242',
    onChange: (snapshot: { phase: string }) => phases.push(snapshot.phase),
    spawn: fakeSpawn(scripts, calls),
  });
  return { instance, calls, phases };
}

test('a Store update is reported with its version', async () => {
  const { instance, phases } = updater({ check: [{ type: 'check', count: 1, version: '2.0.1', mandatory: false, silent: true }] });
  const result = await instance.check();
  assert.equal(result.phase, 'available');
  assert.equal(result.latestVersion, '2.0.1');
  assert.deepEqual(phases, ['checking', 'available']);
});

test('no update means up to date, and offline errors are recognised', async () => {
  const none = updater({ check: [{ type: 'check', count: 0, version: '', mandatory: false, silent: false }] });
  assert.equal((await none.instance.check()).phase, 'upToDate');
  const offline = updater({ check: [{ type: 'error', code: 'exception', hresult: -2147012889 }] });
  const result = await offline.instance.check();
  assert.equal(result.phase, 'error');
  assert.equal(result.errorCode, 'offline');
});

test('install follows the Store progress and ends in a restart', async () => {
  const { instance, calls, phases } = updater({
    check: [{ type: 'check', count: 1, version: '2.0.1' }],
    install: [
      { type: 'progress', value: 0.2, state: 'Downloading' },
      { type: 'progress', value: 0.79, state: 'Downloading' },
      { type: 'progress', value: 0.9, state: 'Deploying' },
      { type: 'result', state: 'Completed' },
    ],
  });
  await instance.check();
  const result = await instance.install();
  assert.equal(result.phase, 'restarting');
  assert.deepEqual(calls.at(-1), ['install', '4242']);
  assert.ok(phases.includes('downloading') && phases.includes('installing'));
});

test('a cancelled Store dialog returns to the available state', async () => {
  const { instance } = updater({
    check: [{ type: 'check', count: 1, version: '2.0.1' }],
    install: [{ type: 'result', state: 'Canceled' }],
  });
  await instance.check();
  const result = await instance.install();
  assert.equal(result.phase, 'available');
  assert.equal(result.errorCode, 'canceled');
});

test('outside a Store install nothing runs', async () => {
  const { instance, calls } = updater({}, false);
  const result = await instance.check();
  assert.equal(result.errorCode, 'notSupported');
  assert.equal(calls.length, 0);
});

test('the progress is split into a download and an install step', () => {
  assert.deepEqual(updateStep(0.4), { step: 'download', percent: 50 });
  assert.deepEqual(updateStep(0.9), { step: 'install', percent: 50 });
  assert.deepEqual(updateStep(2), { step: 'install', percent: 100 });
});

test('store startup: reads the Windows startup task once and switches it through the helper', () => {
  const calls: string[][] = [];
  let windowsState = 'Disabled';
  const startup = createStoreStartup({
    helperPath: 'helper.exe',
    spawnSync: (_file: string, args: string[]) => {
      calls.push(args);
      if (args[0] === 'startup-set') windowsState = args[1] === 'on' ? 'Enabled' : 'Disabled';
      return { stdout: 'noise\r\n' + JSON.stringify({ type: 'startup', state: windowsState }) + '\r\n' };
    },
  });
  assert.equal(startup.isEnabled(), false);
  assert.equal(startup.isEnabled(), false);
  assert.deepEqual(calls, [['startup-get']]);
  assert.equal(startup.setEnabled(true), true);
  assert.equal(startup.isEnabled(), true);
  assert.equal(startup.setEnabled(false), false);
  assert.deepEqual(calls.map((args) => args.join(' ')), ['startup-get', 'startup-set on', 'startup-set off']);
});

test('store startup: a choice the user made in Windows wins, and a failed helper changes nothing', () => {
  const byUser = createStoreStartup({
    helperPath: 'helper.exe',
    spawnSync: () => ({ stdout: JSON.stringify({ type: 'startup', state: 'DisabledByUser' }) }),
  });
  assert.equal(byUser.setEnabled(true), false);
  assert.equal(byUser.state(), 'DisabledByUser');

  const broken = createStoreStartup({ helperPath: 'helper.exe', spawnSync: () => ({ stdout: '', error: new Error('spawn') }) });
  assert.equal(broken.isEnabled(), false);
  assert.equal(broken.setEnabled(true), false);
});

test('store shortcut: asks the helper, follows its answer, and reports a failure as null', () => {
  const calls: string[] = [];
  let onDesktop = false;
  const shortcut = createStoreShortcut({
    helperPath: 'helper.exe',
    spawnSync: (_file: string, args: string[]) => {
      calls.push(args.join(' '));
      if (args[1] === 'create') onDesktop = true;
      if (args[1] === 'remove') onDesktop = false;
      return { stdout: JSON.stringify({ type: 'shortcut', exists: onDesktop }) + '\r\n' };
    },
  });
  assert.equal(shortcut.exists(), false);
  assert.equal(shortcut.setPresent(true), true);
  assert.equal(shortcut.exists(), true);
  assert.equal(shortcut.setPresent(false), false);
  assert.deepEqual(calls, ['shortcut get', 'shortcut create', 'shortcut get', 'shortcut remove']);

  const broken = createStoreShortcut({ helperPath: 'helper.exe', spawnSync: () => ({ stdout: '{"error":"0x80070490"}' }) });
  assert.equal(broken.exists(), null);
  assert.equal(broken.setPresent(true), null);
});
