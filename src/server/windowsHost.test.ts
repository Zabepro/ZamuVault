import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { resolveWindowsDownloads } from './windowsHost';

test('prefers the Downloads path resolved by Electron', async () => {
  const downloads = await mkdtemp(path.join(os.tmpdir(), 'zamuvault-downloads-'));
  try {
    assert.equal(await resolveWindowsDownloads(downloads), downloads);
  } finally {
    await rm(downloads, { recursive: true, force: true });
  }
});
