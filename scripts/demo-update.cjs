'use strict';
// Rehearses the in-app update on a development run (see update-demo.cjs): the update icon appears,
// the install shows its progress and the app reopens with the What's new window. It uses its own
// data folder (.demo-data), so the installed ZamuVault and its settings are not touched.
const { spawn } = require('node:child_process');
const path = require('node:path');
const electron = require('electron');

const root = path.join(__dirname, '..');
const child = spawn(electron, ['.'], {
  cwd: root,
  stdio: 'inherit',
  env: { ...process.env, ZAMUVAULT_DEMO_UPDATE: '1', ZAMUVAULT_DATA_DIR: path.join(root, '.demo-data') },
});
child.on('exit', code => process.exit(code ?? 0));
