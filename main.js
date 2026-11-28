'use strict';
/*
 * KittyKeys: main process.
 *
 * Privacy facts (see README for the grep commands that verify them):
 *  - Key and mouse events are read through a global hook ONLY to forward them, in memory,
 *    to the overlay window, which draws them. They are never written to disk or the network.
 *  - The only file written is settings.json (colours, language, window position).
 *  - There is no network code in this app, and the windows have a CSP with connect-src 'none'.
 *  - In private mode the main process drops the key identity BEFORE sending anything to the
 *    overlay (the cat just taps a random key).
 */
const { app, BrowserWindow, Tray, Menu, nativeImage, screen, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

/* ---- startup log: only app events and errors, never keystrokes ---- */
const LOGF = path.join(app.getPath('userData'), 'kittykeys.log');
function log(...a) { try { fs.mkdirSync(path.dirname(LOGF), { recursive: true }); fs.appendFileSync(LOGF, new Date().toISOString() + ' ' + a.join(' ') + '\n'); } catch (_) {} }
function fail(tag, e) { const m = String((e && e.stack) || e); log(tag, m); try { dialog.showErrorBox('KittyKeys: ' + tag, m + '\n\nLog: ' + LOGF); } catch (_) {} }
process.on('uncaughtException', (e) => fail('error', e));
process.on('unhandledRejection', (e) => fail('promise', e));
if (process.platform === 'win32') app.disableHardwareAcceleration(); // avoids blank/spinning transparent windows on some laptops
log('start', app.getVersion(), 'electron', process.versions.electron, process.platform, process.arch);

const BASE_W = 400, BASE_H = 420;
const SIZES = { big: 1, small: 0.62, mini: 0.38 };       // legacy presets
const SCALE_MIN = 0.25, SCALE_MAX = 1.6;
global.window = global.window || {}; require('./renderer/coats.js'); // plain data: the 15 coat names
const COATS = global.window.KK.COATS; delete global.window;
const HEX = /^#[0-9a-f]{6}$/i;
const PATTERNS = ['solid', 'tabby', 'patches', 'tuxedo', 'points'];

const MENU = {
  en: { settings: 'Settings…', privacy: 'Private mode (Ctrl+Alt+P)', nap: 'Let it nap', green: 'Green screen', move: 'Move the cat…', show: 'Show cat', labels: 'Key labels: EN / RU (Ctrl+Alt+K)', language: 'Language', quit: 'Quit', coat: 'Coat', mine: 'My coats', size: 'Size', bigger: 'Bigger (Ctrl+wheel)', smaller: 'Smaller (Ctrl+wheel)', mini: 'Mini', small: 'Small', medium: 'Medium', big: 'Big', xl: 'Extra large', sound: 'Sounds', hide: 'Hide cat' },
  ru: { settings: 'Настройки…', privacy: 'Приватный режим (Ctrl+Alt+P)', nap: 'Пусть поспит', green: 'Зелёный экран', move: 'Переместить кота…', show: 'Показывать кота', labels: 'Подписи клавиш: EN / RU (Ctrl+Alt+K)', language: 'Язык', quit: 'Выйти', coat: 'Окрас', mine: 'Мои окрасы', size: 'Размер', bigger: 'Больше (Ctrl+колесо)', smaller: 'Меньше (Ctrl+колесо)', mini: 'Мини', small: 'Малый', medium: 'Средний', big: 'Большой', xl: 'Огромный', sound: 'Звуки', hide: 'Скрыть кота' }
};

let settings, overlay = null, settingsWin = null, tray = null, uio = null, cursorTimer = null, moving = false;
let lastCur = { x: -1, y: -1 };
let hovering = false, drag = null, resize = null;

/* ---------------- settings (the only thing ever written to disk) ---------------- */
function defaults() {
  const ru = (app.getLocale() || '').toLowerCase().startsWith('ru');
  return {
    lang: ru ? 'ru' : 'en', labels: ru ? 'ru' : 'en', coat: 'pepper', customCoats: [], scale: 1, sound: true, volume: 0.5,
    desk: { caseColor: '#2b2b2d', keyColor: '#f7f5ee', modColor: '#dcd8ca', accentColor: '#f5a23c', mouseColor: '#fbfaf5' },
    showKeys: true, followCursor: true, sleepAfter: 45, privacy: false, greenScreen: false, nap: false,
    autoStart: false, visible: true, pos: null, welcomed: false
  };
}
const settingsFile = () => path.join(app.getPath('userData'), 'settings.json');
function loadSettings() {
  settings = defaults();
  try { applyPatch(JSON.parse(fs.readFileSync(settingsFile(), 'utf8')), true); } catch (_) { /* first run */ }
}
let saveTimer = null;
function saveSettings() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try { fs.mkdirSync(path.dirname(settingsFile()), { recursive: true }); fs.writeFileSync(settingsFile(), JSON.stringify(settings, null, 2)); } catch (_) {}
  }, 300);
}
const str = (v, n) => String(v).slice(0, n);
function cleanCoat(c) {
  if (!c || typeof c !== 'object') return null;
  const col = (k, d) => (HEX.test(c[k]) ? c[k] : d);
  return {
    id: /^c_[a-z0-9]{1,16}$/.test(c.id) ? c.id : 'c_' + Date.now().toString(36),
    name: { en: str(c.name && c.name.en || 'My cat', 24), ru: str(c.name && c.name.ru || 'Мой кот', 24) },
    pattern: PATTERNS.includes(c.pattern) ? c.pattern : 'solid',
    base: col('base', '#222222'), accent: col('accent', '#555555'), accent2: col('accent2', '#999999'), paw: col('paw', '#222222'),
    eye: col('eye', '#bfe44a'), ear: col('ear', '#e9a7b4'), nose: col('nose', '#d48e9a'), outline: col('outline', col('base', '#222222'))
  };
}
function applyPatch(p, loading) {
  if (!p || typeof p !== 'object') return;
  if (['en', 'ru'].includes(p.lang)) settings.lang = p.lang;
  if (['en', 'ru'].includes(p.labels)) settings.labels = p.labels;
  if (typeof p.coat === 'string') settings.coat = str(p.coat, 24);
  if (Array.isArray(p.customCoats)) settings.customCoats = p.customCoats.slice(0, 50).map(cleanCoat).filter(Boolean);
  if (SIZES[p.size]) settings.scale = SIZES[p.size];
  if (Number.isFinite(p.scale)) settings.scale = Math.min(SCALE_MAX, Math.max(SCALE_MIN, Math.round(p.scale * 100) / 100));
  if (Number.isFinite(p.volume)) settings.volume = Math.min(1, Math.max(0, p.volume));
  if (p.desk && typeof p.desk === 'object') for (const k of Object.keys(settings.desk)) if (HEX.test(p.desk[k])) settings.desk[k] = p.desk[k];
  for (const k of ['showKeys', 'followCursor', 'privacy', 'greenScreen', 'nap', 'autoStart', 'visible', 'sound']) if (typeof p[k] === 'boolean') settings[k] = p[k];
  if (Number.isFinite(p.sleepAfter)) settings.sleepAfter = Math.min(600, Math.max(5, Math.round(p.sleepAfter)));
  if (p.pos && Number.isFinite(p.pos.x) && Number.isFinite(p.pos.y)) settings.pos = { x: Math.round(p.pos.x), y: Math.round(p.pos.y) };
  if (typeof p.welcomed === 'boolean') settings.welcomed = p.welcomed;
  if (!loading) { saveSettings(); afterChange(); }
}
function afterChange() {
  for (const w of [overlay, settingsWin]) if (w && !w.isDestroyed()) w.webContents.send('settings', settings);
  applySize(); applyVisibility(); buildTray();
  try { app.setLoginItemSettings({ openAtLogin: settings.autoStart }); } catch (_) {}
}

/* ---------------- overlay window ---------------- */
function createOverlay() {
  const wa = screen.getPrimaryDisplay().workArea;
  const sc = settings.scale, w = Math.round(BASE_W * sc), h = Math.round(BASE_H * sc);
  let x = wa.x + wa.width - w - 24, y = wa.y + wa.height - h - 12;
  if (settings.pos) { x = settings.pos.x; y = settings.pos.y; }
  overlay = new BrowserWindow({
    x, y, width: w, height: h, transparent: true, frame: false, resizable: false, hasShadow: false, show: false,
    alwaysOnTop: true, skipTaskbar: true, focusable: false, fullscreenable: false, backgroundColor: '#00000000',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false, autoplayPolicy: 'no-user-gesture-required' }
  });
  overlay.setAlwaysOnTop(true, 'screen-saver');
  overlay.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  overlay.setIgnoreMouseEvents(true, { forward: true });
  lockdown(overlay);
  overlay.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  overlay.once('ready-to-show', () => { if (settings.visible) overlay.showInactive(); });
  let t = null;
  overlay.on('move', () => { clearTimeout(t); t = setTimeout(() => { const b = overlay.getBounds(); settings.pos = { x: b.x, y: b.y }; saveSettings(); }, 400); });
}
function lockdown(win) { // belt and braces: no navigation, no popups, no network permissions
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.webContents.session.setPermissionRequestHandler((_wc, _p, cb) => cb(false));
}
function applySize() {
  if (!overlay || overlay.isDestroyed()) return;
  const sc = settings.scale, w = Math.round(BASE_W * sc), h = Math.round(BASE_H * sc), b = overlay.getBounds();
  if (b.width === w && b.height === h) return;
  overlay.setBounds({ x: Math.round(b.x + (b.width - w) / 2), y: b.y + b.height - h, width: w, height: h });
}
function applyVisibility() {
  if (!overlay || overlay.isDestroyed()) return;
  if (settings.visible && !overlay.isVisible()) overlay.showInactive();
  if (!settings.visible && overlay.isVisible()) overlay.hide();
}
function setMoving(on) {
  moving = on;
  if (!overlay || overlay.isDestroyed()) return;
  overlay.setFocusable(on); overlay.setIgnoreMouseEvents(!on, { forward: true });
  overlay.webContents.send('moveMode', on);
  if (on) { settings.visible = true; applyVisibility(); }
}

/* ---------------- settings window ---------------- */
function openSettings() {
  if (settingsWin && !settingsWin.isDestroyed()) { settingsWin.show(); settingsWin.focus(); return; }
  settingsWin = new BrowserWindow({
    width: 880, height: 720, minWidth: 720, minHeight: 560, title: 'KittyKeys', autoHideMenuBar: true, backgroundColor: '#fbeadb',
    icon: path.join(__dirname, 'assets', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  lockdown(settingsWin);
  settingsWin.setMenu(null);
  settingsWin.loadFile(path.join(__dirname, 'settings', 'settings.html'));
  settingsWin.on('closed', () => { settingsWin = null; });
}

/* ---------------- tray + right-click quick menu (same template) ---------------- */
function quickTemplate() {
  const m = MENU[settings.lang], set = (patch) => () => applyPatch(patch), L = settings.lang;
  const cname = (c) => (c.name && (c.name[L] || c.name.en)) || c.id;
  const sizes = [['mini', 0.38], ['small', 0.62], ['medium', 0.8], ['big', 1], ['xl', 1.3]];
  return [
    { label: m.settings, click: openSettings },
    { type: 'separator' },
    { label: m.coat, submenu: [
      ...COATS.map((c) => ({ label: cname(c), type: 'radio', checked: settings.coat === c.id, click: set({ coat: c.id }) })),
      ...(settings.customCoats.length ? [{ type: 'separator' }, { label: m.mine, enabled: false }] : []),
      ...settings.customCoats.map((c) => ({ label: cname(c), type: 'radio', checked: settings.coat === c.id, click: set({ coat: c.id }) })) ] },
    { label: m.size, submenu: [
      ...sizes.map(([k, v]) => ({ label: m[k], type: 'radio', checked: Math.abs(settings.scale - v) < 0.02, click: set({ scale: v }) })),
      { type: 'separator' },
      { label: m.bigger, click: () => applyPatch({ scale: settings.scale * 1.12 }) },
      { label: m.smaller, click: () => applyPatch({ scale: settings.scale / 1.12 }) } ] },
    { type: 'separator' },
    { label: m.privacy, type: 'checkbox', checked: settings.privacy, click: set({ privacy: !settings.privacy }) },
    { label: m.sound, type: 'checkbox', checked: settings.sound, click: set({ sound: !settings.sound }) },
    { label: m.nap, type: 'checkbox', checked: settings.nap, click: set({ nap: !settings.nap }) },
    { label: m.green, type: 'checkbox', checked: settings.greenScreen, click: set({ greenScreen: !settings.greenScreen }) },
    { label: m.labels, click: set({ labels: settings.labels === 'ru' ? 'en' : 'ru' }) },
    { label: m.language, submenu: [
      { label: 'Русский', type: 'radio', checked: L === 'ru', click: set({ lang: 'ru' }) },
      { label: 'English', type: 'radio', checked: L === 'en', click: set({ lang: 'en' }) } ] },
    { type: 'separator' },
    { label: m.hide, click: set({ visible: false }) },
    { label: m.quit, click: () => app.quit() }
  ];
}
function buildTray() {
  const m = MENU[settings.lang];
  const icon = nativeImage.createFromPath(path.join(__dirname, 'assets', 'tray.png'));
  if (!tray) { tray = new Tray(icon); tray.setToolTip('KittyKeys'); tray.on('click', openSettings); }
  const tpl = quickTemplate();
  tpl.splice(1, 0, { label: m.show, type: 'checkbox', checked: settings.visible, click: () => applyPatch({ visible: !settings.visible }) });
  tpl.splice(2, 0, { label: m.move, click: () => setMoving(true) });
  tray.setContextMenu(Menu.buildFromTemplate(tpl));
}
function showQuickMenu() {
  if (!overlay || overlay.isDestroyed()) return;
  Menu.buildFromTemplate(quickTemplate()).popup({ window: overlay });
}

/* ---------------- global input hook -> overlay (in memory only) ---------------- */
const send = (d) => { if (overlay && !overlay.isDestroyed() && overlay.isVisible()) overlay.webContents.send('input', d); };
function rel() {
  const p = screen.getCursorScreenPoint(), b = overlay.getBounds();
  return { x: p.x - b.x, y: p.y - b.y };
}
function startHook() {
  try { ({ uIOhook: uio } = require('uiohook-napi')); }
  catch (err) {
    dialog.showErrorBox('KittyKeys', 'Cannot load the keyboard/mouse hook (uiohook-napi). Run "npm install" again.\n\n' + String(err && err.message || err));
    return;
  }
  uio.on('keydown', (e) => {
    const hot = e.ctrlKey && e.altKey && !e.metaKey && !e.shiftKey;
    if (hot && e.keycode === 25) { applyPatch({ privacy: !settings.privacy }); return; }                       // Ctrl+Alt+P
    if (hot && e.keycode === 37) { applyPatch({ labels: settings.labels === 'ru' ? 'en' : 'ru' }); return; }  // Ctrl+Alt+K
    if (settings.nap || moving) return;
    if (settings.privacy) send({ k: 'tap' });                      // identity of the key is dropped here
    else send({ k: 'kd', code: e.keycode, ctrl: e.ctrlKey, alt: e.altKey, meta: e.metaKey });
  });
  uio.on('keyup', (e) => { if (!settings.privacy && !settings.nap) send({ k: 'ku', code: e.keycode }); });
  uio.on('mousedown', (e) => { if (!settings.nap && !moving && overlay) send(Object.assign({ k: 'md', b: e.button }, rel())); });
  uio.on('mouseup', () => { endDragResize(); send({ k: 'mu' }); });
  uio.on('wheel', (e) => {
    if (settings.nap) return;
    if (e.ctrlKey && hovering) { applyPatch({ scale: settings.scale * (e.rotation > 0 ? 1 / 1.07 : 1.07) }); return; } // Ctrl+wheel over the cat = resize
    send({ k: 'wh', dir: e.rotation > 0 ? 1 : -1 });
  });
  try { uio.start(); } catch (err) { dialog.showErrorBox('KittyKeys', String(err && err.message || err)); }
}
function startCursorPoll() {
  cursorTimer = setInterval(() => {
    if (!overlay || overlay.isDestroyed() || !overlay.isVisible()) return;
    const p = screen.getCursorScreenPoint();
    if (drag) { overlay.setPosition(Math.round(p.x - drag.ox), Math.round(p.y - drag.oy)); }
    else if (resize) {
      const sc = Math.min(SCALE_MAX, Math.max(SCALE_MIN, resize.scale + (p.x - resize.px + p.y - resize.py) / (2 * BASE_W) ));
      overlay.setBounds({ x: resize.x, y: resize.y, width: Math.round(BASE_W * sc), height: Math.round(BASE_H * sc) });
      resize.cur = sc;
    }
    if (settings.nap && !drag && !resize) return;
    const r = rel(), moved = Math.abs(r.x - lastCur.x) + Math.abs(r.y - lastCur.y) > 1;
    if (moved) { lastCur = r; overlay.webContents.send('input', { k: 'cur', x: r.x, y: r.y, moved: true }); }
  }, 16);
}
function setInteractive(on) {
  if (!overlay || overlay.isDestroyed() || moving) return;
  overlay.setIgnoreMouseEvents(!(on || drag || resize), { forward: true });
}
function endDragResize() {
  if (!drag && !resize) return;
  if (resize) { settings.scale = Math.round(resize.cur * 100) / 100; resize = null; }
  drag = null;
  const b = overlay.getBounds(); settings.pos = { x: b.x, y: b.y }; saveSettings(); afterChange();
  setInteractive(hovering);
}

/* ---------------- app lifecycle ---------------- */
if (!app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', openSettings);
app.on('window-all-closed', (e) => e.preventDefault()); // keep running in the tray

app.whenReady().then(() => {
  log('ready');
  if (process.platform === 'darwin' && app.dock) app.dock.hide();
  loadSettings(); log('settings loaded');
  ipcMain.handle('settings:get', () => settings);
  ipcMain.on('settings:set', (_e, patch) => applyPatch(patch));
  ipcMain.on('win:startMove', () => setMoving(true));
  ipcMain.on('win:endMove', () => setMoving(false));
  ipcMain.on('app:quit', () => app.quit());
  ipcMain.on('win:hover', (_e, on) => { hovering = !!on; setInteractive(hovering); });
  ipcMain.on('win:dragStart', () => { if (drag || resize || !overlay) return; const p = screen.getCursorScreenPoint(), b = overlay.getBounds(); drag = { ox: p.x - b.x, oy: p.y - b.y }; setInteractive(true); });
  ipcMain.on('win:resizeStart', () => { if (drag || resize || !overlay) return; const p = screen.getCursorScreenPoint(), b = overlay.getBounds(); resize = { x: b.x, y: b.y, px: p.x, py: p.y, scale: settings.scale, cur: settings.scale }; setInteractive(true); });
  ipcMain.on('win:menu', showQuickMenu);
  createOverlay(); log('overlay created'); buildTray(); log('tray created'); startHook(); log('hook started'); startCursorPoll();
  overlay.webContents.on('did-fail-load', (_e, c, d) => log('overlay load failed', c, d));
  overlay.webContents.on('render-process-gone', (_e, d) => log('overlay renderer gone', JSON.stringify(d)));
  overlay.webContents.on('did-finish-load', () => log('overlay loaded'));
  if (!settings.welcomed) { settings.welcomed = true; saveSettings(); openSettings(); log('welcome settings opened'); }
}).catch((e) => fail('startup', e));
app.on('before-quit', () => { clearInterval(cursorTimer); try { if (uio) uio.stop(); } catch (_) {} });
