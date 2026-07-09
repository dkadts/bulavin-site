# Последовательность скиллов — Bulavin Portfolio Site

Изображения берутся напрямую из: `C:\Users\danil\Bulavin\visual\`
Не копировать, не создавать отдельную папку site/images.

---

## Фаза 2 — Дизайн

| Шаг | Скилл | Что делает |
|-----|-------|------------|
| 1 | `/design-consultation` | Создаёт DESIGN.md: шрифты Gilroy + Playfair Display, цвета #151515 / #F2F2F2, отступы, анимации |
| 2 | `/design-shotgun` | Генерирует 3 визуальных варианта страниц, открывает board для выбора |
| 3 | `/design-html` | Переводит одобренный вариант в production HTML с резиновой вёрсткой |

## Фаза 3 — Разработка + проверка

| Шаг | Скилл | Что делает |
|-----|-------|------------|
| 4 | `/browse` | Открывает браузер, тестирует страницы вживую |
| 5 | `/qa` | Полный QA-прогон, фиксит баги, regression-тесты |
| 6 | `/design-review` | Визуальный аудит живого сайта, 80 пунктов, before/after |
| 7 | `/review` | Code review: N+1, race conditions, trust boundaries |
| 8 | `/cso` | Security audit OWASP Top 10 (критично для e-commerce) |

## Фаза 4 — Деплой

| Шаг | Скилл | Что делает |
|-----|-------|------------|
| 9  | `/setup-deploy` | Одноразовая настройка платформы (Vercel/Netlify) |
| 10 | `/ship` | Синк с main, тесты, создание PR |
| 11 | `/land-and-deploy` | Мёрж → CI → деплой → проверка продакшна |
| 12 | `/canary` | Мониторинг после деплоя |
| 13 | `/benchmark` | Core Web Vitals, время загрузки |

---

## Контекст проекта

- **Шрифты**: Gilroy (навигация, UI) + Playfair Display (акцентные заголовки)
- **Фон**: `#F2F2F2`
- **Текст на тёмном фоне**: `#F2F2F2` (не чистый белый)
- **Коллекции**: NORTH (5 фото) + NORTHERN LIGHTS (13 фото)
- **Страницы**: Главная / Каталог / Карточка товара
- **Шапка**: `wallpapers · print shop` | `Yaroslav Bulavin` | `catalog · portfolio` + иконка корзины
- **Backend (Phase 2)**: Ecourse Payment + Cloudflare R2 + Resend email + PDF-лицензия
