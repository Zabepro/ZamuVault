const { app, BrowserWindow, ipcMain, shell, powerMonitor, session, nativeImage, nativeTheme, Menu, Tray, Notification, dialog } = require('electron');
const { randomBytes } = require('node:crypto');
const { spawn } = require('node:child_process');
const { constants, copyFileSync, existsSync, readFileSync, mkdirSync, statSync, writeFileSync, renameSync } = require('node:fs');
const path = require('node:path');
const { createStoreShortcut, createStoreStartup, createStoreUpdater } = require('./store-updates.cjs');

const displayName = 'ZamuVault';
app.setName(displayName);
function isHolidaySeason(date = new Date()) {
  return date.getMonth() === 11 || (date.getMonth() === 0 && date.getDate() <= 6);
}
const appData = app.getPath('appData');
// Development only (never in the installed app): a separate data folder, so a test run does not
// touch the settings, history or running shift of the installed ZamuVault.
const dataOverride = !app.isPackaged && process.env.ZAMUVAULT_DATA_DIR ? path.resolve(process.env.ZAMUVAULT_DATA_DIR) : null;
const userData = dataOverride ?? path.join(appData, displayName);
// Taskbar grouping and notification identity. Kept unchanged since the first release, so pinned
// icons and notification settings that users already have keep working.
app.setAppUserModelId('com.zamuvault.desktop');
let window;
let tray;
let service;
let quitting = false;
let appearance = { lang: 'sw', theme: 'system', onboardingDone: false, lockSound: true };
const token = randomBytes(32).toString('hex');
const startup = ['--tray'];
const desktopActions = new Set(['start-shift', 'open-review', 'open-reports', 'lock', 'open-updates']);
// Actions from the tray, the Windows Jump List or launch arguments wait here until the window's
// interface has registered its listener (and until the window is shown again).
let rendererReady = false;
let pendingActions = [];
let appContentReady = false;
let windowReadyToShow = false;
let windowShowPending = false;
// ZamuVault ships through the Microsoft Store only. Updates are started inside the app and carried
// out by the Store (see store-updates.cjs); outside a Store install only the version is shown.
const storeManaged = process.windowsStore === true;
const storeHelper = path.join(process.resourcesPath, 'helper', 'ZamuVault.StoreUpdate.exe');
let updates;
let updateTimer;
let updateNotified = null;
// Version that ran before this launch, when it differs: the interface shows what is new once.
let updatedFrom = null;

function compareVersions(a, b) {
  const left = String(a).split('.').map(Number);
  const right = String(b).split('.').map(Number);
  for (let index = 0; index < 3; index += 1) {
    const difference = (left[index] || 0) - (right[index] || 0);
    if (difference !== 0) return Math.sign(difference);
  }
  return 0;
}

// Remembers the installed version between launches. Installs from before 2.0.0 did not write this
// file; an existing setup (welcome screen already seen) is then treated as an update.
function trackVersion(file, onboardingDone) {
  const current = app.getVersion();
  let previous = null;
  try {
    previous = JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, '')).lastVersion ?? null;
  } catch { previous = onboardingDone ? 'earlier' : null; }
  if (previous && previous !== current && (previous === 'earlier' || compareVersions(current, previous) > 0)) {
    updatedFrom = previous;
  }
  if (previous !== current) {
    try {
      writeFileSync(file + '.tmp', JSON.stringify({ lastVersion: current }), 'utf8');
      renameSync(file + '.tmp', file);
    } catch (error) { console.error('Could not save the version:', error); }
  }
}

function showWindow() {
  if (!window || window.isDestroyed()) return;
  if (!appContentReady || !windowReadyToShow) {
    windowShowPending = true;
    return;
  }
  windowShowPending = false;
  window.setSkipTaskbar(false);
  if (window.isMinimized()) window.restore();
  window.show();
  window.focus();
}

function dispatchAction(action) {
  if (!desktopActions.has(action)) return;
  if (!window || window.isDestroyed() || !rendererReady) {
    pendingActions.push(action);
    showWindow();
    return;
  }
  showWindow();
  window.webContents.send('zamudesk:action', action);
}

function flushPendingActions() {
  if (!rendererReady || !window || window.isDestroyed() || pendingActions.length === 0) return;
  const actions = pendingActions;
  pendingActions = [];
  for (const action of actions) window.webContents.send('zamudesk:action', action);
}

function parseAction(commandLine) {
  for (const arg of commandLine) {
    if (typeof arg === 'string' && arg.startsWith('--action=')) {
      const action = arg.slice('--action='.length);
      if (desktopActions.has(action)) return action;
    }
  }
  return null;
}

function isLocalSender(event) {
  return window && !window.isDestroyed() && event.sender === window.webContents &&
    event.senderFrame?.url?.startsWith(service.url + '/');
}

function readAppearance(file) {
  try {
    const stored = JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
    return {
      lang: stored.lang === 'en' ? 'en' : 'sw',
      theme: ['light', 'dark'].includes(stored.theme) ? stored.theme : 'system',
      onboardingDone: stored.onboardingDone === true,
      lockSound: stored.lockSound !== false,
    };
  } catch { return { lang: 'sw', theme: 'system', onboardingDone: false, lockSound: true }; }
}

// Real Windows shell icons for detected files and for the installed browsers.
const browserExecutables = {
  chrome: ['LOCALAPPDATA', 'PROGRAMFILES', 'PROGRAMFILES(X86)']
    .map(name => process.env[name] && path.join(process.env[name], 'Google', 'Chrome', 'Application', 'chrome.exe')),
  edge: ['PROGRAMFILES(X86)', 'PROGRAMFILES', 'LOCALAPPDATA']
    .map(name => process.env[name] && path.join(process.env[name], 'Microsoft', 'Edge', 'Application', 'msedge.exe')),
};

// The only pages ZamuVault opens in a browser profile (src/shared/browserSignOut.ts has the same list):
// the providers' official sign-out pages. Null opens a window of the profile.
const browserProfilePages = new Set([
  'https://accounts.google.com/Logout', 'https://login.microsoftonline.com/common/oauth2/v2.0/logout',
]);

/** The folders people save to most. All of them are watched from the start; the owner can switch any off. */
function standardFolders(downloads) {
  const folders = [{ id: 'win-downloads', label: 'Downloads', path: downloads, enabled: true, systemFolder: true }];
  for (const [name, label] of [['desktop', 'Desktop'], ['documents', 'Documents'], ['pictures', 'Pictures'], ['videos', 'Videos'], ['music', 'Music']]) {
    try {
      folders.push({ id: `win-${name}`, label, path: app.getPath(name), enabled: true, systemFolder: true });
    } catch { /* this Windows account has no such folder */ }
  }
  return folders;
}

/** Opens the Windows page of one safety setting; the person changes it there. */
async function openWindowsSetting(id) {
  const system = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32');
  const pages = {
    firewall: 'windowsdefender://network',
    antivirus: 'windowsdefender://threat',
    tamper: 'windowsdefender://threatsettings',
    remoteDesktop: 'ms-settings:remotedesktop',
    startup: 'ms-settings:startupapps',
    proxy: 'ms-settings:network-proxy',
    dns: 'ms-settings:network',
    defaultBrowser: 'ms-settings:defaultapps',
  };
  if (id === 'uac') await shell.openPath(path.join(system, 'UserAccountControlSettings.exe'));
  else if (id === 'hosts') shell.showItemInFolder(path.join(system, 'drivers', 'etc', 'hosts'));
  else if (Object.hasOwn(pages, id)) await shell.openExternal(pages[id]);
}

function openBrowserProfile(kind, profileFolder, url) {
  if (!Object.hasOwn(browserExecutables, kind) || typeof profileFolder !== 'string' ||
      !/^(Default|Profile [1-9]\d{0,2})$/.test(profileFolder) || (url !== null && !browserProfilePages.has(url))) {
    return Promise.resolve(false);
  }
  const executable = browserExecutables[kind].find(candidate => candidate && existsSync(candidate));
  if (!executable) return Promise.resolve(false);
  const args = ['--profile-directory=' + profileFolder, ...(url ? [url] : [])];
  return new Promise(resolve => {
    try {
      const child = spawn(executable, args, { detached: true, stdio: 'ignore' });
      child.once('error', () => resolve(false));
      child.once('spawn', () => { child.unref(); resolve(true); });
    } catch {
      resolve(false);
    }
  });
}

async function iconDataUrl(target) {
  try {
    const image = await app.getFileIcon(target, { size: 'normal' });
    return image.isEmpty() ? null : image.toDataURL();
  } catch {
    return null;
  }
}

function windowBackground() {
  const dark = appearance.theme === 'dark' || (appearance.theme === 'system' && nativeTheme.shouldUseDarkColors);
  return dark ? '#0c111d' : '#f3f5f9';
}

function refreshJumpList() {
  try {
    const sw = appearance.lang === 'sw';
    const quote = value => (/[\s"]/.test(value) ? '"' + value.replace(/"/g, '\\"') + '"' : value);
    const prefix = app.isPackaged ? '' : quote(app.getAppPath()) + ' ';
    const task = (title, description, action) => ({
      type: 'task',
      title,
      description,
      program: process.execPath,
      args: prefix + '--action=' + action,
    });
    app.setJumpList([{
      type: 'tasks',
      items: [
        task(sw ? 'Anza zamu' : 'Start shift', sw ? 'Anza zamu mpya kwenye kompyuta hii' : 'Start a new shift on this PC', 'start-shift'),
        task(sw ? 'Kagua faili' : 'Review files', sw ? 'Fungua orodha ya faili za zamu' : 'Open the files waiting for review', 'open-review'),
        task(sw ? 'Ripoti' : 'Reports', sw ? 'Fungua ripoti za zamu' : 'Open shift reports', 'open-reports'),
        task(sw ? 'Funga kompyuta' : 'Lock computer', sw ? 'Funga skrini ya Windows sasa' : 'Lock the Windows screen now', 'lock'),
      ],
    }]);
  } catch (error) {
    console.error('Could not update the Windows Jump List:', error);
  }
}

function refreshTray() {
  refreshJumpList();
  if (!tray) return;
  const sw = appearance.lang === 'sw';
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: (sw ? 'Fungua ' : 'Open ') + displayName, click: showWindow },
    { type: 'separator' },
    { label: sw ? 'Anza zamu' : 'Start shift', click: () => dispatchAction('start-shift') },
    { label: sw ? 'Kagua faili' : 'Review files', click: () => dispatchAction('open-review') },
    { label: sw ? 'Ripoti' : 'Reports', click: () => dispatchAction('open-reports') },
    { label: sw ? 'Sasisho' : 'Updates', click: () => dispatchAction('open-updates') },
    { type: 'separator' },
    { label: sw ? 'Funga kompyuta' : 'Lock computer', click: () => dispatchAction('lock') },
    { type: 'separator' },
    { label: sw ? 'Toka' : 'Quit', click: () => app.quit() },
  ]));
}

let toasts = { add() {}, dispose() {} };

async function start() {
  if (process.platform !== 'win32') {
    throw new Error(displayName + ' requires Windows 10 or Windows 11.');
  }
  const { createToastQueue, resolveWindowsDownloads, startServer, toastActions, toastFor } = require('./dist/server.cjs');
  const downloads = await resolveWindowsDownloads(app.getPath('downloads'));
  // Import old preferences once without overwriting settings written by ZamuVault.
  const legacyData = path.join(appData, 'ZamuDesk');
  for (const file of dataOverride ? [] : ['config.json', 'appearance.json']) {
    try {
      copyFileSync(path.join(legacyData, file), path.join(userData, file), constants.COPYFILE_EXCL);
    } catch (error) {
      if (error.code !== 'ENOENT' && error.code !== 'EEXIST') throw error;
    }
  }

  const appearanceFile = path.join(userData, 'appearance.json');
  // Large picture for notifications; the .ico holds frames drawn for 16-48 px (title bar, Alt+Tab, tray).
  const iconName = isHolidaySeason() ? 'ZamuVault-Holiday.png' : 'ZamuVault.png';
  const windowIconName = isHolidaySeason() ? 'ZamuVault-Holiday.ico' : 'ZamuVault.ico';
  const icon = nativeImage.createFromPath(path.join(__dirname, 'packaging', 'Assets', iconName));
  const windowIcon = nativeImage.createFromPath(path.join(__dirname, 'packaging', 'Assets', windowIconName));
  appearance = readAppearance(appearanceFile);
  trackVersion(path.join(userData, 'version.json'), appearance.onboardingDone);
  // Windows notifications: events seconds apart become one toast (see src/server/toasts.ts).
  toasts = createToastQueue(items => {
    if (!Notification.isSupported()) return;
    const toast = toastFor(items, appearance.lang);
    if (!toast) return;
    const labels = toastActions(appearance.lang);
    const message = new Notification({
      title: toast.title, body: toast.body, icon, silent: true,
      // Windows shows these as buttons on the toast: "Open review" and "Lock".
      actions: [
        { type: 'button', text: labels.openReview },
        { type: 'button', text: labels.lock },
      ],
    });
    const openTarget = () => {
      showWindow();
      if (window && !window.isDestroyed()) {
        window.webContents.send('zamudesk:notification:open', toast.target);
      }
    };
    message.on('click', openTarget);
    message.on('action', (details, actionIndex) => {
      const index = typeof details?.actionIndex === 'number' ? details.actionIndex : actionIndex;
      if (index === 1) dispatchAction('lock');
      else openTarget();
    });
    message.show();
  });

  // Store package: "open at sign-in" is the package's startup task (see store-updates.cjs).
  const storeStartup = storeManaged && existsSync(storeHelper) ? createStoreStartup({ helperPath: storeHelper }) : null;
  if (storeStartup) {
    // Up to 1.6.2 the setting was a Run entry, which Windows keeps inside the package and never runs.
    // Carry the owner's choice over to the startup task once, then remove the old entry.
    try {
      if (app.getLoginItemSettings({ args: startup }).openAtLogin) {
        if (storeStartup.state() === 'Disabled') storeStartup.setEnabled(true);
        app.setLoginItemSettings({ openAtLogin: false, args: startup });
      }
    } catch (error) {
      console.error('Could not move the sign-in setting to the startup task:', error);
    }
  }
  // A test copy (its own data folder) only pretends to open with Windows.
  let testStartup = false;
  service = await startServer({
    configFile: path.join(userData, 'config.json'),
    rendererDirectory: path.join(__dirname, 'dist', 'renderer'),
    token,
    launchedInTray: process.argv.includes('--tray'),
    knownFolders: standardFolders(downloads),
    idleSeconds: () => powerMonitor.getSystemIdleTime(),
    trashItem: file => shell.trashItem(file),
    openInstalledApps: () => shell.openExternal('ms-settings:appsfeatures'),
    openWindowsSetting,
    openBrowserProfile,
    applyStartup: enabled => {
      if (dataOverride) { testStartup = enabled; return; }
      if (storeStartup) storeStartup.setEnabled(enabled);
      else app.setLoginItemSettings({ openAtLogin: enabled, args: startup });
    },
    startupEnabled: () => dataOverride ? testStartup : (storeStartup ? storeStartup.isEnabled() : app.getLoginItemSettings({ args: startup }).openAtLogin),
    onWarning: visible => {
      if (!window || window.isDestroyed()) return;
      window.setAlwaysOnTop(visible);
      if (visible) showWindow();
    },
    notify: item => toasts.add(item),
  });

  if (process.argv.includes('--resume-downloads')) service.resumeDownloads();

  // In-app updates through the Microsoft Store (store-updates.cjs).
  // Development only: ZAMUVAULT_DEMO_UPDATE=1 rehearses the whole update without the Store
  // (update-demo.cjs, which the Store package does not contain).
  const demoUpdate = !app.isPackaged && process.env.ZAMUVAULT_DEMO_UPDATE === '1';
  const demo = demoUpdate ? require('./update-demo.cjs') : null;
  const demoAfterUpdate = demoUpdate && process.argv.includes(demo.DEMO_FLAG);
  if (demoAfterUpdate) updatedFrom = '1.6.2';
  const helperInstalled = storeManaged && existsSync(storeHelper);
  const updateSupported = demoUpdate || helperInstalled;
  const currentUpdate = () => ({ ...updates.getSnapshot(), supported: updateSupported, updatedFrom });
  const notifyUpdateAvailable = snapshot => {
    const key = snapshot.latestVersion || 'update';
    if (updateNotified === key || !Notification.isSupported()) return;
    // The window already shows the update icon; the notification is for a hidden or tray window.
    if (window && !window.isDestroyed() && window.isVisible() && window.isFocused()) return;
    updateNotified = key;
    const sw = appearance.lang === 'sw';
    const message = new Notification({
      title: sw ? 'Sasisho jipya la ZamuVault liko tayari' : 'A new ZamuVault update is ready',
      body: sw
        ? 'Bonyeza kusasisha. Zamu inayoendelea itaendelea baada ya sasisho.'
        : 'Click to update. A running shift continues after the update.',
      icon,
      silent: true,
    });
    message.on('click', () => dispatchAction('open-updates'));
    message.show();
  };
  updates = createStoreUpdater({
    helperPath: storeHelper,
    currentVersion: app.getVersion(),
    supported: updateSupported,
    ...(demoUpdate ? { spawn: demo.createDemoSpawn({ afterUpdate: demoAfterUpdate }) } : {}),
    // The Store's consent dialog needs the app window as its parent.
    getWindowHandle: () => {
      if (!window || window.isDestroyed()) return '0';
      const handle = window.getNativeWindowHandle();
      return handle.length >= 8 ? handle.readBigUInt64LE(0).toString() : String(handle.readUInt32LE(0));
    },
    onChange: snapshot => {
      if (window && !window.isDestroyed()) {
        window.webContents.send('zamudesk:update:status', { ...snapshot, supported: updateSupported, updatedFrom });
      }
      if (snapshot.phase === 'available') notifyUpdateAvailable(snapshot);
      if (snapshot.phase === 'restarting') {
        quitting = true;
        // The rehearsal reopens the app itself; in the Store package Windows does it.
        if (demoUpdate) {
          setTimeout(() => {
            const args = process.argv.slice(1).filter(arg => arg !== demo.DEMO_FLAG);
            app.relaunch({ args: [...args, demo.DEMO_FLAG] });
            app.exit(0);
          }, 1800);
        }
      }
    },
  });

  const profile = session.fromPartition('zamudesk-desktop');
  profile.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
  profile.setPermissionCheckHandler(() => false);
  profile.webRequest.onBeforeRequest((details, callback) => {
    callback({ cancel: !details.url.startsWith(service.url + '/') && !details.url.startsWith('data:') });
  });
  profile.webRequest.onBeforeSendHeaders((details, callback) => {
    const headers = details.url.startsWith(service.url + '/api/')
      ? { ...details.requestHeaders, 'X-ZamuDesk-Access': token } : details.requestHeaders;
    callback({ requestHeaders: headers });
  });

  ipcMain.handle('zamudesk:folders:choose', async event => {
    if (!isLocalSender(event)) return null;
    const result = await dialog.showOpenDialog(window, { properties: ['openDirectory'] });
    return result.canceled ? null : result.filePaths[0] ?? null;
  });

  ipcMain.handle('zamudesk:icon:file', async (event, target) => {
    if (!isLocalSender(event) || typeof target !== 'string' || target.length > 1024 || !path.win32.isAbsolute(target)) {
      return null;
    }
    return iconDataUrl(target);
  });

  ipcMain.handle('zamudesk:icon:browser', async (event, kind) => {
    if (!isLocalSender(event) || !Object.hasOwn(browserExecutables, kind)) return null;
    const executable = browserExecutables[kind].find(candidate => candidate && existsSync(candidate));
    return executable ? iconDataUrl(executable) : null;
  });

  // Saving a report (CSV) or a settings backup (JSON) through the native Windows save dialog.
  ipcMain.handle('zamudesk:file:save-text', async (event, defaultName, content, kind) => {
    if (!isLocalSender(event) || typeof defaultName !== 'string' || typeof content !== 'string' ||
        content.length > 20_000_000 || (kind !== 'csv' && kind !== 'json')) {
      return { ok: false, canceled: false };
    }
    try {
      const safeName = path.basename(defaultName).replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_').slice(0, 120) || 'ZamuVault';
      const filters = kind === 'csv'
        ? [{ name: 'CSV', extensions: ['csv'] }]
        : [{ name: 'JSON', extensions: ['json'] }];
      const result = await dialog.showSaveDialog(window, {
        defaultPath: path.join(app.getPath('documents'), safeName),
        filters,
      });
      if (result.canceled || !result.filePath) return { ok: true, canceled: true };
      const target = path.extname(result.filePath) ? result.filePath : result.filePath + '.' + kind;
      writeFileSync(target, content, 'utf8');
      return { ok: true, canceled: false, path: target };
    } catch (error) {
      console.error('Could not save the file:', error);
      return { ok: false, canceled: false };
    }
  });

  // Saving the printable report as a PDF. The page's print styles show only the report.
  ipcMain.handle('zamudesk:report:save-pdf', async (event, defaultName) => {
    if (!isLocalSender(event) || typeof defaultName !== 'string') return { ok: false, canceled: false };
    try {
      const safeName = path.basename(defaultName).replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_').slice(0, 120) || 'ZamuVault.pdf';
      const result = await dialog.showSaveDialog(window, {
        defaultPath: path.join(app.getPath('documents'), safeName),
        filters: [{ name: 'PDF', extensions: ['pdf'] }],
      });
      if (result.canceled || !result.filePath) return { ok: true, canceled: true };
      const target = path.extname(result.filePath) ? result.filePath : result.filePath + '.pdf';
      const pdf = await window.webContents.printToPDF({ pageSize: 'A4', printBackground: true, preferCSSPageSize: true });
      writeFileSync(target, pdf);
      return { ok: true, canceled: false, path: target };
    } catch (error) {
      console.error('Could not save the report as a PDF:', error);
      return { ok: false, canceled: false };
    }
  });

  // Reading a settings backup chosen by the owner through the native Windows open dialog.
  ipcMain.handle('zamudesk:file:open-text', async (event, kind) => {
    if (!isLocalSender(event) || kind !== 'json') return { ok: false, canceled: false };
    try {
      const result = await dialog.showOpenDialog(window, {
        properties: ['openFile'],
        filters: [{ name: 'JSON', extensions: ['json'] }],
      });
      if (result.canceled || !result.filePaths[0]) return { ok: true, canceled: true };
      const file = result.filePaths[0];
      if (statSync(file).size > 5_000_000) return { ok: false, canceled: false };
      return { ok: true, canceled: false, path: file, content: readFileSync(file, 'utf8').replace(/^\uFEFF/, '') };
    } catch (error) {
      console.error('Could not read the file:', error);
      return { ok: false, canceled: false };
    }
  });

  // Updates: status, a manual check, and the install (progress arrives through update:status).
  ipcMain.handle('zamudesk:update:status', event => (isLocalSender(event) ? currentUpdate() : null));

  ipcMain.handle('zamudesk:update:check', async event => {
    if (!isLocalSender(event)) return null;
    await updates.check();
    return currentUpdate();
  });

  ipcMain.handle('zamudesk:update:install', event => {
    if (!isLocalSender(event)) return null;
    void updates.install();
    return currentUpdate();
  });

  // Desktop shortcut (Store install only): null means the option is not offered.
  const storeShortcut = helperInstalled ? createStoreShortcut({ helperPath: storeHelper }) : null;
  ipcMain.handle('zamudesk:shortcut:get', event => {
    if (!isLocalSender(event) || !storeShortcut) return null;
    return storeShortcut.exists();
  });
  ipcMain.handle('zamudesk:shortcut:set', (event, present) => {
    if (!isLocalSender(event) || !storeShortcut || typeof present !== 'boolean') return null;
    return storeShortcut.setPresent(present);
  });

  // The "what's new" screen was seen: it is not shown again for this version.
  ipcMain.handle('zamudesk:update:seen', event => {
    if (!isLocalSender(event)) return null;
    updatedFrom = null;
    return currentUpdate();
  });

  ipcMain.on('zamudesk:appearance:get', event => {
    event.returnValue = isLocalSender(event) ? appearance : null;
  });
  ipcMain.on('zamudesk:appearance:set', (event, value) => {
    if (!isLocalSender(event) || !value || !['sw','en'].includes(value.lang) ||
        !['system','light','dark'].includes(value.theme)) return;
    const next = { lang: value.lang, theme: value.theme, onboardingDone: value.onboardingDone === true, lockSound: value.lockSound !== false };
    if (next.lang === appearance.lang && next.theme === appearance.theme &&
        next.onboardingDone === appearance.onboardingDone && next.lockSound === appearance.lockSound) return;
    try {
      mkdirSync(userData, { recursive: true });
      writeFileSync(appearanceFile + '.tmp', JSON.stringify(next), 'utf8');
      renameSync(appearanceFile + '.tmp', appearanceFile);
      appearance = next;
      refreshTray();
      window.setBackgroundColor(windowBackground());
      window.webContents.send('zamudesk:appearance:saved', true);
    } catch (error) {
      console.error('Could not save appearance:', error);
      window.webContents.send('zamudesk:appearance:saved', false);
    }
  });
  // The interface is listening for quick actions now: deliver those chosen before it was ready.
  ipcMain.on('zamudesk:action:listen', event => {
    if (!isLocalSender(event)) return;
    rendererReady = true;
    flushPendingActions();
  });
  ipcMain.on('zamudesk:window:ready', event => {
    if (!isLocalSender(event)) return;
    appContentReady = true;
    if (!process.argv.includes('--tray') || windowShowPending) showWindow();
  });

  window = new BrowserWindow({
    width: 1280, height: 850, minWidth: 720, minHeight: 540, show: false, icon: windowIcon,
    title: `${displayName} ${app.getVersion()}`,
    backgroundColor: windowBackground(), autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'), session: profile,
      sandbox: true, contextIsolation: true, nodeIntegration: false,
      autoplayPolicy: 'no-user-gesture-required',
    },
  });
  window.on('page-title-updated', event => event.preventDefault());
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith(service.url + '/')) event.preventDefault();
  });
  window.webContents.on('did-start-loading', () => { rendererReady = false; });
  window.once('ready-to-show', () => {
    windowReadyToShow = true;
    if (!process.argv.includes('--tray') || windowShowPending) showWindow();
  });
  tray = new Tray(windowIcon);
  tray.setToolTip(displayName);
  tray.on('click', showWindow);
  refreshTray();
  powerMonitor.on('lock-screen', () => service.setWindowsLocked(true));
  powerMonitor.on('unlock-screen', () => service.setWindowsLocked(false));
  powerMonitor.on('suspend', () => service.recordPower('computerSlept'));
  powerMonitor.on('resume', () => service.recordPower('computerWoke'));
  await window.loadURL(service.url);
  if (updateSupported) {
    // A quiet Store check a few seconds after launch, then again whenever the window is opened or
    // focused, after sleep or unlock (at most every 20 minutes) and at least once an hour. A newer
    // version shows the update button by itself (and a notification when the window is hidden);
    // nothing installs until asked.
    const quietCheck = maxAgeMs => void updates.checkIfStale(maxAgeMs).catch(() => {});
    setTimeout(() => void updates.check().catch(() => {}), demoUpdate ? 2500 : 8000);
    updateTimer = setInterval(() => quietCheck(55 * 60 * 1000), 60 * 60 * 1000);
    window.on('focus', () => quietCheck(20 * 60 * 1000));
    powerMonitor.on('resume', () => quietCheck(20 * 60 * 1000));
    powerMonitor.on('unlock-screen', () => quietCheck(20 * 60 * 1000));
  }
  const initialAction = parseAction(process.argv);
  if (initialAction) dispatchAction(initialAction);
}

// Electron uses the user-data directory to identify the running app instance.
mkdirSync(userData, { recursive: true });
app.setPath('userData', userData);

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', (_event, commandLine) => {
    if (commandLine.includes('--resume-downloads')) service?.resumeDownloads();
    const action = parseAction(commandLine);
    if (action) dispatchAction(action);
    else showWindow();
  });
  app.on('before-quit', () => { quitting = true; });
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
  app.on('will-quit', () => { clearInterval(updateTimer); toasts.dispose(); service?.close(); tray?.destroy(); });
  app.whenReady().then(start).catch(error => {
    dialog.showErrorBox(displayName, error instanceof Error ? error.message : String(error));
    app.quit();
  });
}
