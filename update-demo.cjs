'use strict';
// Development only: a rehearsal of the in-app update without the Microsoft Store.
//
// Started with ZAMUVAULT_DEMO_UPDATE=1 on an unpackaged run (npm run demo:update). It stands in for
// the Store helper: the check finds "2.0.1", the install reports progress and completes, and the app
// then reopens as if updated, showing the What's new window. Nothing is downloaded or installed.
// This file is not part of the Store package (Build-StorePackage.ps1 copies only the app's own files).

const { EventEmitter } = require('node:events');
const { PassThrough } = require('node:stream');

const DEMO_FLAG = '--demo-after-update';

function createDemoSpawn({ afterUpdate, version = '2.0.1', installSeconds = 7 }) {
  return (_file, args) => {
    const child = new EventEmitter();
    child.stdout = new PassThrough();
    const write = message => child.stdout.write(JSON.stringify(message) + '\n');
    const finish = () => {
      child.stdout.end();
      setImmediate(() => child.emit('close', 0));
    };

    if (args[0] === 'check') {
      setTimeout(() => {
        write(afterUpdate
          ? { type: 'check', count: 0 }
          : { type: 'check', count: 1, version, mandatory: false });
        finish();
      }, 900);
    } else if (args[0] === 'install') {
      const steps = 20;
      let step = 0;
      const timer = setInterval(() => {
        step += 1;
        write({ type: 'progress', value: step / steps });
        if (step >= steps) {
          clearInterval(timer);
          write({ type: 'result', state: 'Completed' });
          finish();
        }
      }, (installSeconds * 1000) / steps);
    } else {
      write({ type: 'error', code: 'demo' });
      finish();
    }
    return child;
  };
}

module.exports = { DEMO_FLAG, createDemoSpawn };
