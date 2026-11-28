'use strict';
// Minimal, explicit bridge. No generic ipc access is exposed to pages.
const { contextBridge, ipcRenderer } = require('electron');
const on = (ch, cb) => ipcRenderer.on(ch, (_e, d) => cb(d));
contextBridge.exposeInMainWorld('kitty', {
  getSettings: () => ipcRenderer.invoke('settings:get'),
  setSettings: (patch) => ipcRenderer.send('settings:set', patch),
  onSettings: (cb) => on('settings', cb),
  onInput: (cb) => on('input', cb),
  onMoveMode: (cb) => on('moveMode', cb),
  endMove: () => ipcRenderer.send('win:endMove'),
  startMove: () => ipcRenderer.send('win:startMove'),
  hover: (on) => ipcRenderer.send('win:hover', !!on),
  dragStart: () => ipcRenderer.send('win:dragStart'),
  resizeStart: () => ipcRenderer.send('win:resizeStart'),
  showMenu: () => ipcRenderer.send('win:menu'),
  quit: () => ipcRenderer.send('app:quit')
});
