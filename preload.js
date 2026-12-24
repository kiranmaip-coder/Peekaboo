const { contextBridge, ipcRenderer } = require('electron');

// The page can ask the app to open Windows voice typing (Win+H). Nothing else is exposed.
contextBridge.exposeInMainWorld('likhoji', {
  notify: (title, body) => ipcRenderer.invoke('notify', title, body),
  voiceTyping: () => ipcRenderer.invoke('voice-typing'),
  setBg: (c) => ipcRenderer.invoke('set-bg', c),
  zoom: (dir) => ipcRenderer.invoke('zoom', dir),
  getZoom: () => ipcRenderer.invoke('zoom-get'),
  aiConfig: () => ipcRenderer.invoke('ai-config'),
  openExternal: (url) => ipcRenderer.invoke('open-external', url),
  askSend: (id, text) => ipcRenderer.invoke('ask-send', id, text),
  askCli: (id, text) => ipcRenderer.invoke('ask-cli', id, text),
  // Stickies: small always-on-top note windows. The page keeps the notes; these just pass messages.
  sticky: {
    onMessage: (cb) => ipcRenderer.on('sticky:msg', (e, m) => cb(m)),
    ready: () => ipcRenderer.send('sticky:ready'),
    locked: () => ipcRenderer.send('sticky:locked'),
    open: (id) => ipcRenderer.send('sticky:open', id),
    created: (id) => ipcRenderer.send('sticky:created', id),
    push: (list) => ipcRenderer.send('sticky:push', list),
    aiResult: (id, req, text) => ipcRenderer.send('sticky:ai-result', id, req, text)
  }
});
