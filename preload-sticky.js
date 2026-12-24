const { contextBridge, ipcRenderer } = require('electron');

// The sticky window can only read its own note, send edits, pin or unpin itself, and close itself.
contextBridge.exposeInMainWorld('sticky', {
  hello: () => ipcRenderer.send('sticky:hello'),
  onNote: (cb) => ipcRenderer.on('sticky:note', (e, n) => cb(n)),
  onState: (cb) => ipcRenderer.on('sticky:state', (e, s) => cb(s)),
  update: (o) => ipcRenderer.send('sticky:update', o),
  ai: (o) => ipcRenderer.send('sticky:ai', o),
  onAi: (cb) => ipcRenderer.on('sticky:ai', (e, r) => cb(r)),
  remind: (o) => ipcRenderer.send('sticky:remind', o),
  setPin: (on) => ipcRenderer.send('sticky:pin', !!on),
  setCollapsed: (on) => ipcRenderer.send('sticky:collapse', !!on),
  close: () => ipcRenderer.send('sticky:close')
});
