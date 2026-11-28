/* Scancode -> label tables (EN / RU). Pure lookup, nothing is stored. */
(function () {
  'use strict';
  const KK = (window.KK = window.KK || {});
  const EN = {
    41: '`', 2: '1', 3: '2', 4: '3', 5: '4', 6: '5', 7: '6', 8: '7', 9: '8', 10: '9', 11: '0', 12: '-', 13: '=',
    16: 'Q', 17: 'W', 18: 'E', 19: 'R', 20: 'T', 21: 'Y', 22: 'U', 23: 'I', 24: 'O', 25: 'P', 26: '[', 27: ']', 43: '\\',
    30: 'A', 31: 'S', 32: 'D', 33: 'F', 34: 'G', 35: 'H', 36: 'J', 37: 'K', 38: 'L', 39: ';', 40: "'",
    44: 'Z', 45: 'X', 46: 'C', 47: 'V', 48: 'B', 49: 'N', 50: 'M', 51: ',', 52: '.', 53: '/'
  };
  const RU = Object.assign({}, EN, {
    41: 'Ё', 16: 'Й', 17: 'Ц', 18: 'У', 19: 'К', 20: 'Е', 21: 'Н', 22: 'Г', 23: 'Ш', 24: 'Щ', 25: 'З', 26: 'Х', 27: 'Ъ',
    30: 'Ф', 31: 'Ы', 32: 'В', 33: 'А', 34: 'П', 35: 'Р', 36: 'О', 37: 'Л', 38: 'Д', 39: 'Ж', 40: 'Э',
    44: 'Я', 45: 'Ч', 46: 'С', 47: 'М', 48: 'И', 49: 'Т', 50: 'Ь', 51: 'Б', 52: 'Ю', 53: '.'
  });
  const SPECIAL = {
    1: 'Esc', 14: '⌫', 15: 'Tab', 28: '⏎', 57: 'space', 58: '⇪', 42: '⇧', 54: '⇧',
    29: 'Ctrl', 3613: 'Ctrl', 56: 'Alt', 3640: 'Alt', 3675: '⌘', 3676: '⌘',
    57416: '↑', 57419: '←', 57421: '→', 57424: '↓', 57427: 'Del', 57415: 'Home', 57423: 'End', 57417: 'PgUp', 57425: 'PgDn', 57426: 'Ins',
    59: 'F1', 60: 'F2', 61: 'F3', 62: 'F4', 63: 'F5', 64: 'F6', 65: 'F7', 66: 'F8', 67: 'F9', 68: 'F10', 87: 'F11', 88: 'F12',
    55: '*', 74: '-', 78: '+', 83: '.', 3637: '/', 3612: '⏎'
  };
  const NUMPAD = { 82: '0', 79: '1', 80: '2', 81: '3', 75: '4', 76: '5', 77: '6', 71: '7', 72: '8', 73: '9' };
  const MODKEYS = new Set([29, 3613, 42, 54, 56, 3640, 3675, 3676]);

  KK.keyLabel = function (code, lang) {
    if (SPECIAL[code]) return SPECIAL[code];
    if (NUMPAD[code]) return NUMPAD[code];
    const t = lang === 'ru' ? RU : EN;
    return t[code] || null;
  };
  KK.isModifier = (code) => MODKEYS.has(code);
  KK.comboLabel = function (code, mods, lang) {
    const base = KK.keyLabel(code, lang);
    if (!base) return null;
    if (KK.isModifier(code)) return base;
    const parts = [];
    if (mods.ctrl) parts.push('Ctrl');
    if (mods.alt) parts.push('Alt');
    if (mods.meta) parts.push('⌘');
    if (parts.length) { parts.push(base); return parts.join('+'); }
    return base;
  };
})();
