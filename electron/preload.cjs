const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('vanishcam', {
  command: (command) => ipcRenderer.invoke('engine-command', command),
  subscribe: (callback) => {
    const listener = (_event, value) => callback(value);
    ipcRenderer.on('engine-event', listener);
    return () => ipcRenderer.removeListener('engine-event', listener);
  },
  window: (action) => ipcRenderer.send('window-action', action),
  openExternal: (url) => ipcRenderer.send('open-external', url),
});
