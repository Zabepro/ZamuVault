import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { profileOfWindow, resolveWindowsDownloads } from './windowsHost';

test('prefers the Downloads path resolved by Electron', async () => {
  const downloads = await mkdtemp(path.join(os.tmpdir(), 'zamuvault-downloads-'));
  try {
    assert.equal(await resolveWindowsDownloads(downloads), downloads);
  } finally {
    await rm(downloads, { recursive: true, force: true });
  }
});

test('a browser window names the profile it belongs to', () => {
  assert.equal(profileOfWindow('Chrome.ZDTHDIXQGDWYXDHOL4FWGGZ4.UserData.Profile2'), 'Profile 2');
  assert.equal(profileOfWindow('MSEdge.UserData.Profile11'), 'Profile 11');
  for (const id of ['Chrome', 'Chrome.ZDTHDIXQGDWYXDHOL4FWGGZ4', 'MSEdge', 'Chrome.UserData.Default']) {
    assert.equal(profileOfWindow(id), 'Default', id);
  }
  for (const id of ['Chrome.UserData.GuestProfile', 'Chrome.OtherFolder.Default', 'Chrome.OtherFolder.Profile1']) {
    assert.equal(profileOfWindow(id), null, id);
  }
  assert.equal(profileOfWindow(''), undefined);
});
