import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { readActiveShift, readConfig, writeActiveShift, type StoredShift } from './localConfig';

test('settings and the running shift are read also when saved with a byte order mark', async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'zamuvault-config-'));
  try {
    const configFile = path.join(directory, 'config.json');
    // Notepad and Windows PowerShell 5 save UTF-8 with a byte order mark.
    await fs.writeFile(configFile, '﻿' + JSON.stringify({ browserAutoDetect: true, hideFromTaskbarOnMinimize: false }));
    const config = readConfig(configFile);
    assert.equal(config.browserAutoDetect, true);
    assert.equal('hideFromTaskbarOnMinimize' in config, false);

    const shiftFile = path.join(directory, 'active-shift.json');
    const shift: StoredShift = {
      version: 1, shiftId: 'shift-1', operatorLabel: 'Kituo 1', startedAt: new Date().toISOString(), lockCount: 2,
      files: [], apps: [], notifications: [], notifiedKeys: ['file:shift-1:a'], folderNotices: [],
      baselineAppKeys: ['registry:HKCU\\x'], baselineBrowserIds: null, baselineApps: null, baselineSettings: null, settingChanges: [], clearedBrowserSessionIds: [], openedBrowserSessionIds: [], lastAliveAt: null, closedPeriods: [],
    };
    await fs.writeFile(shiftFile, '﻿' + JSON.stringify(shift));
    assert.deepEqual(readActiveShift(shiftFile), shift);

    writeActiveShift(shiftFile, null);
    assert.equal(readActiveShift(shiftFile), null);
    await fs.writeFile(shiftFile, '{ not json');
    assert.equal(readActiveShift(shiftFile), null);
    await fs.writeFile(shiftFile, JSON.stringify({ ...shift, version: 2 }));
    assert.equal(readActiveShift(shiftFile), null);
  } finally {
    await fs.rm(directory, { recursive: true, force: true });
  }
});
