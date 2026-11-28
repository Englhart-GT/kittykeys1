/* Settings window logic. Reads/writes only the settings object via the main process. */
(function () {
  'use strict';
  const KK = window.KK, api = window.kitty;
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  let S = null, draft = null; // draft: coat being edited (unsaved)

  const cat = new KK.Cat($('#preview'));
  cat.onSound = (k, a) => KK.Sound.play(k, a);
  const T = () => KK.I18N[S.lang];

  function allCoats() { return KK.COATS.concat(S.customCoats || []); }
  function coatName(c) { return c.name[S.lang] || c.name.en; }
  function previewCoat() { return draft || allCoats().find((c) => c.id === S.coat) || KK.COATS[0]; }

  function renderPreview() {
    KK.Sound.enabled = !!S.sound; KK.Sound.volume = S.volume;
    cat.apply({ coat: previewCoat(), desk: Object.assign({}, KK.DEFAULT_DESK, S.desk), showKeys: true, follow: true, sleepAfter: 9999, green: S.greenScreen, privacy: false, nap: S.nap });
  }

  function pill(c, custom) {
    const b = document.createElement('button');
    b.className = 'pill' + (c.id === S.coat && !draft ? ' on' : '');
    const dot = document.createElement('i'); dot.style.background = c.base; b.appendChild(dot);
    b.appendChild(document.createTextNode(coatName(c)));
    b.addEventListener('click', () => { draft = null; $('#editor').hidden = true; api.setSettings({ coat: c.id }); });
    if (custom) {
      const e = document.createElement('span'); e.className = 'x'; e.textContent = '✎'; e.title = T().edit;
      e.addEventListener('click', (ev) => { ev.stopPropagation(); startEdit(c); });
      const x = document.createElement('span'); x.className = 'x'; x.textContent = '×'; x.title = T().del;
      x.addEventListener('click', (ev) => { ev.stopPropagation(); remove(c); });
      b.append(e, x);
    }
    return b;
  }
  function renderText() {
    $$('[data-i]').forEach((el) => { const v = T()[el.dataset.i]; if (v) el.textContent = v; });
    $('#hotkeys').textContent = T().hotkeys;
    document.documentElement.lang = S.lang;
    const sel = $('#e_pattern'); const cur = sel.value;
    sel.textContent = '';
    KK.PATTERNS.forEach((p) => { const o = document.createElement('option'); o.value = p; o.textContent = T().pat[p]; sel.appendChild(o); });
    sel.value = cur || 'solid';
  }
  function renderLists() {
    const a = $('#coats'); a.textContent = ''; KK.COATS.forEach((c) => a.appendChild(pill(c, false)));
    const b = $('#myCoats'); b.textContent = ''; (S.customCoats || []).forEach((c) => b.appendChild(pill(c, true)));
  }
  function sync() {
    $$('.seg').forEach((seg) => {
      const key = seg.id === 'lang' ? 'lang' : seg.id === 'size' ? 'scale' : 'labels';
      seg.querySelectorAll('button').forEach((bt) => bt.classList.toggle('on', key === 'scale' ? Math.abs(Number(bt.dataset.v) - S.scale) < 0.02 : bt.dataset.v === S[key]));
    });
    ['showKeys', 'followCursor', 'privacy', 'greenScreen', 'nap', 'autoStart', 'sound'].forEach((k) => { $('#' + k).checked = !!S[k]; });
    if (document.activeElement !== $('#scale')) $('#scale').value = Math.round(S.scale * 100);
    $('#scaleVal').textContent = Math.round(S.scale * 100) + '%';
    if (document.activeElement !== $('#volume')) $('#volume').value = Math.round(S.volume * 100);
    if (document.activeElement !== $('#sleepAfter')) $('#sleepAfter').value = S.sleepAfter;
    $$('[data-desk]').forEach((i) => { if (document.activeElement !== i) i.value = S.desk[i.dataset.desk]; });
  }
  function renderAll() { renderText(); renderLists(); sync(); renderPreview(); }

  /* ---- custom coat editor ---- */
  const FIELDS = ['base', 'accent', 'accent2', 'paw', 'eye', 'ear'];
  function fill(draftCoat) {
    FIELDS.forEach((f) => { $('#e_' + f).value = draftCoat[f]; });
    $('#e_name').value = draftCoat.name[S.lang] || draftCoat.name.en; $('#e_pattern').value = draftCoat.pattern;
  }
  function startEdit(c) {
    draft = JSON.parse(JSON.stringify(c)); fill(draft);
    $('#editor').hidden = false; renderLists(); renderPreview();
  }
  $('#newCoat').addEventListener('click', () => {
    const base = JSON.parse(JSON.stringify(previewCoat()));
    base.id = 'c_' + Date.now().toString(36); base.name = { en: KK.I18N.en.myCoatDefault, ru: KK.I18N.ru.myCoatDefault };
    if (base.pattern === 'solid') base.pattern = 'tabby';
    startEdit(base);
  });
  FIELDS.forEach((f) => $('#e_' + f).addEventListener('input', (e) => { if (draft) { draft[f] = e.target.value; if (f === 'base') draft.outline = e.target.value; renderPreview(); } }));
  $('#e_pattern').addEventListener('change', (e) => { if (draft) { draft.pattern = e.target.value; renderPreview(); } });
  $('#e_name').addEventListener('input', (e) => { if (draft) { draft.name = { en: e.target.value, ru: e.target.value }; } });
  $('#e_save').addEventListener('click', () => {
    if (!draft) return;
    const list = (S.customCoats || []).filter((c) => c.id !== draft.id).concat([draft]);
    const id = draft.id; draft = null; $('#editor').hidden = true;
    api.setSettings({ customCoats: list, coat: id });
  });
  $('#e_cancel').addEventListener('click', () => { draft = null; $('#editor').hidden = true; renderLists(); renderPreview(); });
  function remove(c) {
    const list = S.customCoats.filter((x) => x.id !== c.id);
    api.setSettings({ customCoats: list, coat: S.coat === c.id ? 'pepper' : S.coat });
  }

  /* ---- simple controls ---- */
  $$('.seg').forEach((seg) => seg.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (seg.id === 'size') { api.setSettings({ scale: Number(b.dataset.v) }); return; }
    api.setSettings({ [seg.id === 'lang' ? 'lang' : 'labels']: b.dataset.v });
  }));
  $('#scale').addEventListener('input', (e) => api.setSettings({ scale: Number(e.target.value) / 100 }));
  $('#volume').addEventListener('input', (e) => { api.setSettings({ volume: Number(e.target.value) / 100 }); });
  $('#volume').addEventListener('change', () => KK.Sound.play('key', 30));
  ['showKeys', 'followCursor', 'privacy', 'greenScreen', 'nap', 'autoStart', 'sound'].forEach((k) => $('#' + k).addEventListener('change', (e) => api.setSettings({ [k]: e.target.checked })));
  $('#sleepAfter').addEventListener('change', (e) => api.setSettings({ sleepAfter: Number(e.target.value) }));
  $$('[data-desk]').forEach((i) => i.addEventListener('input', () => api.setSettings({ desk: { [i.dataset.desk]: i.value } })));
  $('#move').addEventListener('click', () => api.startMove());
  $('#quit').addEventListener('click', () => api.quit());

  /* ---- live preview behaviour: purely visual demo, no keyboard capture ---- */
  const svg = $('#preview');
  let pm = null;
  window.addEventListener('mousemove', (e) => { if (pm) cat.cursorMove(e.clientX - pm.x, e.clientY - pm.y); pm = { x: e.clientX, y: e.clientY }; const r = svg.getBoundingClientRect(), k = r.width / 400; cat.lookAt({ x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k }); cat.touch(); });
  svg.addEventListener('mousedown', (e) => { const r = cat.headRect(); if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) cat.pet(); else cat.mouseDown(e.button === 2 ? 2 : 1); });
  window.addEventListener('mouseup', () => cat.mouseUp());
  window.addEventListener('wheel', () => cat.wheel(1), { passive: true });
  const demo = [35, 18, 38, 38, 24, 57, 17, 24, 19, 38, 32];
  let di = 0;
  setInterval(() => {
    if (S && S.nap) return;
    if (Math.random() < 0.55) {
      const code = demo[di++ % demo.length], label = KK.keyLabel(code, S.labels);
      cat.keyDown(code, label, false); setTimeout(() => cat.keyUp(code), 90);
    }
  }, 700);

  api.onSettings((s) => { S = s; renderAll(); });
  api.getSettings().then((s) => { S = s; renderAll(); });
})();
