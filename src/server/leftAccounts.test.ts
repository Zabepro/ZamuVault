import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { startServer } from '../../server';
import { identityTag } from './privacyGuard';
import type { BrowserAccountSummary, ShiftSessionState } from '../shared/types';

const account = (folder: string, identity: string, name = 'Asha Juma'): BrowserAccountSummary => ({
  id: `chrome:${folder}:${identity}#${identityTag(name + identity)}`, browser: 'chrome', browserLabel: 'Google Chrome', profileFolder: folder, profileName: name,
  maskedIdentity: identity, syncActive: false, verificationSource: 'browser-preferences',
  detectedAt: new Date().toISOString(), status: 'detected', open: true,
});
const OWNER = account('Default', 'o***r@example.com', 'Owner');
const ASHA = account('Profile 1', 'a***a@example.com');
const ASHA_IN_OWNER_PROFILE = account('Default', 'a***a@example.com');

async function run(work: (app: Awaited<ReturnType<typeof launch>>, directory: string) => Promise<void>) {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'zamuvault-left-'));
  const app = await launch(directory);
  try {
    await work(app, directory);
  } finally {
    app.close();
    await fs.rm(directory, { recursive: true, force: true });
  }
}

async function launch(directory: string, first: BrowserAccountSummary[] = [OWNER]) {
  const token = 'left-test-token';
  const browser = { sessions: first, opened: [] as string[], read: ['chrome:Default', 'chrome:Profile 1'] };
  const local = await startServer({
    token, rendererDirectory: directory, configFile: path.join(directory, 'config.json'), launchedInTray: false,
    knownFolders: [], idleSeconds: () => 0, trashItem: async () => {}, openInstalledApps: async () => {}, applyStartup: () => {},
    startupEnabled: () => false, onWarning: () => {}, notify: () => {}, readSystemSettings: async () => null, readInstalledApps: async () => [],
    openBrowserProfile: async (_kind, folder, url) => { browser.opened.push(`${folder} ${url}`); return true; },
    readBrowserActivity: async enabled => ({
      autoDetectEnabled: enabled, lastCheckedAt: new Date().toISOString(),
      chrome: { installed: true, running: true, activeProfilesCount: 1, openProfiles: [{ folder: 'Profile 1', name: 'Asha Juma' }] },
      edge: { installed: true, running: false, activeProfilesCount: 0 },
      sessions: enabled ? browser.sessions : [], readProfiles: browser.read, privacyGuarantee: '',
    }),
  });
  const headers = { 'Content-Type': 'application/json', 'X-ZamuDesk-Access': token };
  const post = async (endpoint: string, body: object = {}) => {
    const response = await fetch(local.url + endpoint, { method: 'POST', headers, body: JSON.stringify(body) });
    return { status: response.status, body: await response.json() as ShiftSessionState & { code?: string } };
  };
  return { post, browser, close: () => local.close() };
}

test('a forgotten account stops the next shift, and says nothing about its person', () => run(async (app) => {
  await app.post('/api/browsers/toggle', { enabled: true });
  assert.equal((await app.post('/api/shift/start')).status, 200, 'the account of this computer never stops a shift');
  app.browser.sessions = [OWNER, ASHA];
  const during = (await app.post('/api/browsers/refresh')).body;
  assert.deepEqual(during.leftAccounts.map(item => item.identities), [['a***a@example.com']], 'the person who holds the shift sees the account');
  await app.post('/api/shift/end');

  const refused = await app.post('/api/shift/start', { operatorName: 'Juma' });
  assert.deepEqual([refused.status, refused.body.code], [409, 'accountsLeft']);
  const between = (await app.post('/api/browsers/refresh')).body;
  assert.equal(between.active, false);
  assert.deepEqual(between.leftAccounts.map(({ browser, count, identities, shared }) => ({ browser, count, identities, shared })),
    [{ browser: 'chrome', count: 1, identities: [], shared: false }]);
  assert.doesNotMatch(JSON.stringify(between), /a\*\*\*a@|Asha|Profile 1/, 'no name, address or profile between shifts');

  assert.equal((await app.post('/api/accounts/open', { key: between.leftAccounts[0].key, action: 'web' })).status, 200);
  assert.deepEqual(app.browser.opened, ['Profile 1 https://accounts.google.com/Logout'], 'only the profile of that account is opened');
  app.browser.sessions = [OWNER];
  const started = await app.post('/api/shift/start', { operatorName: 'Juma' });
  assert.deepEqual([started.status, started.body.active, started.body.leftAccounts.length], [200, true, 0]);
}));

test('an unknown key or action opens nothing', () => run(async (app) => {
  await app.post('/api/browsers/toggle', { enabled: true });
  app.browser.sessions = [OWNER, ASHA];
  const { leftAccounts } = (await app.post('/api/browsers/refresh')).body;
  assert.equal((await app.post('/api/accounts/open', { key: 'other', action: 'web' })).status, 400);
  assert.equal((await app.post('/api/accounts/open', { key: leftAccounts[0].key, action: 'https://example.com' })).status, 400);
  assert.deepEqual(app.browser.opened, []);
}));

test('only the owner PIN lets an account stay or switches the check off, and the choice is remembered', () => run(async (app, directory) => {
  await app.post('/api/browsers/toggle', { enabled: true });
  await app.post('/api/security/pin', { newPin: '2468' });
  app.browser.sessions = [OWNER, ASHA_IN_OWNER_PROFILE];
  const [left] = (await app.post('/api/browsers/refresh')).body.leftAccounts;
  assert.equal(left.shared, true, 'signing this one out on the web signs the owner out too');
  assert.equal((await app.post('/api/accounts/keep', { key: left.key })).body.code, 'pinRequired');
  assert.equal((await app.post('/api/accounts/keep', { key: left.key, pin: '1111' })).body.code, 'pinInvalid');
  assert.equal((await app.post('/api/browsers/toggle', { enabled: false })).body.code, 'pinRequired');
  assert.equal((await app.post('/api/shift/start')).status, 409);
  assert.deepEqual((await app.post('/api/accounts/keep', { key: left.key, pin: '2468' })).body.leftAccounts, []);
  app.close();

  const again = await launch(directory, [OWNER, ASHA_IN_OWNER_PROFILE]);
  try {
    assert.equal((await again.post('/api/shift/start')).status, 200);
    assert.equal((await again.post('/api/shift/end', { pin: '2468' })).status, 200);
    again.browser.sessions = [OWNER, ASHA];
    assert.equal((await again.post('/api/shift/start')).status, 409, 'the same address in another profile is another sign-in');
  } finally {
    again.close();
  }
}));

test('two accounts that look the same once masked are told apart', () => run(async (app) => {
  await app.post('/api/browsers/toggle', { enabled: true });
  app.browser.sessions = [OWNER, account('Default', OWNER.maskedIdentity, 'Somebody else')];
  assert.equal((await app.post('/api/shift/start')).status, 409);
}));

test('an account of this computer that signs out is no longer one, unless its profile could not be read', () => run(async (app) => {
  await app.post('/api/browsers/toggle', { enabled: true });
  app.browser.sessions = [];
  app.browser.read = [];
  await app.post('/api/browsers/refresh');
  app.browser.sessions = [OWNER];
  assert.deepEqual((await app.post('/api/browsers/refresh')).body.leftAccounts, [], 'a file that could not be read says nothing');
  app.browser.sessions = [];
  app.browser.read = ['chrome:Default'];
  await app.post('/api/browsers/refresh');
  app.browser.sessions = [OWNER];
  const { body } = await app.post('/api/browsers/refresh');
  assert.equal(body.leftAccounts.length, 1);
  assert.equal('readProfiles' in body.browsers, false);
}));

test('a shift that was running in an older version does not turn the accounts of this computer into forgotten ones', () => run(async (app, directory) => {
  await app.post('/api/browsers/toggle', { enabled: true });
  await app.post('/api/shift/start');
  await app.post('/api/browsers/refresh');
  app.close();
  const shiftFile = (await fs.readdir(directory)).find(name => /shift/.test(name)) ?? '';
  const strip = async (name: string, change: (value: Record<string, unknown>) => void) => {
    const value = JSON.parse(await fs.readFile(path.join(directory, name), 'utf8'));
    change(value);
    await fs.writeFile(path.join(directory, name), JSON.stringify(value));
  };
  await strip(shiftFile, value => { value.baselineBrowserIds = ['chrome:Default:o***r@example.com']; });
  await strip('config.json', value => { delete value.knownAccounts; });
  const again = await launch(directory);
  try {
    const { body } = await again.post('/api/browsers/refresh');
    assert.deepEqual([body.active, body.leftAccounts], [true, []]);
  } finally {
    again.close();
  }
}));

test('an account forgotten before ZamuVault restarted still stops the next shift', () => run(async (app, directory) => {
  await app.post('/api/browsers/toggle', { enabled: true });
  await app.post('/api/shift/start');
  app.browser.sessions = [OWNER, ASHA];
  await app.post('/api/browsers/refresh');
  await app.post('/api/shift/end');
  app.close();
  const again = await launch(directory, [OWNER, ASHA]);
  try {
    assert.equal((await again.post('/api/shift/start')).status, 409);
  } finally {
    again.close();
  }
}));

test('without the browser check nothing is known, so nothing stops a shift', () => run(async (app) => {
  app.browser.sessions = [OWNER, ASHA];
  const { status, body } = await app.post('/api/shift/start');
  assert.deepEqual([status, body.leftAccounts], [200, []]);
}));
