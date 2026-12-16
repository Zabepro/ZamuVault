const { app, BrowserWindow, ipcMain, shell, powerMonitor, session, nativeImage, nativeTheme, Menu, Tray, Notification, dialog } = require('electron');
const { randomBytes } = require('node:crypto');
const { spawn } = require('node:child_process');
const { constants, copyFileSync, existsSync, readFileSync, mkdirSync, statSync, writeFileSync, renameSync } = require('node:fs');
const path = require('node:path');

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
// Must match `appId` in electron-builder.yml: Windows takes the taskbar icon and notification
// identity from the Start menu shortcut that carries this ID.
app.setAppUserModelId('com.zamuvault.desktop');
let window;
let tray;
let service;
let quitting = false;
let appearance = { lang: 'sw', theme: 'system', onboardingDone: false };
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
// Microsoft Store installs are updated by Windows, so the in-app downloader stays off there.
// The Product ID is the ZamuDesk product in Partner Center (the store listing is named ZamuVault).
const storeManaged = process.windowsStore === true;
const storeProductId = '9PJ2RTB3QJDJ';
let updates;
let updateTimer;
let updateNotified = null;
let installLaunchPending = false;
// The NSIS installer starts the new version with --updated after replacing the files.
const justUpdated = process.argv.includes('--updated');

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

function getUpdateFeedUrl(defaultFeed) {
  const environmentFeed = (process.env.ZAMUVAULT_UPDATE_FEED || '').trim();
  if (environmentFeed) return environmentFeed;

  const previewFeedPath = path.join(userData, 'update-preview-feed.txt');
  if (!existsSync(previewFeedPath)) return defaultFeed;

  try {
    const previewFeed = readFileSync(previewFeedPath, 'utf8').trim();
    const parsed = new URL(previewFeed);
    if (parsed.protocol !== 'http:' || !['127.0.0.1', 'localhost'].includes(parsed.hostname)) {
      throw new Error('A local preview feed must use HTTP on 127.0.0.1 or localhost.');
    }
    return parsed.href;
  } catch (error) {
    console.error('The local update preview feed is invalid:', error);
    return '';
  }
}

function launchUpdateInstaller() {
  if (installLaunchPending) return true;
  const installer = updates?.getInstallerPath();
  if (!installer || !existsSync(installer)) {
    updates?.markInstallFailed('The verified installer is no longer available.');
    return false;
  }

  const status = updates.markInstalling();
  if (status.phase !== 'installing') return false;
  installLaunchPending = true;

  // Keep the completed progress and processing state visible before Windows takes over.
  setTimeout(() => {
    try {
      // Keep the NSIS wizard visible so the user can inspect installation details. The finish
      // page reopens ZamuVault because it was running before the update started.
      const child = spawn(installer, ['--updated', '--force-run', '/ZamuVaultWasRunning=1'], {
        detached: true,
        stdio: 'ignore',
      });
      child.once('error', error => {
        console.error('Could not start the update:', error);
        installLaunchPending = false;
        quitting = false;
        updates.markInstallFailed(error.message);
      });
      child.once('spawn', () => {
        quitting = true;
        setTimeout(() => app.quit(), 400);
      });
      child.unref();
    } catch (error) {
      console.error('Could not start the update:', error);
      installLaunchPending = false;
      quitting = false;
      updates.markInstallFailed(error instanceof Error ? error.message : String(error));
    }
  }, 900);
  return true;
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
    };
  } catch { return { lang: 'sw', theme: 'system', onboardingDone: false }; }
}

// Real Windows shell icons for detected files and for the installed browsers.
const browserExecutables = {
  chrome: ['LOCALAPPDATA', 'PROGRAMFILES', 'PROGRAMFILES(X86)']
    .map(name => process.env[name] && path.join(process.env[name], 'Google', 'Chrome', 'Application', 'chrome.exe')),
  edge: ['PROGRAMFILES(X86)', 'PROGRAMFILES', 'LOCALAPPDATA']
    .map(name => process.env[name] && path.join(process.env[name], 'Microsoft', 'Edge', 'Application', 'msedge.exe')),
};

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
  const { createToastQueue, createUpdater, DEFAULT_UPDATE_FEED, resolveWindowsDownloads, startServer, toastActions, toastFor } = require('./dist/server.cjs');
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

  service = await startServer({
    configFile: path.join(userData, 'config.json'),
    rendererDirectory: path.join(__dirname, 'dist', 'renderer'),
    token,
    launchedInTray: process.argv.includes('--tray'),
    knownFolders: [
      { id: 'win-downloads', label: 'Downloads', path: downloads, enabled: true, systemFolder: true },
      { id: 'win-desktop', label: 'Desktop', path: app.getPath('desktop'), enabled: false },
    ],
    idleSeconds: () => powerMonitor.getSystemIdleTime(),
    trashItem: file => shell.trashItem(file),
    openInstalledApps: () => shell.openExternal('ms-settings:appsfeatures'),
    applyStartup: enabled => app.setLoginItemSettings({ openAtLogin: enabled, args: startup }),
    startupEnabled: () => app.getLoginItemSettings({ args: startup }).openAtLogin,
    onWarning: visible => {
      if (!window || window.isDestroyed()) return;
      window.setAlwaysOnTop(visible);
      if (visible) showWindow();
    },
    notify: item => toasts.add(item),
  });

  if (process.argv.includes('--resume-downloads')) service.resumeDownloads();

  // In-app updates. The feed is a small static JSON file; ZAMUVAULT_UPDATE_FEED points the app at
  // another one during development (see project-notes/UPDATES.md).
  const notifyUpdateAvailable = snapshot => {
    if (storeManaged || !snapshot.latestVersion || updateNotified === snapshot.latestVersion) return;
    if (!Notification.isSupported()) return;
    updateNotified = snapshot.latestVersion;
    const sw = appearance.lang === 'sw';
    const message = new Notification({
      title: sw
        ? `Sasisho ${snapshot.latestVersion} linapatikana`
        : `Update ${snapshot.latestVersion} is available`,
      body: sw
        ? 'Fungua ZamuVault kusakinisha toleo jipya. Zamu inayoendelea itaendelea baada ya sasisho.'
        : 'Open ZamuVault to install it. A running shift continues after the update.',
      icon,
      silent: true,
    });
    message.on('click', () => dispatchAction('open-updates'));
    message.show();
  };

  updates = createUpdater({
    currentVersion: app.getVersion(),
    feedUrl: getUpdateFeedUrl(DEFAULT_UPDATE_FEED),
    downloadDirectory: path.join(app.getPath('temp'), 'ZamuVault-updates'),
    onChange: snapshot => {
      if (window && !window.isDestroyed()) {
        window.webContents.send('zamudesk:update:status', {
          ...snapshot,
          managedByStore: storeManaged,
          justUpdated,
        });
      }
      if (snapshot.phase === 'available') notifyUpdateAvailable(snapshot);
    },
  });
  updates.cleanup(null);
  const currentUpdate = () => ({ ...updates.getSnapshot(), managedByStore: storeManaged, justUpdated });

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

  // In-app updates. Store installs do not use this: Windows updates them from the Microsoft Store.
  ipcMain.handle('zamudesk:update:status', event => (isLocalSender(event) ? currentUpdate() : null));

  ipcMain.handle('zamudesk:update:check', async event => {
    if (!isLocalSender(event)) return null;
    if (!storeManaged) await updates.check();
    return currentUpdate();
  });

  ipcMain.handle('zamudesk:update:download', async event => {
    if (!isLocalSender(event)) return null;
    if (!storeManaged) {
      const downloaded = await updates.download();
      if (downloaded.phase === 'ready') launchUpdateInstaller();
    }
    return currentUpdate();
  });

  ipcMain.handle('zamudesk:update:install', async event => {
    if (!isLocalSender(event)) return { ok: false, managedByStore: storeManaged };
    if (storeManaged || !launchUpdateInstaller()) {
      return { ok: false, managedByStore: storeManaged };
    }
    return { ok: true, managedByStore: storeManaged };
  });

  ipcMain.handle('zamudesk:update:store', async event => {
    if (!isLocalSender(event)) return false;
    await shell.openExternal(`ms-windows-store://pdp/?ProductId=${storeProductId}`);
    return true;
  });

  ipcMain.on('zamudesk:appearance:get', event => {
    event.returnValue = isLocalSender(event) ? appearance : null;
  });
  ipcMain.on('zamudesk:appearance:set', (event, value) => {
    if (!isLocalSender(event) || !value || !['sw','en'].includes(value.lang) ||
        !['system','light','dark'].includes(value.theme)) return;
    const next = { lang: value.lang, theme: value.theme, onboardingDone: value.onboardingDone === true };
    if (next.lang === appearance.lang && next.theme === appearance.theme &&
        next.onboardingDone === appearance.onboardingDone) return;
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
  await window.loadURL(service.url);
  if (!storeManaged) {
    // A quiet check a few seconds after launch, then every six hours. A newer version shows a
    // Windows notification and a banner in the app; nothing is downloaded until the owner asks.
    setTimeout(() => void updates.check().catch(() => {}), 7000);
    updateTimer = setInterval(() => void updates.check().catch(() => {}), 6 * 60 * 60 * 1000);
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
    if (commandLine.includes('--installer-shutdown')) {
      quitting = true;
      app.quit();
      return;
    }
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
