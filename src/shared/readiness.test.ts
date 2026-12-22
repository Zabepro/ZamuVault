import assert from 'node:assert/strict';
import test from 'node:test';
import { DICTIONARIES } from './i18n';
import { describeActivity, settingChange } from './activity';
import { handoverReadiness } from './readiness';
import { changeEffect } from './systemSettings';
import type { ShiftSessionState, SystemSetting } from './types';

const clean = {
  files: [], apps: [], settings: [],
  watchedFolders: [{ id: 'win-downloads', label: 'Downloads', path: 'C:\\d', enabled: true, exists: true, systemFolder: true }],
  browsers: { chrome: { running: false }, edge: { running: false }, sessions: [] },
} as unknown as ShiftSessionState;

const startup: SystemSetting = {
  id: 'startup', value: 'x', items: ['Steam', 'Spy'],
  change: { at: '2026-12-22T00:00:00Z', from: { value: 'y', items: ['Steam', 'Teams'] }, status: 'pending' },
};

test('a clean computer is ready, and every open check keeps it from being ready', () => {
  assert.deepEqual([handoverReadiness(clean).ready, handoverReadiness(clean).value], [true, 1]);
  const open = { ...clean.browsers, chrome: { running: true } } as ShiftSessionState['browsers'];
  const withBrowser = handoverReadiness({ ...clean, browsers: open });
  assert.equal(withBrowser.ready, false);
  assert.equal(withBrowser.waiting, 0);
  assert.equal(withBrowser.value, 0.8);
  const withSetting = handoverReadiness({ ...clean, settings: [startup] });
  assert.deepEqual([withSetting.ready, withSetting.waiting, withSetting.checks.settings], [false, 1, false]);
});

test('changes and events are described in both languages', () => {
  assert.equal(settingChange(startup, DICTIONARIES.en), 'Added: Spy · Removed: Teams');
  assert.equal(settingChange({ ...startup, change: undefined }, DICTIONARIES.en), null);
  const firewall = (from: string, to: string): SystemSetting => ({
    id: 'firewall', value: to, items: [], change: { at: '', from: { value: from, items: [] }, status: 'reviewed' },
  });
  assert.equal(settingChange(firewall('off', 'on'), DICTIONARIES.en), 'Changed: Off → On');
  assert.deepEqual([changeEffect(firewall('off', 'on')), changeEffect(firewall('on', 'off')), changeEffect(startup)], ['better', 'worse', 'neutral']);
  // The same program with another command: the count alone would say nothing.
  const sameNames = { ...startup, items: ['Steam'], change: { ...startup.change!, from: { value: 'y', items: ['Steam'] } } };
  assert.equal(settingChange(sameNames, DICTIONARIES.en), 'Its details changed');
  const entry = { at: '2026-12-22T00:00:00Z', kind: 'fileFound' as const, subject: 'a.pdf', count: 3 };
  assert.deepEqual(describeActivity(entry, DICTIONARIES.en), { title: 'New file', subject: 'a.pdf and 2 more', detail: '' });
  assert.equal(describeActivity({ at: '', kind: 'settingChanged', subject: 'firewall' }, DICTIONARIES.sw).subject, 'Firewall ya Windows');
});
