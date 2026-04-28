const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  getAppVersion:     () => ipcRenderer.invoke('get-app-version'),
  showConfirmDialog: (message) => ipcRenderer.invoke('show-confirm-dialog', message),
  isElectron:        true,
});