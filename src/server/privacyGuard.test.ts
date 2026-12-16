import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {
  classifyInstallerExtension,
  isForbiddenSensitiveBrowserArtifact,
  isForbiddenSensitiveEdgeArtifact,
  isPathInsideRoots,
  maskIdentity,
  sanitizeBrowserPreferences,
  sanitizeEdgePreferences,
  validateTimeoutMinutes,
  validateWarningSeconds,
} from './privacyGuard';

test('isPathInsideRoots allows direct child files and blocks traversal outside root', () => {
  const root = path.resolve('/tmp/zamudesk-watch');
  const inside = path.join(root, 'invoice.pdf');
  const nested = path.join(root, 'sub', 'notes.txt');
  const escaped = path.resolve('/tmp/zamudesk-watch/../etc/passwd');
  const sibling = path.resolve('/tmp/zamudesk-watch-evil/payload.txt');

  assert.equal(isPathInsideRoots(inside, [root]), true);
  assert.equal(isPathInsideRoots(nested, [root]), true);
  assert.equal(isPathInsideRoots(root, [root]), false);
  assert.equal(isPathInsideRoots(escaped, [root]), false);
  assert.equal(isPathInsideRoots(sibling, [root]), false);
});

test('isForbiddenSensitiveBrowserArtifact blocks Chrome and Edge credential, cookie, and token files', () => {
  assert.equal(
    isForbiddenSensitiveEdgeArtifact('C:\\Users\\Asha\\AppData\\Local\\Microsoft\\Edge\\User Data\\Default\\Login Data'),
    true
  );
  assert.equal(
    isForbiddenSensitiveBrowserArtifact('C:\\Users\\Asha\\AppData\\Local\\Google\\Chrome\\User Data\\Default\\Login Data'),
    true
  );
  assert.equal(
    isForbiddenSensitiveBrowserArtifact('C:\\Users\\Asha\\AppData\\Local\\Google\\Chrome\\User Data\\Default\\Network\\Cookies'),
    true
  );
  assert.equal(
    isForbiddenSensitiveBrowserArtifact('/home/user/.config/google-chrome/Default/Local State'),
    true
  );
  assert.equal(
    isForbiddenSensitiveBrowserArtifact('/home/user/.config/google-chrome/Default/Preferences'),
    false
  );
});

test('maskIdentity hides personal email local-part while keeping domain recognizable', () => {
  assert.equal(maskIdentity('issamchowera02@gmail.com'), 'i***2@gmail.com');
  assert.equal(maskIdentity('ab@company.co.tz'), 'a***@company.co.tz');
  assert.equal(maskIdentity('Asha'), 'As***a');
});

test('sanitizeBrowserPreferences extracts only safe display metadata for Chrome and Edge', () => {
  const edgeResult = sanitizeEdgePreferences({
    profile: { name: 'Shared Desk Profile' },
    account_info: [
      {
        email: 'amina.hassan@example.org',
        full_name: 'Amina Hassan',
        refresh_token: 'SECRET_SHOULD_BE_IGNORED',
        cookie: 'SECRET_COOKIE',
      },
    ],
  });

  assert.equal(edgeResult.profileName, 'Shared Desk Profile');
  assert.equal(edgeResult.accounts.length, 1);
  assert.equal(edgeResult.accounts[0].maskedIdentity, 'a***n@example.org');
  assert.equal('refresh_token' in edgeResult.accounts[0], false);

  const chromeResult = sanitizeBrowserPreferences(
    {
      profile: { name: 'Work Chrome' },
      google: { services: { username: 'juma.ali@company.co.tz', account_id: '12345' } },
    },
    'chrome'
  );
  assert.equal(chromeResult.browser, 'chrome');
  assert.equal(chromeResult.syncActive, true);
  assert.equal(chromeResult.accounts[0].maskedIdentity, 'j***i@company.co.tz');
});

test('classifyInstallerExtension detects installer package types accurately', () => {
  assert.equal(classifyInstallerExtension('ZoomInstaller.msi'), 'MSI');
  assert.equal(classifyInstallerExtension('ZamuDesk.msix'), 'MSIX');
  assert.equal(classifyInstallerExtension('ChromeSetup.exe'), 'EXE');
  assert.equal(classifyInstallerExtension('Notes.pdf'), null);
});

test('timeout and warning validators clamp inputs safely', () => {
  assert.equal(validateTimeoutMinutes(0), 1);
  assert.equal(validateTimeoutMinutes(15), 15);
  assert.equal(validateTimeoutMinutes(999), 120);
  assert.equal(validateTimeoutMinutes('abc', 5), 5);

  assert.equal(validateWarningSeconds(2), 5);
  assert.equal(validateWarningSeconds(15), 15);
  assert.equal(validateWarningSeconds(120), 60);
});
