/* Cat renderer: draws the cat, keyboard and mouse as SVG and animates them.
 * Pure drawing code: it receives events (keyDown, mouseDown, ...) and never
 * stores or transmits them. */
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const KK = (window.KK = window.KK || {});
  const VB_W = 400, VB_H = 420;
  const FONT = "Inter, 'Segoe UI', system-ui, -apple-system, Roboto, 'Helvetica Neue', Arial, sans-serif";

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  function h(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function lum(hex) {
    const n = parseInt(hex.slice(1), 16);
    return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  }
  function shade(hex, f) { // f<0 darker, f>0 lighter
    const n = parseInt(hex.slice(1), 16);
    const ch = (v) => Math.round(clamp(f < 0 ? v * (1 + f) : v + (255 - v) * f, 0, 255));
    return '#' + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => ch(v).toString(16).padStart(2, '0')).join('');
  }

  /* ---------- keyboard geometry (scancodes as used by libuiohook) ---------- */
  const R = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => [a + i, 1]);
  const ROWS = [
    [[41, 1], ...R(2, 13), [14, 2]],
    [[15, 1.5], ...R(16, 27), [43, 1.5]],
    [[58, 1.75], ...R(30, 40), [28, 2.25]],
    [[42, 2.25], ...R(44, 53), [54, 2.75]],
    [[29, 1.25], [3675, 1.25], [56, 1.25], [57, 6.25], [3640, 1.25], [3676, 1.25], [93, 1.25], [3613, 1.25]]
  ];
  const KB = { backY: 347, frontY: 381, backL: 110, backR: 290, frontL: 100, frontR: 300 };
  const MOUSE = { x: 60, y: 346, r: 15 };
  const REST = { L: { x: 176, y: 338 }, R: { x: 224, y: 338 } };
  const SHOULDER = { L: { x: 170, y: 262 }, R: { x: 230, y: 262 } };
  const HEAD_C = { x: 200, y: 170 };
  const MODS = new Set([29, 3613, 42, 54, 56, 3640, 3675, 3676]);

  function xAt(y, u) {
    const t = (y - KB.backY) / (KB.frontY - KB.backY);
    return lerp(lerp(KB.backL, KB.frontL, t), lerp(KB.backR, KB.frontR, t), u);
  }

  /* ---------- shapes ---------- */
  const BODY_D = 'M140 346 C127 296 140 236 179 210 L221 210 C260 236 273 296 260 346 Z';
  const HIP = { cx: 238, cy: 314, rx: 32, ry: 34 };
  const EAR_L = 'M151 142 Q141 100 153 86 Q178 98 192 126 Z';
  const EAR_R = 'M249 142 Q259 100 247 86 Q222 98 208 126 Z';
  const EAR_L_IN = 'M159 130 Q155 106 160 98 Q173 107 182 124 Z';
  const EAR_R_IN = 'M241 130 Q245 106 240 98 Q227 107 218 124 Z';
  const HEAD = { cx: 200, cy: 168, rx: 58, ry: 48 };
  const EYES = [{ x: 180, y: 168 }, { x: 220, y: 168 }];

  class Cat {
    constructor(svg) {
      this.svg = svg;
      this.svg.setAttribute('viewBox', `0 0 ${VB_W} ${VB_H}`);
      this.svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
      this.cfg = { coat: KK.COATS[0], desk: KK.DEFAULT_DESK, showKeys: true, follow: true, sleepAfter: 45, green: false, privacy: false, nap: false };
      this.t = 0; this.last = 0; this.now = 0;
      this.lastInput = 0;
      this.caps = []; this.fx = []; this.glow = new Map(); this.keyPos = new Map(); this.held = new Set();
      this.look = null; this.eye = { x: 0, y: 0 }; this.headRot = 0;
      this.blinkAt = 2; this.blinkT = -1; this.lid = 0; this.sleepZ = 0; this.petUntil = 0; this.petFx = 0;
      this.scrollKick = 0; this.mousePress = 0;
      this.lean = 0; this.typingUntil = 0; this.gazeKey = null; this.mv = { x: 0, y: 0 }; this.mOff = { x: 0, y: 0 }; this.mouseMoveUntil = 0; this.onSound = null; this.wasSleeping = false;
      this.pawGlide = 0;
      this.arms = {
        L: { id: 'L', x: REST.L.x, y: REST.L.y, tx: REST.L.x, ty: REST.L.y, press: 0, pulse: 0, holdUntil: 0, keys: new Set(), mouse: false, lastMouse: -9 },
        R: { id: 'R', x: REST.R.x, y: REST.R.y, tx: REST.R.x, ty: REST.R.y, press: 0, pulse: 0, holdUntil: 0, keys: new Set(), mouse: false, lastMouse: -9 }
      };
      this.build();
      this._raf = (ts) => this.frame(ts);
      requestAnimationFrame(this._raf);
    }

    /* ---------- configuration ---------- */
    apply(cfg) {
      Object.assign(this.cfg, cfg);
      this.build();
    }
    get sleeping() {
      return this.cfg.nap || (this.now - this.lastInput > this.cfg.sleepAfter);
    }

    /* ---------- static drawing ---------- */
    build() {
      const svg = this.svg, c = this.cfg.coat, d = this.cfg.desk;
      svg.textContent = '';
      this.glowEls = new Map();
      const defs = h('defs', null, svg);
      const cb = h('clipPath', { id: 'kk-body' }, defs);
      h('path', { d: BODY_D }, cb); h('ellipse', HIP, cb);
      const ch = h('clipPath', { id: 'kk-head' }, defs);
      h('ellipse', HEAD, ch); h('path', { d: EAR_L }, ch); h('path', { d: EAR_R }, ch);
      EYES.forEach((e, i) => { const k = h('clipPath', { id: 'kk-eye' + i }, defs); h('circle', { cx: e.x, cy: e.y, r: 12.5 }, k); });
      const fshadow = h('filter', { id: 'kk-soft', x: '-20%', y: '-20%', width: '140%', height: '140%' }, defs);
      h('feGaussianBlur', { stdDeviation: 2 }, fshadow);

      this.bg = h('rect', { x: 0, y: 0, width: VB_W, height: VB_H, fill: '#00b140', opacity: this.cfg.green ? 1 : 0 }, svg);

      this.root = h('g', null, svg);
      const root = this.root;
      // tail
      this.tailG = h('g', null, root);
      this.tailOutline = h('path', { fill: 'none', stroke: c.outline, 'stroke-width': 18, 'stroke-linecap': 'round' }, this.tailG);
      this.tail = h('path', { fill: 'none', stroke: c.base, 'stroke-width': 15, 'stroke-linecap': 'round' }, this.tailG);
      this.tailOver = h('path', { fill: 'none', 'stroke-width': 15, 'stroke-linecap': 'butt' }, this.tailG);
      this.tailTip = h('circle', { r: 7.5 }, this.tailG);
      this.tailOver.setAttribute('stroke', 'none');
      this.tailTip.setAttribute('fill', 'none');
      if (c.pattern === 'tabby') { this.tailOver.setAttribute('stroke', c.accent); this.tailOver.setAttribute('stroke-dasharray', '5 11'); }
      if (c.pattern === 'points') { this.tailOver.setAttribute('stroke', c.accent); this.tailOver.setAttribute('stroke-dasharray', '34 400'); this.tailOver.setAttribute('stroke-dashoffset', '-62'); }

      // body
      this.bodyG = h('g', null, root);
      h('path', { d: BODY_D, fill: c.base, stroke: c.outline, 'stroke-width': 1.6 }, this.bodyG);
      h('ellipse', Object.assign({ fill: c.base, stroke: c.outline, 'stroke-width': 1.6 }, HIP), this.bodyG);
      const bp = h('g', { 'clip-path': 'url(#kk-body)' }, this.bodyG);
      h('path', { d: BODY_D, fill: c.base }, bp); h('ellipse', Object.assign({ fill: c.base }, HIP), bp);
      this.bodyPattern(bp, c);
      if (lum(c.base) < 0.25) { // soft fur lines on dark coats
        const fl = h('g', { stroke: '#ffffff', 'stroke-opacity': 0.10, 'stroke-width': 1.4, fill: 'none', 'stroke-linecap': 'round' }, this.bodyG);
        h('path', { d: 'M192 262 Q190 300 194 332' }, fl); h('path', { d: 'M208 262 Q210 300 206 332' }, fl);
        h('path', { d: 'M244 290 Q252 312 246 336' }, fl);
      }

      // head
      this.headG = h('g', null, root);
      this.headInner = h('g', null, this.headG);
      const earFill = c.pattern === 'points' ? c.accent : c.base;
      h('path', { d: EAR_L, fill: earFill, stroke: c.outline, 'stroke-width': 1.6, 'stroke-linejoin': 'round' }, this.headInner);
      h('path', { d: EAR_R, fill: earFill, stroke: c.outline, 'stroke-width': 1.6, 'stroke-linejoin': 'round' }, this.headInner);
      h('path', { d: EAR_L_IN, fill: c.pattern === 'points' ? shade(c.accent, -0.15) : c.ear }, this.headInner);
      h('path', { d: EAR_R_IN, fill: c.pattern === 'points' ? shade(c.accent, -0.15) : c.ear }, this.headInner);
      h('ellipse', Object.assign({ fill: c.base, stroke: c.outline, 'stroke-width': 1.6 }, HEAD), this.headInner);
      const hp = h('g', { 'clip-path': 'url(#kk-head)' }, this.headInner);
      this.headPattern(hp, c);
      // eyes
      this.eyeParts = EYES.map((e, i) => {
        const g = h('g', null, this.headInner);
        const ball = h('g', null, g);
        h('circle', { cx: e.x, cy: e.y, r: 12.5, fill: c.eye }, ball);
        const pupil = h('ellipse', { cx: e.x, cy: e.y, rx: 6.2, ry: 8.4, fill: '#0b0b0d' }, ball);
        const shine = h('circle', { cx: e.x - 3, cy: e.y - 4, r: 2.1, fill: '#fff', 'fill-opacity': 0.9 }, ball);
        const lidG = h('g', { 'clip-path': `url(#kk-eye${i})` }, g);
        const lid = h('rect', { x: e.x - 14, y: e.y - 42, width: 28, height: 28, fill: c.base }, lidG);
        const lineCol = lum(c.base) > 0.55 ? shade(c.base, -0.55) : c.eye;
        const arc = h('path', { fill: 'none', stroke: lineCol, 'stroke-width': 2.4, 'stroke-linecap': 'round', opacity: 0 }, g);
        return { e, g, pupil, shine, lid, arc };
      });
      // face
      const face = h('g', null, this.headInner);
      h('path', { d: 'M196 183 L204 183 L200 188 Z', fill: c.nose, stroke: c.nose, 'stroke-width': 1.5, 'stroke-linejoin': 'round' }, face);
      h('path', { d: 'M200 188 Q196 194 191 192 M200 188 Q204 194 209 192', fill: 'none', stroke: shade(c.nose, -0.25), 'stroke-width': 1.3, 'stroke-linecap': 'round', opacity: 0.8 }, face);
      const wc = lum(c.base) > 0.6 ? '#7a6f66' : '#cfd3da';
      const wh = h('g', { stroke: wc, 'stroke-width': 1.1, 'stroke-linecap': 'round', fill: 'none', opacity: 0.8 }, face);
      [[-1, 0], [1, 0]].forEach(([s]) => {
        h('path', { d: `M${200 + s * 40} 186 L${200 + s * 66} 180` }, wh);
        h('path', { d: `M${200 + s * 40} 191 L${200 + s * 68} 191` }, wh);
        h('path', { d: `M${200 + s * 40} 196 L${200 + s * 64} 202` }, wh);
      });

      // keyboard
      this.buildKeyboard(root, d, c);
      // mouse
      this.buildMouse(root, d);
      // arms
      this.armEls = {};
      ['L', 'R'].forEach((k) => {
        const g = h('g', null, root);
        const limb = h('path', { fill: 'none', stroke: c.base, 'stroke-linecap': 'round' }, g);
        const edge = h('path', { fill: 'none', stroke: c.outline, 'stroke-linecap': 'round', opacity: 0.0 }, g);
        const paw = h('circle', { r: 11.5, fill: c.paw, stroke: c.outline, 'stroke-width': 1.4 }, g);
        const toes = h('path', { fill: 'none', stroke: shade(c.paw, lum(c.paw) > 0.5 ? -0.28 : 0.25), 'stroke-width': 1.1, 'stroke-linecap': 'round', opacity: 0.8 }, g);
        this.armEls[k] = { g, limb, edge, paw, toes };
        g.insertBefore(limb, g.firstChild);
      });
      // popups and fx layers
      this.capLayer = h('g', { 'pointer-events': 'none' }, svg);
      this.fxLayer = h('g', { 'pointer-events': 'none' }, svg);
      this.caps = []; this.fx = [];
      this.render();
    }

    bodyPattern(g, c) {
      const p = c.pattern;
      if (p === 'tabby') {
        const s = h('g', { stroke: c.accent, 'stroke-width': 5, fill: 'none', 'stroke-linecap': 'round' }, g);
        [[146, 252], [143, 272], [143, 292], [146, 312]].forEach(([x, y]) => h('path', { d: `M${x} ${y} q16 5 26 1` }, s));
        [[254, 262], [258, 284], [262, 306]].forEach(([x, y]) => h('path', { d: `M${x} ${y} q-14 5 -24 0` }, s));
      } else if (p === 'patches') {
        h('ellipse', { cx: 158, cy: 306, rx: 28, ry: 34, fill: c.accent }, g);
        h('ellipse', { cx: 244, cy: 270, rx: 22, ry: 28, fill: c.accent2 }, g);
        h('ellipse', { cx: 236, cy: 330, rx: 24, ry: 20, fill: c.accent }, g);
      } else if (p === 'tuxedo') {
        h('ellipse', { cx: 200, cy: 280, rx: 28, ry: 58, fill: c.accent }, g);
      }
    }
    headPattern(g, c) {
      const p = c.pattern;
      if (p === 'tabby') {
        const s = h('g', { stroke: c.accent, 'stroke-width': 3.6, fill: 'none', 'stroke-linecap': 'round' }, g);
        h('path', { d: 'M200 124 v16' }, s); h('path', { d: 'M190 126 q-1 8 -2 13' }, s); h('path', { d: 'M210 126 q1 8 2 13' }, s);
        h('path', { d: 'M148 176 q10 2 17 -2' }, s); h('path', { d: 'M252 176 q-10 2 -17 -2' }, s);
      } else if (p === 'patches') {
        h('ellipse', { cx: 168, cy: 146, rx: 30, ry: 30, fill: c.accent }, g);
        h('ellipse', { cx: 236, cy: 140, rx: 22, ry: 24, fill: c.accent2 }, g);
        h('path', { d: EAR_R, fill: c.accent }, g);
        h('ellipse', { cx: 200, cy: 190, rx: 17, ry: 13, fill: shade(c.base, 0.1), opacity: lum(c.base) > 0.6 ? 0 : 0 }, g);
      } else if (p === 'tuxedo') {
        h('ellipse', { cx: 200, cy: 192, rx: 20, ry: 15, fill: c.accent }, g);
        h('path', { d: 'M200 126 L190 160 L210 160 Z', fill: c.accent, opacity: 0.9 }, g);
      } else if (p === 'points') {
        h('ellipse', { cx: 200, cy: 188, rx: 28, ry: 22, fill: c.accent, opacity: 0.55 }, g);
      }
    }

    buildKeyboard(parent, d, c) {
      const g = h('g', null, parent);
      const caseP = `M${KB.backL - 8} ${KB.backY - 8} L${KB.backR + 8} ${KB.backY - 8} L${KB.frontR + 14} ${KB.frontY + 6} L${KB.frontL - 14} ${KB.frontY + 6} Z`;
      h('path', { d: `M${KB.frontL - 14} ${KB.frontY + 4} L${KB.frontR + 14} ${KB.frontY + 4} L${KB.frontR + 14} ${KB.frontY + 12} L${KB.frontL - 14} ${KB.frontY + 12} Z`, fill: shade(d.caseColor, -0.35), stroke: shade(d.caseColor, -0.35), 'stroke-width': 4, 'stroke-linejoin': 'round' }, g);
      h('path', { d: caseP, fill: d.caseColor, stroke: d.caseColor, 'stroke-width': 4, 'stroke-linejoin': 'round' }, g);
      const rh = (KB.frontY - KB.backY) / ROWS.length;
      this.keyPos.clear();
      ROWS.forEach((row, r) => {
        const y0 = KB.backY + r * rh + 0.7, y1 = KB.backY + (r + 1) * rh - 0.7;
        let cum = 0;
        row.forEach(([code, w]) => {
          const u0 = (cum + 0.05) / 15, u1 = (cum + w - 0.05) / 15; cum += w;
          const pts = [[xAt(y0, u0), y0], [xAt(y0, u1), y0], [xAt(y1, u1), y1], [xAt(y1, u0), y1]];
          const accent = code === 58 || code === 3613;
          const mod = MODS.has(code) || code === 14 || code === 28 || code === 15 || code === 41 || code === 93;
          const fill = accent ? d.accentColor : (mod ? d.modColor : d.keyColor);
          h('polygon', { points: pts.map((p) => p.join(',')).join(' '), fill }, g);
          const cx = pts.reduce((a, p) => a + p[0], 0) / 4, cy = (y0 + y1) / 2;
          if (w === 1) h('circle', { cx, cy, r: 0.8, fill: shade(d.keyColor, -0.55), opacity: 0.8 }, g);
          this.keyPos.set(code, { x: cx, y: cy });
          const gl = h('polygon', { points: pts.map((p) => p.join(',')).join(' '), fill: '#b9e84a', opacity: 0 }, g);
          this.glowEls.set(code, gl);
        });
      });
    }

    buildMouse(parent, d) {
      const g = h('g', null, parent);
      this.mouseG = g;
      h('circle', { cx: MOUSE.x, cy: MOUSE.y, r: MOUSE.r, fill: d.mouseColor, stroke: shade(d.caseColor, 0.1), 'stroke-width': 2 }, g);
      this.mouseWheel = h('rect', { x: MOUSE.x - 1.6, y: MOUSE.y - 8, width: 3.2, height: 9, rx: 1.6, fill: d.accentColor, transform: `rotate(18 ${MOUSE.x} ${MOUSE.y})` }, g);
      this.mouseBtnL = h('path', { d: `M${MOUSE.x - MOUSE.r + 2} ${MOUSE.y - 3} A${MOUSE.r - 2} ${MOUSE.r - 2} 0 0 1 ${MOUSE.x} ${MOUSE.y - MOUSE.r + 2} L${MOUSE.x} ${MOUSE.y - 3} Z`, fill: d.accentColor, opacity: 0 }, g);
    }

    /* ---------- events ---------- */
    touch() { this.lastInput = this.now; }
    labelFor() { return null; }

    pickArm(x) {
      const L = this.arms.L, R = this.arms.R;
      const leftFree = !L.mouse && this.now - L.lastMouse > 0.7;
      if (leftFree && (x < 190 || R.keys.size > 0)) return L;
      return R;
    }
    keyDown(code, label, repeat) {
      if (this.cfg.nap) return;
      this.touch();
      let pos = this.keyPos.get(code);
      if (!pos) { const all = [...this.keyPos.values()]; pos = all[(Math.random() * all.length) | 0]; }
      this.pressAt(pos, code, label, repeat);
    }
    tap() { // anonymous key press (private mode): no key identity is ever used
      if (this.cfg.nap) return;
      this.touch();
      const all = [...this.keyPos.entries()]; const [code, pos] = all[(Math.random() * all.length) | 0];
      this.pressAt(pos, code, null, false, true);
    }
    pressAt(pos, code, label, repeat, anon) {
      const arm = this.pickArm(pos.x);
      arm.tx = pos.x; arm.ty = pos.y; arm.holdUntil = this.now + 0.11; arm.pulse = 1;
      this.typingUntil = this.now + 0.9; this.gazeKey = pos;
      if (!repeat && this.onSound) this.onSound('key', anon ? 0 : code);
      if (!anon) arm.keys.add(code); this.held.add(code);
      this.glow.set(code, 1);
      if (!repeat && label && this.cfg.showKeys && !this.cfg.privacy) this.pushCap(label);
    }
    keyUp(code) {
      this.held.delete(code);
      this.arms.L.keys.delete(code); this.arms.R.keys.delete(code);
    }
    mouseDown(btn) {
      if (this.cfg.nap) return;
      this.touch();
      const a = this.arms.L; a.mouse = true; a.lastMouse = this.now; a.holdUntil = this.now + 0.12; a.pulse = 1;
      a.tx = MOUSE.x + this.mOff.x + (btn === 2 ? 4 : -2); a.ty = MOUSE.y + this.mOff.y - 1;
      this.mousePress = btn === 2 ? 2 : 1;
      if (this.onSound) this.onSound('click', btn);
    }
    mouseUp() { const a = this.arms.L; const was = a.mouse; a.mouse = false; a.lastMouse = this.now; this.mousePress = 0; if (was && this.onSound) this.onSound('clickUp'); }
    cursorMove(dx, dy) { // the cat slides the mouse around its desk
      if (this.cfg.nap || this.sleeping && Math.abs(dx) + Math.abs(dy) < 2) return;
      this.touch(); this.mv.x += dx; this.mv.y += dy;
      const a = this.arms.L;
      if (!a.mouse) { a.lastMouse = this.now; a.holdUntil = this.now + 0.3; }
      this.mouseMoveUntil = this.now + 0.3;
    }
    wheel(dir) {
      if (this.cfg.nap) return;
      this.touch();
      const a = this.arms.L; a.lastMouse = this.now; a.holdUntil = this.now + 0.35; a.tx = MOUSE.x + this.mOff.x; a.ty = MOUSE.y + this.mOff.y - 3;
      if (this.onSound) this.onSound('scroll');
      this.scrollKick = clamp(this.scrollKick + 1, 0, 3);
      this.fx.push({ k: 'paw', x: 286 + Math.random() * 40, y: 176 + Math.random() * 30, dy: dir * 46, born: this.now, life: 0.9, el: null });
    }
    lookAt(p) { this.look = p; }
    pet() {
      if (this.cfg.nap) return;
      this.touch(); this.petUntil = this.now + 1.5; this.petFx = 0;
      if (this.onSound) this.onSound('purr');
    }
    pushCap(label) {
      const el = h('g', null, this.capLayer);
      const w = Math.max(24, 11 + [...label].length * 8.2);
      h('rect', { x: 0, y: 0, width: w, height: 22, rx: 6, fill: '#ffffff', stroke: '#26262a', 'stroke-width': 1.4 }, el);
      h('rect', { x: 2, y: 22, width: w - 4, height: 2.5, rx: 1.2, fill: '#26262a', opacity: 0.25 }, el);
      const t = h('text', { x: w / 2, y: 15.2, 'text-anchor': 'middle', 'font-size': 12.5, 'font-weight': 700, fill: '#1c1c1f', 'font-family': FONT }, el);
      t.textContent = label;
      this.caps.unshift({ el, w, born: this.now });
      while (this.caps.length > 5) { this.capLayer.removeChild(this.caps.pop().el); }
    }
    headRect() { return this.headG.getBoundingClientRect(); }

    /* ---------- animation ---------- */
    frame(ts) {
      const dt = this.last ? Math.min(0.05, (ts - this.last) / 1000) : 0.016; this.last = ts;
      this.now += dt; this.t += dt;
      this.update(dt); this.render();
      requestAnimationFrame(this._raf);
    }

    update(dt) {
      const now = this.now, k = (s) => 1 - Math.exp(-dt * s);
      const sleeping = this.sleeping, petting = now < this.petUntil;
      // arms
      for (const key of ['L', 'R']) {
        const a = this.arms[key];
        const active = a.keys.size > 0 || a.mouse || now < a.holdUntil;
        const tx = active ? a.tx : REST[key].x, ty = active ? a.ty : REST[key].y;
        const sp = active ? 26 : 12;
        a.x += (tx - a.x) * k(sp); a.y += (ty - a.y) * k(sp);
        a.press += ((active && Math.hypot(a.x - tx, a.y - ty) < 6 ? 1 : 0) - a.press) * k(30);
        a.pulse = Math.max(0, a.pulse - dt * 7);
      }
      // glow
      for (const [code, v] of this.glow) {
        const nv = this.held.has(code) ? Math.max(v, 0.9) : v - dt * 2.6;
        if (nv <= 0) { this.glow.delete(code); const g = this.glowEls.get(code); if (g) g.setAttribute('opacity', 0); } else this.glow.set(code, nv);
      }
      // mouse sliding on the desk: offset follows recent cursor motion and glides back when idle
      this.mv.x *= Math.exp(-dt * 5); this.mv.y *= Math.exp(-dt * 5);
      const mtx = clamp(this.mv.x * 0.22, -12, 12), mty = clamp(this.mv.y * 0.16, -7, 7);
      this.mOff.x += (mtx - this.mOff.x) * k(14); this.mOff.y += (mty - this.mOff.y) * k(14);
      const la = this.arms.L;
      if ((la.mouse || now < this.mouseMoveUntil) && !(la.keys.size)) { la.tx = MOUSE.x + this.mOff.x + (la.mouse ? -2 : 0); la.ty = MOUSE.y + this.mOff.y - 1; }
      // leaning over the keyboard while typing
      const typing = now < this.typingUntil && !sleeping && !this.cfg.privacy ? 1 : (now < this.typingUntil && !sleeping ? 0.7 : 0);
      this.lean += (typing - this.lean) * k(typing > this.lean ? 12 : 3.5);
      // eyes / head look
      let tx = 0, ty = 0, rot = 0;
      if (this.look && this.cfg.follow && !sleeping && !this.cfg.privacy && !petting) {
        const dx = this.look.x - HEAD_C.x, dy = this.look.y - HEAD_C.y, d = Math.hypot(dx, dy) || 1;
        const m = Math.min(1, d / 160);
        tx = (dx / d) * m; ty = (dy / d) * m; rot = clamp(dx / 260, -1, 1) * 6;
      }
      if (this.lean > 0.02 && this.gazeKey) { // stare at the key being pressed
        const gx = (this.gazeKey.x - HEAD_C.x) / 120, gy = 1.0;
        tx = lerp(tx, clamp(gx, -0.9, 0.9), this.lean); ty = lerp(ty, gy, this.lean);
        rot = lerp(rot, clamp((this.gazeKey.x - HEAD_C.x) / 70, -1, 1) * 5, this.lean);
      }
      this.eye.x += (tx - this.eye.x) * k(16); this.eye.y += (ty - this.eye.y) * k(16);
      this.headRot += (rot - this.headRot) * k(8);
      // lids
      let lidT = 0;
      if (sleeping || this.cfg.privacy || petting) lidT = 1;
      else {
        if (this.blinkT < 0 && now > this.blinkAt) { this.blinkT = 0; }
        if (this.blinkT >= 0) { this.blinkT += dt; lidT = Math.sin(clamp(this.blinkT / 0.16, 0, 1) * Math.PI); if (this.blinkT > 0.16) { this.blinkT = -1; this.blinkAt = now + 2.5 + Math.random() * 4; } }
      }
      this.lid += (lidT - this.lid) * k(lidT === 1 ? 14 : 30);
      // fx
      if (sleeping && !this.cfg.privacy) { this.sleepZ -= dt; if (this.sleepZ <= 0) { this.sleepZ = 1.5; this.fx.push({ k: 'z', x: 254, y: 120, born: now, life: 2.4, el: null, s: 1 }); } }
      if (petting) { this.petFx -= dt; if (this.petFx <= 0) { this.petFx = 0.22; this.fx.push({ k: 'heart', x: 186 + Math.random() * 30, y: 98, vx: (Math.random() - 0.5) * 24, born: now, life: 1.3, el: null }); } }
      this.scrollKick = Math.max(0, this.scrollKick - dt * 5);
      this.wasSleeping = sleeping;
    }

    armPath(key) {
      const a = this.arms[key], s = SHOULDER[key];
      const ex = a.x, ey = a.y + a.press * 3 + a.pulse * 3.5;
      const dist = Math.hypot(ex - s.x, ey - s.y);
      const bulge = (key === 'L' ? -1 : 1) * Math.min(14, dist * 0.08);
      const cx = lerp(s.x, ex, 0.35) + bulge, cy = lerp(s.y, ey, 0.55);
      return { d: `M${s.x} ${s.y} Q${cx} ${cy} ${ex} ${ey}`, ex, ey, w: clamp(23 - Math.max(0, dist - 80) * 0.075, 13, 23) };
    }

    render() {
      const now = this.now, c = this.cfg.coat;
      const sleeping = this.sleeping, petting = now < this.petUntil;
      // breathing
      const br = Math.sin(this.t * (sleeping ? 1.3 : 2.2)) * (sleeping ? 1.6 : 0.9);
      // tail
      const sw = Math.sin(this.t * (sleeping ? 0.9 : 1.7)), sw2 = Math.sin(this.t * (sleeping ? 0.9 : 1.7) - 0.9);
      const lift = sleeping ? 0.35 : 1;
      const tipX = 318 + sw * 9 * lift, tipY = 262 - 6 * lift + sw2 * 4;
      const td = `M250 336 C286 342 ${300 + sw2 * 5} ${300 - 10 * lift} ${tipX} ${tipY}`;
      this.tail.setAttribute('d', td); this.tailOutline.setAttribute('d', td); this.tailOver.setAttribute('d', td);
      if (c.pattern === 'points') { this.tail.setAttribute('stroke', c.base); }
      // head
      const nod = petting ? Math.sin(now * 9) * 2 - 2 : 0;
      const sleepDrop = sleeping ? 9 : 0, sleepTilt = sleeping ? 7 : (petting ? -5 : 0);
      this._hd = this._hd === undefined ? sleepDrop : this._hd + (sleepDrop - this._hd) * 0.08;
      this._ht = this._ht === undefined ? sleepTilt : this._ht + (sleepTilt - this._ht) * 0.08;
      this.headG.setAttribute('transform', `translate(0 ${(br * 0.5 + this._hd + nod + this.lean * 15).toFixed(2)}) rotate(${(this.headRot + this._ht).toFixed(2)} 200 214) translate(200 200) scale(${(1 + this.lean * 0.035).toFixed(3)}) translate(-200 -200)`);
      this.bodyG.setAttribute('transform', `translate(200 346) rotate(${(this.lean * (this.gazeKey ? clamp((this.gazeKey.x - 200) / 90, -1, 1) * 2 : 0)).toFixed(2)}) scale(${(1 + this.lean * 0.02).toFixed(4)} ${(1 - this.lean * 0.035 + br * 0.004).toFixed(4)}) translate(-200 -346)`);
      // eyes
      const open = 1 - this.lid;
      this.eyeParts.forEach((p) => {
        p.pupil.setAttribute('cx', p.e.x + this.eye.x * 5.2); p.pupil.setAttribute('cy', p.e.y + this.eye.y * 4.6);
        p.shine.setAttribute('cx', p.e.x - 3 + this.eye.x * 3.5); p.shine.setAttribute('cy', p.e.y - 4 + this.eye.y * 3);
        p.lid.setAttribute('y', p.e.y - 42 + this.lid * 28);
        const arcOp = clamp((this.lid - 0.7) / 0.3, 0, 1);
        p.arc.setAttribute('opacity', arcOp);
        const sq = 1 - this.lean * 0.32; p.g.setAttribute('transform', `translate(${p.e.x} ${p.e.y}) scale(1 ${sq.toFixed(3)}) translate(${-p.e.x} ${-p.e.y})`);
        const x = p.e.x, y = p.e.y + 1;
        p.arc.setAttribute('d', petting ? `M${x - 8} ${y + 3} Q${x} ${y - 7} ${x + 8} ${y + 3}` : `M${x - 8} ${y - 1} Q${x} ${y + 5} ${x + 8} ${y - 1}`);
        const sc = 1 + (this.cfg.privacy ? 0 : 0) + 0 * open;
        void sc;
      });
      // glow
      for (const [code, v] of this.glow) { const g = this.glowEls.get(code); if (g) g.setAttribute('opacity', (v * 0.85).toFixed(3)); }
      // mouse wheel + buttons
      const wob = this.scrollKick > 0 ? Math.sin(now * 40) * 1.6 : 0;
      this.mouseWheel.setAttribute('transform', `rotate(18 ${MOUSE.x} ${MOUSE.y}) translate(0 ${wob})`);
      this.mouseBtnL.setAttribute('opacity', this.mousePress === 1 ? 0.9 : 0);
      this.mouseG.setAttribute('transform', `translate(${this.mOff.x.toFixed(2)} ${this.mOff.y.toFixed(2)}) rotate(${(this.mOff.x * 0.9).toFixed(1)} ${MOUSE.x} ${MOUSE.y})` + (this.mousePress ? ` translate(${MOUSE.x} ${MOUSE.y}) scale(0.94) translate(${-MOUSE.x} ${-MOUSE.y})` : ''));
      // arms
      for (const key of ['L', 'R']) {
        const p = this.armPath(key), e = this.armEls[key];
        e.limb.setAttribute('d', p.d); e.limb.setAttribute('stroke-width', p.w);
        e.paw.setAttribute('cx', p.ex); e.paw.setAttribute('cy', p.ey); e.paw.setAttribute('r', clamp(p.w / 2 + 0.5, 7.5, 12));
        const tx = p.ex, ty = p.ey;
        e.toes.setAttribute('d', `M${tx - 3.2} ${ty + 1.5} v4 M${tx} ${ty + 1.5} v5 M${tx + 3.2} ${ty + 1.5} v4`);
      }
      // keycap popups
      let x = 218;
      for (let i = 0; i < this.caps.length; i++) {
        const cp = this.caps[i], age = now - cp.born;
        if (x + cp.w > 394) { this.capLayer.removeChild(cp.el); this.caps.splice(i, 1); i--; continue; } // no room: drop the oldest
        const op = clamp(1 - (age - 1.0) / 0.6, 0, 1);
        const pop = age < 0.12 ? 0.7 + (age / 0.12) * 0.3 : 1;
        const y = 312 - Math.min(age, 0.3) * 18 - (age > 1 ? (age - 1) * 14 : 0);
        cp.el.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${pop})`);
        cp.el.setAttribute('opacity', op.toFixed(3));
        x += cp.w + 4;
        if (age > 1.6) { this.capLayer.removeChild(cp.el); this.caps.splice(i, 1); i--; }
      }
      // fx
      for (let i = 0; i < this.fx.length; i++) {
        const f = this.fx[i], age = now - f.born, u = age / f.life;
        if (u >= 1) { if (f.el) this.fxLayer.removeChild(f.el); this.fx.splice(i, 1); i--; continue; }
        if (!f.el) f.el = this.makeFx(f);
        const op = u < 0.15 ? u / 0.15 : 1 - Math.max(0, (u - 0.6) / 0.4);
        let tx = f.x, ty = f.y;
        if (f.k === 'z') { tx += u * 22 + Math.sin(u * 7) * 3; ty -= u * 46; }
        else if (f.k === 'heart') { tx += f.vx * u; ty -= u * 50; }
        else if (f.k === 'paw') { ty += f.dy * u; }
        const sc = f.k === 'z' ? 0.7 + u * 0.7 : 1;
        f.el.setAttribute('transform', `translate(${tx.toFixed(1)} ${ty.toFixed(1)}) scale(${sc.toFixed(2)})`);
        f.el.setAttribute('opacity', clamp(op, 0, 1).toFixed(3));
      }
    }

    makeFx(f) {
      const g = h('g', null, this.fxLayer);
      if (f.k === 'z') {
        const t = h('text', { 'font-size': 20, 'font-weight': 800, 'font-family': FONT, fill: '#ffffff', stroke: '#1b1b1f', 'stroke-width': 3.2, 'paint-order': 'stroke', 'stroke-linejoin': 'round' }, g); t.textContent = 'Z';
      } else if (f.k === 'heart') {
        h('path', { d: 'M0 4 C-9 -3 -6 -11 0 -6 C6 -11 9 -3 0 4 Z', fill: '#ff6f8b', stroke: '#fff', 'stroke-width': 1.4, 'stroke-linejoin': 'round' }, g);
      } else if (f.k === 'paw') {
        const st = { fill: '#ffffff', stroke: '#26262a', 'stroke-width': 1.3 };
        h('ellipse', Object.assign({ cx: 0, cy: 3, rx: 5.5, ry: 4.5 }, st), g);
        [[-6, -3.5], [-2.2, -7], [2.2, -7], [6, -3.5]].forEach(([x, y]) => h('ellipse', Object.assign({ cx: x, cy: y, rx: 2.2, ry: 2.8 }, st), g));
      }
      return g;
    }
  }

  KK.Cat = Cat;
  KK.MODS = MODS;
})();
