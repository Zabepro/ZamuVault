import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import {
  UpdateError,
  compareVersions,
  createUpdater,
  isNewerVersion,
  normalizeManifest,
  parseVersion,
} from './updater';

const sha256 = (buffer: Buffer) => createHash('sha256').update(buffer).digest('hex');

test('updater: version numbers are compared the way Windows users expect', () => {
  assert.deepEqual(parseVersion('1.6.0'), { major: 1, minor: 6, patch: 0, prerelease: null });
  assert.deepEqual(parseVersion(' 2.0 '), { major: 2, minor: 0, patch: 0, prerelease: null });
  assert.equal(parseVersion('1.6.0.0'), null);
  assert.equal(parseVersion('latest'), null);

  assert.equal(compareVersions('1.6.0', '1.6.0'), 0);
  assert.equal(compareVersions('1.6.1', '1.6.0'), 1);
  assert.equal(compareVersions('1.5.9', '1.6.0'), -1);
  assert.equal(compareVersions('1.10.0', '1.9.9'), 1);
  assert.equal(compareVersions('2.0.0', '1.99.99'), 1);
  // A preview of a newer version is still newer than the release before it.
  assert.equal(compareVersions('1.6.1-beta.2', '1.6.0'), 1);
  // ...but the finished release wins over its own preview.
  assert.equal(compareVersions('1.6.1', '1.6.1-beta.2'), 1);
  assert.equal(compareVersions('1.6.1-beta.10', '1.6.1-beta.9'), 1);

  assert.equal(isNewerVersion('1.6.1', '1.6.0'), true);
  assert.equal(isNewerVersion('1.6.0', '1.6.0'), false);
  assert.equal(isNewerVersion('1.5.0', '1.6.0'), false);
});

test('updater: a feed is only accepted when it names a real version, a safe address and a checksum', () => {
  const good = normalizeManifest({
    version: '1.7.0',
    releasedAt: '2026-12-20T09:00:00Z',
    notes: { sw: ['Faili mpya'], en: 'New files' },
    url: 'https://example.com/ZamuVault-Setup-1.7.0-x64.exe',
    size: 1024,
    sha256: 'A'.repeat(64),
  });
  assert.equal(good.version, '1.7.0');
  assert.equal(good.sha256, 'a'.repeat(64));
  assert.deepEqual(good.notes.sw, ['Faili mpya']);
  assert.deepEqual(good.notes.en, ['New files']);
  assert.equal(good.mandatory, false);

  const same = (raw: unknown) => {
    assert.throws(() => normalizeManifest(raw), (error: unknown) => {
      assert.equal(error instanceof UpdateError, true);
      assert.equal((error as UpdateError).code, 'invalidManifest');
      return true;
    });
  };

  same(null);
  same({});
  same({ version: '1.7' });
  same({ version: '1.7.0', url: 'http://example.com/setup.exe', sha256: 'a'.repeat(64) });
  same({ version: '1.7.0', url: 'https://example.com/setup.exe' });
  same({ version: '1.7.0', url: 'https://example.com/setup.exe', sha256: 'abc' });
  same({ version: '1.7.0', url: 'https://example.com/setup.exe', sha256: 'a'.repeat(64), size: 900 * 1024 * 1024 });
  // A local preview feed is allowed during development only.
  assert.equal(
    normalizeManifest(
      { version: '1.7.0', url: 'http://127.0.0.1:9000/setup.exe', sha256: 'a'.repeat(64) },
      ['127.0.0.1'],
    ).version,
    '1.7.0',
  );
});

async function withFeed(
  handler: (request: http.IncomingMessage, response: http.ServerResponse) => void,
  run: (feedUrl: string) => Promise<void>,
) {
  const server = http.createServer(handler);
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  try {
    await run(`http://127.0.0.1:${port}/update.json`);
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()));
  }
}

test('updater: checking the feed reports a new version, the same version, or a broken feed', async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'ZamuVault-update-'));

  await withFeed((request, response) => {
    if (request.url === '/missing.json') {
      response.writeHead(404).end('not here');
      return;
    }
    if (request.url === '/broken.json') {
      response.writeHead(200, { 'Content-Type': 'application/json' }).end('{ not json');
      return;
    }
    response.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({
      version: request.url === '/same.json' ? '1.6.0' : '1.7.0',
      notes: { sw: ['Sasisho'], en: ['Update'] },
      url: 'https://example.com/ZamuVault-Setup-1.7.0-x64.exe',
      sha256: 'b'.repeat(64),
      size: 10,
    }));
  }, async (feedUrl) => {
    const changes: string[] = [];
    const updater = createUpdater({
      currentVersion: '1.6.0',
      feedUrl,
      downloadDirectory: directory,
      onChange: snapshot => changes.push(snapshot.phase),
    });

    assert.equal((await updater.check()).phase, 'available');
    assert.equal(updater.getSnapshot().latestVersion, '1.7.0');
    assert.deepEqual(updater.getSnapshot().notes.en, ['Update']);
    assert.equal(updater.getSnapshot().progress, 0);
    assert.equal(changes[0], 'checking');

    const same = createUpdater({ currentVersion: '1.6.0', feedUrl: feedUrl.replace('update.json', 'same.json'), downloadDirectory: directory });
    assert.equal((await same.check()).phase, 'upToDate');

    const missing = createUpdater({ currentVersion: '1.6.0', feedUrl: feedUrl.replace('update.json', 'missing.json'), downloadDirectory: directory });
    const offline = await missing.check();
    assert.equal(offline.phase, 'error');
    assert.equal(offline.errorCode, 'offline');

    const broken = createUpdater({ currentVersion: '1.6.0', feedUrl: feedUrl.replace('update.json', 'broken.json'), downloadDirectory: directory });
    const invalid = await broken.check();
    assert.equal(invalid.phase, 'error');
    assert.equal(invalid.errorCode, 'invalidManifest');

    const unset = createUpdater({ currentVersion: '1.6.0', feedUrl: '', downloadDirectory: directory });
    assert.equal((await unset.check()).errorCode, 'feedMissing');
  });

  await fs.rm(directory, { recursive: true, force: true });
});

test('updater: overlapping checks share one request and both receive the final status', async () => {
  let requests = 0;
  const updater = createUpdater({
    currentVersion: '1.6.0',
    feedUrl: 'https://updates.example.com/update.json',
    downloadDirectory: os.tmpdir(),
    fetchImpl: async () => {
      requests++;
      await new Promise(resolve => setTimeout(resolve, 25));
      return new Response(JSON.stringify({
        version: '1.6.0',
        url: 'https://updates.example.com/ZamuVault-Setup-1.6.0-x64.exe',
        sha256: 'b'.repeat(64),
        size: 10,
      }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    },
  });

  const first = updater.check();
  const second = updater.check();
  assert.equal(updater.getSnapshot().phase, 'checking');
  const results = await Promise.all([first, second]);
  assert.equal(requests, 1);
  assert.deepEqual(results.map(result => result.phase), ['upToDate', 'upToDate']);
});

test('updater: the setup is downloaded, checked against its checksum and kept for the installer', async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'ZamuVault-download-'));
  const payload = Buffer.alloc(320 * 1024, 7);
  // A second setup with a deliberately wrong checksum must never be run.
  const wrongPayload = Buffer.alloc(64 * 1024, 9);

  await withFeed((request, response) => {
    if (request.url === '/ZamuVault-Setup-1.7.0-x64.exe') {
      response.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Length': payload.length });
      response.end(payload);
      return;
    }
    if (request.url === '/wrong.exe') {
      response.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Length': wrongPayload.length });
      response.end(wrongPayload);
      return;
    }
    if (request.url === '/bad.json') {
      response.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({
        version: '1.7.0',
        url: `http://${request.headers.host}/wrong.exe`,
        sha256: sha256(payload),
        size: wrongPayload.length,
      }));
      return;
    }
    response.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({
      version: '1.7.0',
      url: `http://${request.headers.host}/ZamuVault-Setup-1.7.0-x64.exe`,
      sha256: sha256(payload),
      size: payload.length,
      notes: { sw: ['Faili mpya'], en: ['New files'] },
    }));
  }, async (feedUrl) => {
    const seen: number[] = [];
    const seenPhases: string[] = [];
    const updater = createUpdater({
      currentVersion: '1.6.0',
      feedUrl,
      downloadDirectory: directory,
      onChange: snapshot => {
        seen.push(snapshot.progress);
        seenPhases.push(snapshot.phase);
      },
    });

    await updater.check();
    const ready = await updater.download();
    assert.equal(ready.phase, 'ready');
    assert.equal(ready.progress, 1);
    assert.equal(ready.downloadedBytes, payload.length);
    assert.equal(updater.getSnapshot().sizeBytes, payload.length);
    assert.ok(seen.some(value => value > 0 && value < 1), 'progress should move in steps');

    const installer = updater.getInstallerPath();
    assert.ok(installer && installer.endsWith('ZamuVault-Setup-1.7.0-x64.exe'));
    assert.deepEqual(await fs.readFile(installer as string), payload);
    assert.ok(seenPhases.includes('verifying'));

    // A scheduled check must not discard a verified installer or reset its ready state.
    const stillReady = await updater.check();
    assert.equal(stillReady.phase, 'ready');
    assert.equal(updater.getInstallerPath(), installer);
    assert.equal(updater.markInstalling().phase, 'installing');
    const retryable = updater.markInstallFailed('Installer launch failed.');
    assert.equal(retryable.phase, 'ready');
    assert.equal(retryable.errorCode, 'installFailed');

    const broken = createUpdater({ currentVersion: '1.6.0', feedUrl: feedUrl.replace('update.json', 'bad.json'), downloadDirectory: directory });
    await broken.check();
    const rejected = await broken.download();
    assert.equal(rejected.phase, 'available');
    assert.equal(rejected.errorCode, 'checksumMismatch');
    assert.equal(broken.getInstallerPath(), null);
    const leftovers = await fs.readdir(directory);
    assert.deepEqual(leftovers.filter(name => name.endsWith('.part')), []);

    // Old setups are removed, the one that is about to be installed is kept.
    updater.cleanup('1.7.0');
    assert.deepEqual((await fs.readdir(directory)).sort(), ['ZamuVault-Setup-1.7.0-x64.exe']);
  });

  await fs.rm(directory, { recursive: true, force: true });
});
