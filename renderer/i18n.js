/* Interface strings: Русский / English */
(function () {
  'use strict';
  const KK = (window.KK = window.KK || {});
  KK.I18N = {
    en: {
      title: 'KittyKeys', tagline: 'A tiny cat that types with you, right on your desktop',
      language: 'Language', coat: '15 coats to choose from', myCoats: 'Or design your own', myCoatsHint: 'save as many as you like',
      newCoat: '+ New coat', edit: 'Edit', del: 'Delete', save: 'Save coat', cancel: 'Cancel', coatName: 'Name', myCoatDefault: 'My cat',
      cBase: 'Fur', cAccent: 'Markings', cAccent2: 'Markings 2', cPaw: 'Paws', cEye: 'Eyes', cEar: 'Inner ears', pattern: 'Pattern',
      pat: { solid: 'Solid', tabby: 'Tabby stripes', patches: 'Patches', tuxedo: 'Tuxedo / bib', points: 'Points (Siamese)' },
      desk: 'Make the desk yours', deskHint: 'keyboard, keys & mouse colours',
      kCase: 'Keyboard', kKeys: 'Keys', kMods: 'Modifier keys', kAccent: 'Accent keys', kMouse: 'Mouse',
      size: 'Big, small, or mini', big: 'Big', small: 'Small', mini: 'Mini', scale: 'Exact size', sizeHint: 'Tip: Ctrl+mouse wheel over the cat, or drag the round handle at its corner.',
      sound: 'Sounds (soft key clicks, mouse, purr)', volume: 'Volume',
      behavior: 'Behaviour', showKeys: 'Show pressed keys', follow: 'Watch the cursor', sleepAfter: 'Nap after idle (sec)',
      labels: 'Key labels', labelsEn: 'English (QWERTY)', labelsRu: 'Русские (ЙЦУКЕН)',
      privacy: 'Private mode (eyes closed, keys hidden)', privacyHint: 'Hotkey: Ctrl+Alt+P. Use it while typing passwords.',
      green: 'Green screen for your stream', nap: 'Let it nap', autostart: 'Launch at login',
      reposition: 'Move the cat…', moveHint: 'Drag me!', moveDone: 'Done',
      safeTitle: 'Private by design',
      safe: 'Everything stays on this computer. Key presses are only drawn on screen: they are never saved to a file and never sent anywhere. The app has no network code at all.',
      quit: 'Quit', hotkeys: 'Hotkeys: Ctrl+Alt+P — private mode · Ctrl+Alt+K — switch key labels EN/RU · Right-click the cat — quick menu · Drag the cat anywhere',
      menu: { settings: 'Settings…', privacy: 'Private mode (Ctrl+Alt+P)', nap: 'Let it nap', green: 'Green screen', move: 'Move the cat…', show: 'Show cat', labels: 'Key labels: EN / RU (Ctrl+Alt+K)', language: 'Language', quit: 'Quit' }
    },
    ru: {
      title: 'Котик-печатник', tagline: 'Крошечный кот, который печатает вместе с вами — прямо на рабочем столе',
      language: 'Язык', coat: '15 окрасов на выбор', myCoats: 'Или создайте свой', myCoatsHint: 'сохраняйте сколько угодно',
      newCoat: '+ Новый окрас', edit: 'Изменить', del: 'Удалить', save: 'Сохранить окрас', cancel: 'Отмена', coatName: 'Имя', myCoatDefault: 'Мой кот',
      cBase: 'Шерсть', cAccent: 'Отметины', cAccent2: 'Отметины 2', cPaw: 'Лапы', cEye: 'Глаза', cEar: 'Уши внутри', pattern: 'Узор',
      pat: { solid: 'Однотонный', tabby: 'Табби (полоски)', patches: 'Пятна', tuxedo: 'Смокинг / манишка', points: 'Колор-пойнт (сиам)' },
      desk: 'Обустройте стол', deskHint: 'цвета клавиатуры, клавиш и мыши',
      kCase: 'Клавиатура', kKeys: 'Клавиши', kMods: 'Служебные клавиши', kAccent: 'Акцентные клавиши', kMouse: 'Мышь',
      size: 'Большой, малый или мини', big: 'Большой', small: 'Малый', mini: 'Мини', scale: 'Точный размер', sizeHint: 'Подсказка: Ctrl + колесо мыши над котом или круглая ручка в его углу.',
      sound: 'Звуки (мягкие щелчки клавиш, мышь, мурлыканье)', volume: 'Громкость',
      behavior: 'Поведение', showKeys: 'Показывать нажатые клавиши', follow: 'Следить за курсором', sleepAfter: 'Засыпать после простоя (сек)',
      labels: 'Подписи клавиш', labelsEn: 'English (QWERTY)', labelsRu: 'Русские (ЙЦУКЕН)',
      privacy: 'Приватный режим (глаза закрыты, клавиши скрыты)', privacyHint: 'Горячая клавиша: Ctrl+Alt+P. Включайте при вводе паролей.',
      green: 'Зелёный экран для стрима', nap: 'Пусть поспит', autostart: 'Запускать при входе в систему',
      reposition: 'Переместить кота…', moveHint: 'Перетащи меня!', moveDone: 'Готово',
      safeTitle: 'Приватность по умолчанию',
      safe: 'Всё остаётся на этом компьютере. Нажатия только рисуются на экране: они нигде не сохраняются и никуда не отправляются. В приложении вообще нет сетевого кода.',
      quit: 'Выйти', hotkeys: 'Горячие клавиши: Ctrl+Alt+P — приватный режим · Ctrl+Alt+K — подписи клавиш EN/RU · ПКМ по коту — быстрое меню · Кота можно перетащить куда угодно',
      menu: { settings: 'Настройки…', privacy: 'Приватный режим (Ctrl+Alt+P)', nap: 'Пусть поспит', green: 'Зелёный экран', move: 'Переместить кота…', show: 'Показывать кота', labels: 'Подписи клавиш: EN / RU (Ctrl+Alt+K)', language: 'Язык', quit: 'Выйти' }
    }
  };
})();
