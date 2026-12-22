'use strict';
// In-app updates through the Microsoft Store.
//
// ZamuVault ships only through the Store. This module starts the packaged helper
// (resources\helper\ZamuVault.StoreUpdate.exe), which uses Windows.Services.Store inside the app's
// package identity: the Store downloads the Microsoft-signed package, Windows installs it and the
// Store keeps knowing the installed version. Nothing is downloaded from anywhere else.

const { spawn: nodeSpawn, spawnSync: nodeSpawnSync } = require('node:child_process');

// WinINet / WinHTTP codes that mean "no connection" (0x80072EE7, 0x80072EFD, 0x80072EE2, 0x80072F78,
// 0x800704CF) as signed 32-bit integers, the form the helper reports.
const OFFLINE_CODES = new Set([-2147012889, -2147012867, -2147012894, -2147012744, -2147023665]);
const FAILED_STATES = new Set(['ErrorLowBattery', 'ErrorWiFiRecommended', 'ErrorWiFiRequired', 'OtherError']);

function createStoreUpdater({ helperPath, currentVersion, supported, getWindowHandle, onChange, spawn = nodeSpawn }) {
  let snapshot = {
    phase: 'idle',
    currentVersion,
    latestVersion: null,
    mandatory: false,
    progress: 0,
    checkedAt: null,
    errorCode: supported ? null : 'notSupported',
  };
  let running = null;

  const set = patch => {
    snapshot = { ...snapshot, ...patch };
    try { onChange?.(snapshot); } catch (error) { console.error('Update listener failed:', error); }
    return snapshot;
  };

  // Runs the helper and calls onLine for every JSON line it prints. Resolves with the last line.
  const runHelper = (args, onLine) => new Promise(resolve => {
    let last = null;
    let buffer = '';
    let child;
    try {
      child = spawn(helperPath, args, { windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] });
    } catch (error) {
      resolve({ type: 'error', code: 'spawn', message: String(error?.message ?? error) });
      return;
    }
    const handle = text => {
      const line = text.trim();
      if (!line) return;
      try {
        const message = JSON.parse(line);
        last = message;
        onLine?.(message);
      } catch { /* not ours */ }
    };
    child.stdout?.setEncoding?.('utf8');
    child.stdout?.on('data', chunk => {
      buffer += chunk;
      let index;
      while ((index = buffer.indexOf('\n')) >= 0) {
        handle(buffer.slice(0, index));
        buffer = buffer.slice(index + 1);
      }
    });
    child.once('error', error => resolve({ type: 'error', code: 'spawn', message: String(error?.message ?? error) }));
    child.once('close', () => {
      handle(buffer);
      resolve(last ?? { type: 'error', code: 'noOutput' });
    });
  });

  const errorCodeFor = message => (OFFLINE_CODES.has(message?.hresult) ? 'offline' : 'store');

  async function check() {
    if (!supported) return snapshot;
    if (running) return running;
    // An update that is already offered stays on screen; asking again would make its button blink.
    if (['available', 'downloading', 'installing', 'restarting'].includes(snapshot.phase)) return snapshot;
    set({ phase: 'checking', errorCode: null });
    running = runHelper(['check']).then(message => {
      const checkedAt = new Date().toISOString();
      if (message.type !== 'check') return set({ phase: 'error', errorCode: errorCodeFor(message), checkedAt });
      if (message.count > 0) {
        return set({
          phase: 'available',
          latestVersion: typeof message.version === 'string' && message.version ? message.version : null,
          mandatory: message.mandatory === true,
          progress: 0,
          checkedAt,
        });
      }
      return set({ phase: 'upToDate', latestVersion: null, mandatory: false, checkedAt });
    }).finally(() => { running = null; });
    return running;
  }

  // A quiet check when the last one is older than maxAgeMs: used when the window opens or gets
  // focus, after sleep and on a timer, so a new Store version shows up soon without opening Settings.
  // It does nothing while an update is already offered or running, or while a check is under way.
  async function checkIfStale(maxAgeMs, now = Date.now()) {
    if (!supported || running) return snapshot;
    if (!['idle', 'upToDate', 'error'].includes(snapshot.phase)) return snapshot;
    if (snapshot.phase === 'error' && snapshot.latestVersion) return snapshot;
    const last = snapshot.checkedAt ? Date.parse(snapshot.checkedAt) : NaN;
    if (Number.isFinite(last) && now - last < maxAgeMs) return snapshot;
    return check();
  }

  async function install() {
    if (!supported || running) return snapshot;
    if (!['available', 'error'].includes(snapshot.phase)) return snapshot;
    set({ phase: 'downloading', progress: 0, errorCode: null });
    const hwnd = String(getWindowHandle?.() ?? '0');
    running = runHelper(['install', hwnd], message => {
      if (message.type !== 'progress' || typeof message.value !== 'number') return;
      const progress = Math.min(1, Math.max(snapshot.progress, message.value));
      set({ phase: progress >= 0.8 ? 'installing' : 'downloading', progress });
    }).then(message => {
      if (message.type === 'result') {
        if (message.state === 'Completed') return set({ phase: 'restarting', progress: 1 });
        if (message.state === 'NoUpdates') return set({ phase: 'upToDate', latestVersion: null, progress: 0 });
        if (message.state === 'Canceled') return set({ phase: 'available', progress: 0, errorCode: 'canceled' });
        if (FAILED_STATES.has(message.state)) return set({ phase: 'error', progress: 0, errorCode: 'installFailed' });
      }
      // Windows closes the app while it installs: the helper may end without a result then.
      if (snapshot.phase === 'installing') return set({ phase: 'restarting', progress: 1 });
      return set({ phase: 'error', progress: 0, errorCode: message.type === 'error' ? errorCodeFor(message) : 'installFailed' });
    }).finally(() => { running = null; });
    return running;
  }

  return {
    getSnapshot: () => snapshot,
    check,
    checkIfStale,
    install,
  };
}

/**
 * "Open ZamuVault when Windows starts" for the Store package.
 *
 * A packaged app cannot use the Run key (Windows keeps its registry writes inside the package), so
 * the package declares a windows.startupTask and the helper switches it on or off. The calls are
 * short and synchronous because the local service reads the setting synchronously.
 * Enabled / EnabledByPolicy count as on; DisabledByUser means the user turned it off in Windows,
 * which only the user can undo (Task Manager or Settings > Apps > Startup).
 */
function createStoreStartup({ helperPath, spawnSync = nodeSpawnSync, timeoutMs = 8000 }) {
  let state = null;
  const run = args => {
    const result = spawnSync(helperPath, args, { windowsHide: true, encoding: 'utf8', timeout: timeoutMs });
    const lines = String(result?.stdout ?? '').split(/\r?\n/).filter(Boolean);
    for (let index = lines.length - 1; index >= 0; index -= 1) {
      try {
        const message = JSON.parse(lines[index]);
        if (message.type === 'startup' && typeof message.state === 'string') return message.state;
      } catch {
        // not JSON: ignore the line
      }
    }
    return null;
  };
  const isOn = value => value === 'Enabled' || value === 'EnabledByPolicy';
  return {
    /** The last known Windows state, read once from Windows when first needed. */
    state() {
      if (state === null) state = run(['startup-get']);
      return state;
    },
    isEnabled() {
      return isOn(this.state());
    },
    /** Returns whether the startup task is on afterwards. */
    setEnabled(enabled) {
      const next = run(['startup-set', enabled ? 'on' : 'off']);
      if (next !== null) state = next;
      return isOn(state);
    },
  };
}

/**
 * The Desktop shortcut of a Store install. A Store app gets a Start menu entry only, so the helper
 * places (or removes) a shortcut to the installed app on the owner's Desktop when asked. The
 * shortcut points at the package, not a folder, so it keeps working after every update.
 */
function createStoreShortcut({ helperPath, spawnSync = nodeSpawnSync, timeoutMs = 8000 }) {
  const run = action => {
    const result = spawnSync(helperPath, ['shortcut', action], { windowsHide: true, encoding: 'utf8', timeout: timeoutMs });
    const lines = String(result?.stdout ?? '').split(/\r?\n/).filter(Boolean);
    for (let index = lines.length - 1; index >= 0; index -= 1) {
      try {
        const message = JSON.parse(lines[index]);
        if (message.type === 'shortcut' && typeof message.exists === 'boolean') return message.exists;
      } catch {
        // not JSON: ignore the line
      }
    }
    return null;
  };
  return {
    /** Whether the shortcut is on the Desktop; null when Windows could not be asked. */
    exists: () => run('get'),
    /** Returns whether the shortcut is on the Desktop afterwards; null on failure. */
    setPresent: present => run(present ? 'create' : 'remove'),
  };
}

module.exports = { createStoreUpdater, createStoreStartup, createStoreShortcut };
