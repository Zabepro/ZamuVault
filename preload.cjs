const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('zamudeskDesktop', Object.freeze({
  chooseFolder: () => ipcRenderer.invoke('zamudesk:folders:choose'),
  getFileIcon: target => ipcRenderer.invoke('zamudesk:icon:file', target),
  getBrowserIcon: kind => ipcRenderer.invoke('zamudesk:icon:browser', kind),
  getAppearance: () => ipcRenderer.sendSync('zamudesk:appearance:get'),
  saveAppearance: value => ipcRenderer.send('zamudesk:appearance:set', value),
  saveTextFile: (defaultName, content, kind) => ipcRenderer.invoke('zamudesk:file:save-text', defaultName, content, kind),
  saveReportPdf: defaultName => ipcRenderer.invoke('zamudesk:report:save-pdf', defaultName),
  openTextFile: kind => ipcRenderer.invoke('zamudesk:file:open-text', kind),
  getUpdateStatus: () => ipcRenderer.invoke('zamudesk:update:status'),
  checkForUpdates: () => ipcRenderer.invoke('zamudesk:update:check'),
  installUpdate: () => ipcRenderer.invoke('zamudesk:update:install'),
  markUpdateSeen: () => ipcRenderer.invoke('zamudesk:update:seen'),
  getDesktopShortcut: () => ipcRenderer.invoke('zamudesk:shortcut:get'),
  setDesktopShortcut: present => ipcRenderer.invoke('zamudesk:shortcut:set', present),
  onUpdateStatus: listener => {
    const handler = (_event, snapshot) => listener(snapshot);
    ipcRenderer.on('zamudesk:update:status', handler);
    return () => ipcRenderer.removeListener('zamudesk:update:status', handler);
  },
  onNotificationOpened: listener => {
    const handler = (_event, item) => listener(item);
    ipcRenderer.on('zamudesk:notification:open', handler);
    return () => ipcRenderer.removeListener('zamudesk:notification:open', handler);
  },
  onAppearanceSaved: listener => {
    const handler = (_event, ok) => listener(ok === true);
    ipcRenderer.on('zamudesk:appearance:saved', handler);
    return () => ipcRenderer.removeListener('zamudesk:appearance:saved', handler);
  },
  onAction: listener => {
    const handler = (_event, action) => listener(action);
    ipcRenderer.on('zamudesk:action', handler);
    // Tells the main process the window is listening, so actions chosen earlier (tray, Jump List,
    // launch arguments) can be delivered now.
    ipcRenderer.send('zamudesk:action:listen');
    return () => ipcRenderer.removeListener('zamudesk:action', handler);
  },
  markWindowReady: () => ipcRenderer.send('zamudesk:window:ready'),
}));
