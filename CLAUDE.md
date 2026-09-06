# Bulavin — Refining Stage Protocol

Сайт полностью свёрстан. Все задачи в этом репо — **точечные правки готовой вёрстки**. Работать строго по протоколу ниже.

## 3 правила (default для всех сессий)

1. **Жёсткая изоляция.** Правки только в файлах, которые пользователь указал явно. Не «улучшать», не рефакторить, не трогать соседний код.
2. **Запрет на хардкод.** Сначала искать существующие CSS-переменные / design tokens. Если нужного значения нет — **спросить у пользователя**, прежде чем писать фиксированные `px`.
3. **Алгоритмический подход.** Отступы и размеры считаются через Flexbox / Grid / `calc()` от родителя. Никаких «на глаз».

**Git:** коммитить и пушить разрешено. Формат коммита — см. секцию ниже. Никогда не использовать `--no-verify`, `--force` на `main` без явной просьбы, деструктивные операции (`reset --hard`, `push --force`) — только с прямого разрешения пользователя.

## Design-константы проекта

**Левый margin (все страницы, все заголовки и filter-pills):**
`padding-left: 5.208vw` (≈100px при 1920w) — выравнивание к слову «wallpapers» в шапке и к иконке корзины.

**Кнопки / pills:** базовый класс `mp-pill`. Иконке корзины в header всегда добавлять `mp-cart-icon`.

**Типографика:**
- Playfair: body `1.25vw`, captions `1.458vw`
- Gilroy: section headings `2.5vw`, product headings `1.875vw`, pills `0.948vw`

**Отступ «последний контент → блок контактов» (включая заголовок): `10.24vw`.**
Реф: [print-shop.html#swamps](site/print-shop.html) → `.ps-more padding-bottom: 8.333vw` + `.mp-contacts padding-top: 1.9045vw`.
Реализация: 8.333vw padding-bottom на предыдущей секции + 1.9045vw padding-top на `.mp-contacts`.
На страницах без `.mp-contacts` (напр. `wallpapers.html`) — `10.24vw padding-top` на `.mp-footer` напрямую.

**Отступ «карусель → dots»: `2.11vw` (margin-top на `.mp-dots`).**
Реф: [main-page.html](site/main-page.html) блок wallpapers → `.mp-wallpapers .mp-dots { margin: 2.11vw 0 0.73vw }`.

## Формат коммита (для справки — коммитит пользователь)

Атомарный, императивное настоящее, scope из имени элемента.
Формат: `<type>(<scope>): <imperative>` — `type` ∈ {`fix`, `feat`, `perf`, `chore`, `refactor`, `docs`}; `scope` = имя элемента/страницы (`cart`, `catalog`, `product`, `header`, `tokens`, `deploy`, `session`).
Примеры: `fix(cart): align filter pills to left margin`, `fix(catalog): switch price to Playfair 1.25vw`.

## Start of session (для ИИ-агентов)

Не читать `site/**/*.{html,css,js}` без явной необходимости — это нарушает Правило №1 и жжёт токены. Вместо этого:

1. `git log --oneline -20` — что менялось последним.
2. `git status` — что в работе прямо сейчас.
3. Прочитать [DESIGN.md](DESIGN.md) и [site/css/tokens.css](site/css/tokens.css) — единственный источник правды по дизайн-системе.
4. По задаче пользователя восстановить контекст через scope-фильтр: `git log --grep="<scope>" --oneline` (например, `git log --grep="cart"`).
5. Только теперь читать конкретный файл, который нужно править.

## File architecture

**Root** (git-tracked): [CLAUDE.md](CLAUDE.md), [DESIGN.md](DESIGN.md), [README.md](README.md), [vercel.json](vercel.json), `.gitignore`.

**Локально только** (в `.gitignore`): `visual/` (фото-исходники), `UI-UX/` (рабочие заметки), `structure/`, `reference-visual-site/`, `node_modules/`, `.gstack/`, `package.json`, `convert-photos.mjs`.

**Deployed content** — всё внутри [site/](site/):

| Категория | Файлы | Назначение |
|---|---|---|
| Pages | `index.html`, `main-page.html`, `catalog.html`, `product.html`, `cart.html`, `wallpapers.html`, `print-shop.html`, `media.html`, `legal-notice.html`, `privacy-policy.html`, `terms-of-service.html`, `refund-and-cancellation-policy.html`, `shipping-and-delivery-policy.html` | HTML-страницы |
| Global CSS | `css/reset.css`, `css/tokens.css`, `css/layout.css`, `css/responsive.css`, `css/page-transition.css` | Общий каркас, дизайн-переменные |
| Page CSS | `css/main-page.css`, `css/catalog.css`, `css/product.css`, `css/cart.css`, `css/wallpapers.css`, `css/print-shop.css`, `css/media.css`, `css/product-modal.css`, `css/terms-of-service.css`, `css/main.css` | Одна CSS на страницу/компонент |
| Global JS | `js/main.js`, `js/cart-state.js`, `js/cart-badge.js`, `js/mobile-menu.js`, `js/smooth-scroll.js`, `js/page-transition.js`, `js/social.js` | Общий бутстрап, корзина, навигация |
| Page JS | `js/main-page.js`, `js/product-modal.js`, `js/print-shop.js`, `js/print-shop-modal.js`, `js/wallpapers.js` | Логика интерактивной страницы |
| Assets | `fonts/`, `media/` | Self-hosted шрифты (Gilroy) и изображения |

## Design source of truth

- **Императив:** [site/css/tokens.css](site/css/tokens.css) — единственный источник цветов, шрифтов, spacing, easing, durations, breakpoints, z-index. Изменение любой дизайн-константы начинается **здесь**.
- **Спек:** [DESIGN.md](DESIGN.md) — что и почему (aesthetic, anti-patterns, decisions log).
- **Рабочие заметки:** `UI-UX/*.md` — локально, gitignored, **не** source of truth.
- **JS ↔ CSS:** JS обращается к дизайн-переменным через `getComputedStyle(document.documentElement).getPropertyValue('--ease')`. Хардкод cubic-bezier / ms / hex в JS — нарушение Правила №2.
