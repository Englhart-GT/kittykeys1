/* Coats (окрасы) and default desk colours. Pure data, no logic. */
(function () {
  'use strict';
  const KK = (window.KK = window.KK || {});

  // pattern: solid | tabby | patches | tuxedo | points
  KK.COATS = [
    { id: 'pepper',   name: { en: 'Pepper',        ru: 'Перчик' },     pattern: 'solid',   base: '#121214', accent: '#121214', accent2: '#121214', paw: '#1b1b1e', eye: '#bfe44a', ear: '#2d2d31', nose: '#3a3a3f', outline: '#121214' },
    { id: 'orange',   name: { en: 'Orange tabby',  ru: 'Рыжий табби' }, pattern: 'tabby',   base: '#f0a43c', accent: '#d57f27', accent2: '#d57f27', paw: '#f8dcae', eye: '#7cc04a', ear: '#f4b9a0', nose: '#d98a80', outline: '#d98f2e' },
    { id: 'tortie',   name: { en: 'Tortie',        ru: 'Черепаховый' }, pattern: 'patches', base: '#2a2321', accent: '#d9792b', accent2: '#f0e3c6', paw: '#2a2321', eye: '#f5a623', ear: '#c98c7f', nose: '#8a5a55', outline: '#2a2321' },
    { id: 'luna',     name: { en: 'Luna',          ru: 'Луна' },        pattern: 'solid',   base: '#9ea8ba', accent: '#8b95a8', accent2: '#8b95a8', paw: '#b3bccb', eye: '#6fb8e6', ear: '#e9a7b4', nose: '#d48e9a', outline: '#8993a6' },
    { id: 'mochi',    name: { en: 'Mochi',         ru: 'Мочи' },        pattern: 'solid',   base: '#f6f1e8', accent: '#e9e0d2', accent2: '#e9e0d2', paw: '#fbf8f2', eye: '#5aa4e8', ear: '#f2b6c0', nose: '#e59aa6', outline: '#cdc2b2' },
    { id: 'calico',   name: { en: 'Calico',        ru: 'Калико' },      pattern: 'patches', base: '#f6f1e8', accent: '#e6892f', accent2: '#2b2523', paw: '#fbf8f2', eye: '#7cc04a', ear: '#f2b6c0', nose: '#e59aa6', outline: '#cdc2b2' },
    { id: 'siamese',  name: { en: 'Siamese',       ru: 'Сиамский' },    pattern: 'points',  base: '#efe2cc', accent: '#6d5545', accent2: '#6d5545', paw: '#6d5545', eye: '#5aa4e8', ear: '#6d5545', nose: '#4a3a30', outline: '#cdbb9f' },
    { id: 'tuxedo',   name: { en: 'Tuxedo',        ru: 'Смокинг' },     pattern: 'tuxedo',  base: '#151517', accent: '#f6f1e8', accent2: '#f6f1e8', paw: '#f6f1e8', eye: '#d9e24a', ear: '#e9a7b4', nose: '#e59aa6', outline: '#151517' },
    { id: 'silver',   name: { en: 'Silver tabby',  ru: 'Серебристый табби' }, pattern: 'tabby', base: '#bcc0c8', accent: '#6e7480', accent2: '#6e7480', paw: '#cfd3da', eye: '#8cc84b', ear: '#e9a7b4', nose: '#d48e9a', outline: '#8d93a0' },
    { id: 'ginger',   name: { en: 'Ginger & white', ru: 'Рыжий с белым' }, pattern: 'tuxedo', base: '#ee9d3a', accent: '#faf5ea', accent2: '#faf5ea', paw: '#faf5ea', eye: '#6fb04a', ear: '#f4b9a0', nose: '#e59aa6', outline: '#d98f2e' },
    { id: 'chocolate',name: { en: 'Chocolate',     ru: 'Шоколадный' },  pattern: 'solid',   base: '#5b3b30', accent: '#4a2f26', accent2: '#4a2f26', paw: '#6b473a', eye: '#e3a63a', ear: '#b9827a', nose: '#8d5a52', outline: '#4a2f26' },
    { id: 'blue',     name: { en: 'Russian blue',  ru: 'Русская голубая' }, pattern: 'solid', base: '#6e7f96', accent: '#5f6f86', accent2: '#5f6f86', paw: '#7d8da3', eye: '#8fd14f', ear: '#a995a3', nose: '#6a5f6e', outline: '#5f6f86' },
    { id: 'cream',    name: { en: 'Cream',         ru: 'Кремовый' },    pattern: 'solid',   base: '#f2d9b0', accent: '#e6c593', accent2: '#e6c593', paw: '#f7e6c8', eye: '#c99635', ear: '#f2b6a6', nose: '#e0998f', outline: '#d9bb8b' },
    { id: 'smoke',    name: { en: 'Smoke',         ru: 'Дымчатый' },    pattern: 'solid',   base: '#3d414c', accent: '#30333c', accent2: '#30333c', paw: '#464b57', eye: '#f2d23c', ear: '#7b6a75', nose: '#5a4f57', outline: '#30333c' },
    { id: 'cinnamon', name: { en: 'Cinnamon tabby', ru: 'Коричный табби' }, pattern: 'tabby', base: '#b8683b', accent: '#7c3f22', accent2: '#7c3f22', paw: '#c98458', eye: '#d6a83a', ear: '#d99a80', nose: '#a8625a', outline: '#8f4f2b' }
  ];

  KK.PATTERNS = ['solid', 'tabby', 'patches', 'tuxedo', 'points'];

  KK.DEFAULT_DESK = {
    caseColor: '#2b2b2d',
    keyColor: '#f7f5ee',
    modColor: '#dcd8ca',
    accentColor: '#f5a23c',
    mouseColor: '#fbfaf5'
  };
})();
