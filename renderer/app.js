/* Overlay window logic: receives input events from the main process and
 * feeds them to the cat. Nothing is persisted or sent anywhere. */
(function () {
  'use strict';
  const KK = window.KK;
  const api = window.kitty;
  const svg = document.getElementById('stage');
  const grip = document.getElementById('grip');
  const cat = new KK.Cat(svg);
  cat.onSound = (k, a) => KK.Sound.play(k, a);
  window.__cat = cat; // handy for debugging in devtools
  let settings = null, hover = false, lastCur = null, petCandidate = false, dragged = false, press = null;

  function coatOf(s) {
    return KK.COATS.find((c) => c.id === s.coat) || (s.customCoats || []).find((c) => c.id === s.coat) || KK.COATS[0];
  }
  function applySettings(s) {
    settings = s;
    KK.Sound.enabled = !!s.sound; KK.Sound.volume = s.volume;
    cat.apply({
      coat: coatOf(s), desk: Object.assign({}, KK.DEFAULT_DESK, s.desk), showKeys: s.showKeys, follow: s.followCursor,
      sleepAfter: s.sleepAfter, green: s.greenScreen, privacy: s.privacy, nap: s.nap
    });
    document.documentElement.lang = s.lang;
    document.getElementById('moveText').textContent = KK.I18N[s.lang].moveHint;
    document.getElementById('moveDone').textContent = KK.I18N[s.lang].moveDone;
  }

  const sx = () => svg.clientWidth / 400;
  api.onSettings(applySettings);
  api.getSettings().then(applySettings);

  // Is the pointer over the cat itself (not the transparent area around it)?  Only then the
  // window becomes clickable (drag / resize / right-click menu); everywhere else clicks pass through.
  function hitTest(x, y) {
    if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return false;
    const el = document.elementFromPoint(x, y);
    if (!el || el === svg || el === document.documentElement || el === document.body) return false;
    if (el === cat.bg) return !!(settings && settings.greenScreen);
    return true;
  }

  api.onInput((e) => {
    if (!settings) return;
    switch (e.k) {
      case 'kd': {
        const label = KK.comboLabel(e.code, { ctrl: e.ctrl, alt: e.alt, meta: e.meta }, settings.labels);
        cat.keyDown(e.code, label, cat.held.has(e.code));
        break;
      }
      case 'ku': cat.keyUp(e.code); break;
      case 'tap': cat.tap(); break;
      case 'md': {
        const r = cat.headRect();
        if (e.b === 1 && e.x >= r.left && e.x <= r.right && e.y >= r.top && e.y <= r.bottom) { petCandidate = true; dragged = false; }
        else cat.mouseDown(e.b);
        break;
      }
      case 'mu':
        if (petCandidate && !dragged) cat.pet();
        petCandidate = false; cat.mouseUp(); break;
      case 'wh': cat.wheel(e.dir); break;
      case 'cur': {
        const k = sx();
        cat.lookAt({ x: e.x / k, y: e.y / k });
        if (lastCur) cat.cursorMove(e.x - lastCur.x, e.y - lastCur.y);
        lastCur = { x: e.x, y: e.y };
        grip.classList.toggle('near', e.x >= -4 && e.y >= -4 && e.x <= innerWidth + 4 && e.y <= innerHeight + 4);
        const h = hitTest(e.x, e.y);
        if (h !== hover) { hover = h; api.hover(h); }
        break;
      }
    }
  });

  // drag the cat anywhere on the screen / resize with the grip / right-click quick menu
  window.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    if (e.target === grip) { api.resizeStart(); return; }
    press = { x: e.screenX, y: e.screenY };
  });
  window.addEventListener('pointermove', (e) => {
    if (press && (e.buttons & 1) && Math.hypot(e.screenX - press.x, e.screenY - press.y) > 5) { press = null; dragged = true; api.dragStart(); }
  });
  window.addEventListener('pointerup', () => { press = null; });
  window.addEventListener('contextmenu', (e) => { e.preventDefault(); api.showMenu(); });

  // reposition mode (from the menu)
  api.onMoveMode((on) => document.body.classList.toggle('moving', !!on));
  document.getElementById('moveDone').addEventListener('click', () => api.endMove());
})();
