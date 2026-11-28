# 🐈‍⬛ KittyKeys / Котик-печатник

**RU** — Крошечный кот на рабочем столе: печатает вместе с вами, жмёт мышку, крутит колёсико, следит за курсором. Интерфейс на русском и английском.
**EN** — A tiny desktop cat that types along with you, clicks the mouse, scrolls, and watches your cursor. Russian and English UI.

## Возможности / Features
| | |
|---|---|
| Кот за клавиатурой, лапа бьёт по нужной клавише | Cat paw hits the exact key you press |
| Всплывающие кейкапы у хвоста (`H E L L O`, `Ctrl+C`, `⇧ ⌫ ⏎ ←↑↓→ F1…`) | Floating keycaps next to the tail |
| Мышка слева: клик, правый клик, скролл (колёсико + лапки) | Mouse on the left: click, right-click, scroll |
| Глаза и голова постоянно следят за курсором | Eyes and head always follow the cursor |
| 15 окрасов + свой редактор окрасов (сохраняйте сколько угодно) | 15 coats + your own coat designer |
| Цвета клавиатуры, клавиш, акцентов и мыши | Keyboard / keys / accent / mouse colours |
| Размеры: большой, малый, мини | Big, small, mini |
| Погладить по голове (клик по голове → сердечки) | Pet its head (click the head → hearts) |
| Наклоняется к клавиатуре и смотрит на нажимаемую клавишу | Leans over and stares at the key being pressed |
| Двигаете мышь — кот водит мышкой по своему столу | Move your mouse — the cat slides its mouse on its desk |
| Перетащите кота мышью куда угодно; размер: Ctrl+колесо над котом, круглая ручка в углу или ползунок | Drag the cat anywhere; resize with Ctrl+wheel, the corner handle, or the slider |
| ПКМ по коту — быстрое меню (окрас, размер, приватный режим, звуки, язык…) | Right-click the cat — quick menu |
| Мягкие синтезированные звуки: клавиши, мышь, скролл, мурлыканье (громкость/выкл.) | Soft synthesised sounds (volume / off) |
| Засыпает при простое (Zzz) или по кнопке «Пусть поспит» | Naps when idle, or on demand |
| Приватный режим: глаза закрыты, клавиши скрыты | Private mode: eyes closed, keys hidden |
| Зелёный экран для стрима | Green screen for streaming |
| Подписи клавиш: EN (QWERTY) / RU (ЙЦУКЕН) | Key labels: EN / RU |

## Установка / Install
Нужен [Node.js](https://nodejs.org) 18+.
```bash
cd kittykeys
npm install
npm start
```
Иконка кота появится в трее/строке меню. Клик по ней — настройки. / A tray (menu-bar) icon appears; click it for Settings.

**Горячие клавиши / Hotkeys:** `Ctrl+Alt+P` — приватный режим / private mode · `Ctrl+Alt+K` — подписи EN⇄RU / labels EN⇄RU

**Перетаскивание и размер / Drag & resize:** просто потяните кота левой кнопкой. Окно «прозрачно» для мыши везде, кроме самого силуэта кота (определяется по форме), так что клики в другие программы проходят. Pull the cat with the left button; clicks pass through everywhere except the cat's own silhouette.

**Всегда поверх / Always on top:** кот виден над всеми окнами и на всех рабочих столах, включая полноэкранные приложения macOS. Игры в «эксклюзивном» полноэкранном режиме (Windows) перекрывают любые оверлеи — используйте режим «без рамки». Exclusive-fullscreen games on Windows cover every overlay; use borderless-window mode there.

### Разрешения ОС / OS permissions
- **macOS:** System Settings → Privacy & Security → **Accessibility** и **Input Monitoring** → добавить Terminal (или собранное приложение). Без этого глобальные нажатия не видны.
- **Windows:** ничего не требуется. Если антивирус ругается на глобальный хук — это ожидаемо для любой программы, показывающей нажатия (проверьте исходники, они ниже).
- **Linux:** работает под X11. В Wayland глобальные хуки ограничены системой. Нужен композитор для прозрачности.

### Сборка установщика / Build an installer
`npm run dist` (electron-builder).

## 🔒 Безопасность / Privacy (почему это не кейлоггер)
Кейлоггер **записывает и/или отправляет** то, что вы набираете. Здесь:
1. **Нет сетевого кода.** Нет `http`, `fetch`, сокетов, телеметрии, автообновления. Окна имеют CSP `connect-src 'none'`, навигация и всплывающие окна запрещены.
2. **Нет записи нажатий.** Единственный файл, который пишется на диск, — `settings.json` (язык, цвета, окрас, позиция окна) в папке данных приложения. Нажатия живут только в памяти, ~1 секунду, и рисуются кейкапом.
3. **Приватный режим** отбрасывает код клавиши в главном процессе *до* отправки в окно: кот просто стучит по случайной клавише. На macOS в полях пароля система сама блокирует глобальные хуки (Secure Input).
4. **Код маленький и читаемый** (~1000 строк, без минификации). Зависимостей всего две: `electron` и `uiohook-napi` (глобальный хук).

Проверьте сами / Verify yourself:
```bash
# не должно быть совпадений в коде приложения / should print nothing:
grep -rnE "https?://|fetch\(|XMLHttpRequest|WebSocket|require\('(net|http|https|dgram|child_process)'\)|electron'\)\.net|autoUpdater" main.js preload.js renderer settings
# что вообще пишется на диск / everything written to disk:
grep -n "writeFileSync" main.js
```
Для максимальной уверенности запустите под файрволом (заблокируйте исходящий трафик для Electron) — приложение продолжит работать. / For extra certainty, run it with outbound traffic blocked — it will work the same.

> `npm install` скачивает пакеты с npmjs.com — это единственное обращение к сети, и оно происходит до запуска. / `npm install` is the only network access and happens before the app runs.

## Структура / Layout
```
main.js          главный процесс: окно, трей, глобальный хук, настройки
preload.js       узкий мост main ⇄ окно
renderer/        оверлей: cat.js (рисование и анимация), coats.js (15 окрасов), keys.js, i18n.js
settings/        окно настроек
```
