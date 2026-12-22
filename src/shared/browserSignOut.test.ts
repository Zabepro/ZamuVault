import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  allBrowserProfileTargets,
  browserProfileTarget,
  isBrowserProfileAction,
  isSafeProfileFolder,
} from './browserSignOut';

test('sign-out opens only the official provider pages, or a window of the profile', () => {
  assert.equal(browserProfileTarget('chrome', 'web'), 'https://accounts.google.com/Logout');
  assert.equal(browserProfileTarget('edge', 'web'), 'https://login.microsoftonline.com/common/oauth2/v2.0/logout');
  for (const browser of ['chrome', 'edge'] as const) {
    assert.equal(browserProfileTarget(browser, 'clear'), null);
    assert.equal(browserProfileTarget(browser, 'account'), null);
  }
});

test('only known actions and browser-made profile folders are accepted', () => {
  for (const action of ['account', 'web', 'clear']) assert.equal(isBrowserProfileAction(action), true);
  for (const action of ['', 'history', 'ACCOUNT', 1, null, undefined]) assert.equal(isBrowserProfileAction(action), false);
  for (const folder of ['Default', 'Profile 1', 'Profile 12', 'Profile 999']) assert.equal(isSafeProfileFolder(folder), true);
  for (const folder of ['', 'default', 'Profile 0', 'Profile 1000', 'Profile 1 ', '..\\Default', 'Profile 1" --flag', 'C:\\x', 7]) {
    assert.equal(isSafeProfileFolder(folder), false, String(folder));
  }
});

test('the desktop process allows exactly the same pages', () => {
  const main = readFileSync(new URL('../../electron-main.cjs', import.meta.url), 'utf8');
  const block = main.match(/const browserProfilePages = new Set\(\[([\s\S]*?)\]\);/);
  assert.ok(block, 'browserProfilePages list in electron-main.cjs');
  const listed = [...block[1].matchAll(/'([^']+)'/g)].map((match) => match[1]).sort();
  assert.deepEqual(listed, allBrowserProfileTargets().sort());
});
