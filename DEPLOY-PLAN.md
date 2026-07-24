# Deploy Plan: Vercel + Supabase + Cloudflare R2 + PayPal + Resend

## Контекст

Сайт Yaroslav Bulavin сейчас полностью статический — корзина фейковая, оплаты нет, видео лежат локально на диске. Нужно:
- Задеплоить сайт на Vercel, привязать домен с Namecheap
- Реальная оплата через PayPal Business
- Полные видеофайлы (~5 GB суммарно) загрузить в Cloudflare R2
- После оплаты — автоматически отправлять email со ссылками на скачивание (48ч)

**Оценка времени:** 8–12 часов активной работы (2 рабочих дня) + ожидание DNS propagation (до 24ч, фоновое)

---

## Серверная инфраструктура и регион

**Целевые рынки:** Европа (главный), США, Индия. Продавец в Сербии.

Регион API-функции влияет только на момент оплаты (один вызов). Загрузка сайта и скачивание видео — глобальные CDN, не зависят от региона функции.

| Покупатель | Сайт (CDN) | Видео (R2 CDN) | API при оплате |
|---|---|---|---|
| Европа | ближайший узел | ближайший узел | 10–50ms ✓ |
| США | ближайший узел | ближайший узел | ~100ms — незаметно |
| Индия | ближайший узел | ближайший узел | ~120ms — незаметно |

| Сервис | Регион | Причина |
|---|---|---|
| **Vercel** (API functions) | Frankfurt `fra1` | Главный рынок ЕС + GDPR |
| **Supabase** | EU West (Frankfurt) | Данные покупателей в ЕС — GDPR-compliant |
| **Cloudflare R2** | Global CDN | Автоматически с ближайшего узла |
| **Vercel** (статика) | Global CDN | Автоматически по всему миру |

> **GDPR:** EU покупатели → данные должны лежать в ЕС. Supabase EU West это обеспечивает без дополнительных соглашений. Важно выбрать регион при создании проекта — изменить нельзя.

---

## Архитектура

```
Покупатель
  → Статический сайт (Vercel CDN — глобально)
  → PayPal JS SDK → оплата в PayPal UI
  → onApprove → POST /api/verify-payment (Vercel Function, fra1)
      → [1] Проверить CORS
      → [2] Валидировать itemIds против server-side каталога
      → [3] Рассчитать ожидаемую сумму server-side
      → [4] PayPal REST API: проверить COMPLETED + сумма совпадает
      → [5] Supabase (fra1): проверить уникальность orderId, сохранить заказ
      → [6] R2 (папка full/): сгенерировать presigned URLs (48ч)
      → [7] Resend: отправить email на адрес из PayPal-ответа
  → Frontend: показать "✓ Оплата прошла, проверьте почту"
  → Покупатель скачивает видео через R2 CDN (ближайший узел)
```

---

## Сервисы и стоимость

| Сервис | Назначение | Тариф |
|---|---|---|
| **Vercel** | Хостинг статики + API functions | Free |
| **Supabase** | PostgreSQL БД (заказы) | Free (500MB — хватает) |
| **Cloudflare R2** | Хранение видеофайлов | Free (10GB, без egress-комиссий) |
| **PayPal Business** | Приём платежей | ~3.49% + $0.49/транзакция |
| **Resend** | Отправка email | Free (3000/месяц) |

---

## Структура проекта после деплоя

```
/ (корень репозитория)
├── api/
│   ├── verify-payment.js      # Serverless функция (оплата + email)
│   └── catalog.js             # Server-side каталог цен и R2-путей
├── site/                       # Весь текущий сайт
│   ├── cart.html               # Заменить CC-форму → PayPal кнопки
│   └── ...
├── vercel.json                 # outputDirectory + region fra1
├── package.json                # Зависимости для API
└── DEPLOY-PLAN.md              # Этот файл
```

---

## Шаги выполнения

### Шаг 0: Подготовка контента — переименование файлов по артикулам

**Проблема текущих имён:** кириллица в именах файлов (`ЛУП блики1.mp4`) → URL-encoding проблемы на сервере. Длинные вложенные пути усложняют каталог.

**Решение:** переименовать все файлы по артикулу (ID товара из `wallpapers.js`).

**Конвенция:**
```
preview → {id}-prv.mp4    (wr01-prv.mp4)
full    → {id}.mp4        (wr01.mp4)
```

**Таблица переименования (33 товара):**

| Артикул | Текущее preview | → | Текущее full | → |
|---|---|---|---|---|
| wr01 | ЛУП блики1 prv.mp4 | wr01-prv.mp4 | ЛУП блики1.mp4 | wr01.mp4 |
| wr02 | ЛУП блики2 prv.mp4 | wr02-prv.mp4 | ЛУП блики2.mp4 | wr02.mp4 |
| wr03 | ЛУП блики3prv.mp4 | wr03-prv.mp4 | ЛУП блики3.mp4 | wr03.mp4 |
| wr04 | ЛУП блики4 prv.mp4 | wr04-prv.mp4 | ЛУП блики4.mp4 | wr04.mp4 |
| wr05 | ЛУП блики5 prv.mp4 | wr05-prv.mp4 | ЛУП блики5.mp4 | wr05.mp4 |
| wr06 | ЛУП блики6 prv.mp4 | wr06-prv.mp4 | ЛУП блики6.mp4 | wr06.mp4 |
| sp01 | ЛУП сфера1 prv.mp4 | sp01-prv.mp4 | ЛУП сфера1.mp4 | sp01.mp4 |
| sp03 | ЛУП сфера3 prv.mp4 | sp03-prv.mp4 | ЛУП сфера3.mp4 | sp03.mp4 |
| sp04 | ЛУП сфера4 prv.mp4 | sp04-prv.mp4 | ЛУП сфера4.mp4 | sp04.mp4 |
| sp05 | ЛУП сфера 5 prv.mp4 | sp05-prv.mp4 | ЛУП сфера 5-1.mp4 | sp05.mp4 |
| sp07 | ЛУП сфера7 prv.mp4 | sp07-prv.mp4 | ЛУП сфера7.mp4 | sp07.mp4 |
| sp08 | ЛУП сфера8 prv.mp4 | sp08-prv.mp4 | ЛУП сфера8.mp4 | sp08.mp4 |
| sp09 | ЛУП сфера 8 черная prv.mp4 | sp09-prv.mp4 | ЛУП сфера 8 черная.mp4 | sp09.mp4 |
| at01 | Aurora I prv.mp4 | at01-prv.mp4 | Aurora I.mp4 | at01.mp4 |
| at02 | Aurora II prv.mp4 | at02-prv.mp4 | Aurora II.mp4 | at02.mp4 |
| at03 | Moon prv.mp4 | at03-prv.mp4 | Moon.mp4 | at03.mp4 |
| sl01 | lava I prv.mp4 | sl01-prv.mp4 | lava I.mp4 | sl01.mp4 |
| sl02 | lava II prv.mp4 | sl02-prv.mp4 | lava II.mp4 | sl02.mp4 |
| sl03 | solaris I prv.mp4 | sl03-prv.mp4 | solaris I.mp4 | sl03.mp4 |
| sl04 | solaris II prv.mp4 | sl04-prv.mp4 | solaris II.mp4 | sl04.mp4 |
| ur01 | City17 prv.mp4 | ur01-prv.mp4 | City17.mp4 | ur01.mp4 |
| ur02 | Firework prv.mp4 | ur02-prv.mp4 | Firework.mp4 | ur02.mp4 |
| ur03 | Neon I prv.mp4 | ur03-prv.mp4 | Neon I.mp4 | ur03.mp4 |
| ur04 | Neon II prv.mp4 | ur04-prv.mp4 | Neon II.mp4 | ur04.mp4 |
| ur05 | Neon III prv.mp4 | ur05-prv.mp4 | Neon III.mp4 | ur05.mp4 |
| ap01 | Forest prv.mp4 | ap01-prv.mp4 | Forest.mp4 | ap01.mp4 |
| ap02 | Globe prv.mp4 | ap02-prv.mp4 | Globe.mp4 | ap02.mp4 |
| ap03 | Green Globe prv.mp4 | ap03-prv.mp4 | Green Globe.mp4 | ap03.mp4 |
| ap04 | Pearls prv.mp4 | ap04-prv.mp4 | Pearls.mp4 | ap04.mp4 |
| bb01 | Air & Light prv.mp4 | bb01-prv.mp4 | Air & Light.mp4 | bb01.mp4 |
| bb02 | Bubble I prv.mp4 | bb02-prv.mp4 | Bubble I.mp4 | bb02.mp4 |
| bb03 | Bubble II prv.mp4 | bb03-prv.mp4 | Bubble II.mp4 | bb03.mp4 |
| bb04 | Gloss prv.mp4 | bb04-prv.mp4 | Gloss.mp4 | bb04.mp4 |

**Структура папок в R2 (плоская, по артикулу):**
```
bulavin-wallpapers/
├── preview/     ← ПУБЛИЧНЫЙ  (33 файла: wr01-prv.mp4 … bb04-prv.mp4)
└── full/        ← ПРИВАТНЫЙ  (33 файла: wr01.mp4 … bb04.mp4)
```

**Автоматизация:** скрипт `scripts/rename-wallpapers.mjs` выполняет весь Шаг 0 — 
поддерживает `--dry-run`, идемпотентен (пропускает уже перенесённые), 
выводит сводку moved/skipped/missing.

После этого `catalog.js` на сервере тривиален — путь = `full/{id}.mp4`, подпапки не нужны.

### Шаг 1: Git-репозиторий
- `git init` в `C:\Users\danil\Bulavin\`
- Добавить в `.gitignore`:
  ```
  visual/
  node_modules/
  .env
  ```
- Push на GitHub (приватный репозиторий)

### Шаг 2: Vercel
1. vercel.com → Import Git Repository
2. Настройки: **Output Directory** = `site`
3. Добавить в корень `vercel.json`:
```json
{
  "outputDirectory": "site",
  "regions": ["fra1"]
}
```
4. Папка `api/` автоматически станет serverless functions в регионе Frankfurt

### Шаг 3: Домен (Namecheap → Vercel)
1. Vercel → Settings → Domains → добавить домен
2. Vercel покажет нужные DNS-записи
3. В Namecheap → Advanced DNS:
   - Вариант A (проще): перенести Nameservers на Vercel NS
   - Вариант B: добавить CNAME `www` → `cname.vercel-dns.com`
4. Propagation: 15 минут – 24 часа

### Шаг 4: Cloudflare R2 — два раздела (ВАЖНО для безопасности)

```
bulavin-wallpapers/
├── preview/    ← ПУБЛИЧНЫЙ  (карточки товаров на сайте)
└── full/       ← ПРИВАТНЫЙ  (только через presigned URLs, 48ч)
```

1. Зарегистрироваться на Cloudflare (бесплатно)
2. R2 → Create bucket → `bulavin-wallpapers`
3. Загрузить переименованные файлы (после Шага 0):
   - `preview/wr01-prv.mp4` … `preview/bb04-prv.mp4` (33 файла)
   - `full/wr01.mp4` … `full/bb04.mp4` (33 файла)
4. R2 → Settings → Public Access → включить только для домена `preview/`
5. Создать API Token: `Object Read & Write`
6. Сохранить: `Account ID`, `Access Key ID`, `Secret Access Key`

> **Проверка безопасности:** открыть `https://[r2-url]/full/wr01.mp4` без авторизации → должен вернуть **403**.

### Шаг 5: Supabase (база данных)
1. supabase.com → New project → **регион: EU West (Frankfurt)** ← выбрать сразу, изменить нельзя
2. SQL Editor → создать таблицу:
```sql
CREATE TABLE orders (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  paypal_order_id TEXT UNIQUE NOT NULL,
  buyer_email TEXT NOT NULL,
  items JSONB NOT NULL,
  total_eur DECIMAL(10,2) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```
3. Сохранить: Project URL, **`service_role` key** (только для сервера, не в frontend)

### Шаг 6: Resend (email)
1. resend.com → бесплатная регистрация
2. Domains → Add Domain → ввести домен сайта
3. Добавить DNS-записи SPF/DKIM в Namecheap
4. Сохранить API Key

### Шаг 7: PayPal Developer
1. developer.paypal.com → My Apps & Credentials → Create App
2. Тип: **Merchant** → получить `Client ID` и `Client Secret`
3. `Client Secret` — только в Vercel env vars, никогда во frontend

### Шаг 8: Environment Variables в Vercel
Vercel → Project Settings → Environment Variables:
```
PAYPAL_CLIENT_ID=...
PAYPAL_CLIENT_SECRET=...
PAYPAL_BASE_URL=https://api-m.paypal.com
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_SERVICE_KEY=...
R2_ACCOUNT_ID=...
R2_ACCESS_KEY_ID=...
R2_SECRET_ACCESS_KEY=...
R2_BUCKET_NAME=bulavin-wallpapers
R2_PUBLIC_BASE=https://[r2-preview-domain]
RESEND_API_KEY=...
FROM_EMAIL=noreply@[домен]
ALLOWED_ORIGIN=https://[домен]
```

### Шаг 9: Server-side каталог — `api/catalog.js`

Единственный источник правды о ценах. Клиентским ценам сервер не доверяет.

```js
module.exports = {
  PRICES: {
    wr01:5, wr02:5, wr03:5, wr04:5, wr05:5, wr06:5,
    sp01:5, sp03:5, sp04:5, sp05:5, sp07:5, sp08:5, sp09:5,
    at01:5, at02:5, at03:5,
    sl01:5, sl02:5, sl03:5, sl04:5,
    ur01:5, ur02:5, ur03:5, ur04:5, ur05:5,
    ap01:5, ap02:5, ap03:5, ap04:5,
    bb01:5, bb02:5, bb03:5, bb04:5,
  },
  r2Path: (id) => `full/${id}.mp4`,   // артикул → путь в R2
};
```

### Шаг 10: Serverless функция — `api/verify-payment.js`

```js
const { PRICES, r2Path } = require('./catalog');

export default async function handler(req, res) {
  // 1. CORS
  res.setHeader('Access-Control-Allow-Origin', process.env.ALLOWED_ORIGIN);
  if (req.method !== 'POST') return res.status(405).end();

  try {
    const { paypalOrderId, itemIds } = req.body;
    // buyerEmail НЕ берём от клиента

    // 2. Валидация itemIds против каталога
    for (const id of itemIds) {
      if (!PRICES[id]) return res.status(400).json({ error: 'Invalid item' });
    }

    // 3. Расчёт суммы server-side
    const expectedTotal = itemIds.reduce((sum, id) => sum + PRICES[id], 0);

    // 4. Проверка PayPal: статус + сумма
    const token = await getPayPalAccessToken();
    const order = await fetchPayPalOrder(paypalOrderId, token);
    if (order.status !== 'COMPLETED') throw new Error('Not completed');
    const paidAmount = parseFloat(order.purchase_units[0].amount.value);
    if (Math.abs(paidAmount - expectedTotal) > 0.01) throw new Error('Amount mismatch');

    // 5. Email берём из PayPal, не от клиента
    const buyerEmail = order.payer.email_address;

    // 6. Supabase: UNIQUE constraint защищает от replay-атаки
    await supabase.from('orders').insert({
      paypal_order_id: paypalOrderId,
      buyer_email: buyerEmail,
      items: itemIds,
      total_eur: expectedTotal,
    });

    // 7. Presigned URLs из папки full/ (48 часов)
    const links = await Promise.all(
      itemIds.map(id => getPresignedUrl(r2Path(id), 172800))
    );

    // 8. Email
    await resend.emails.send({ to: buyerEmail, ... });

    return res.status(200).json({ success: true });
  } catch (e) {
    console.error('[verify-payment]', e);
    return res.status(500).json({ error: 'Payment verification failed' });
  }
}
```

Зависимости в `package.json`:
```json
{
  "dependencies": {
    "@aws-sdk/client-s3": "^3",
    "@aws-sdk/s3-request-presigner": "^3",
    "@supabase/supabase-js": "^2",
    "resend": "^3"
  }
}
```

### Шаг 11: Фронтенд — `site/cart.html`

**Убрать:** весь блок `#payForm` (CC-поля — фейковые)

**Добавить:**
- PayPal JS SDK: `<script src="https://www.paypal.com/sdk/js?client-id=CLIENT_ID&currency=EUR"></script>`
- Контейнер: `<div id="paypal-button-container"></div>`
- `createOrder`: создаёт PayPal заказ с суммой из `CART.subtotal()`
- `onApprove`: отправляет только `{ paypalOrderId, itemIds }` — **без цен**

### Шаг 12: Обновить пути видео — `site/data/wallpapers.js`

После переименования (Шаг 0) и загрузки в R2 (Шаг 4):

```js
const R2 = 'https://[r2-public-domain]';

// Поле video (preview) — публичный R2 URL
video: R2 + '/preview/wr01-prv.mp4'

// Поле videoFull — УДАЛИТЬ из клиентского кода.
// Полные пути хранятся только в api/catalog.js (r2Path)
```

---

## Email шаблон

**Тема:** `Your wallpapers from Yaroslav Bulavin`

```
Thank you for your purchase!

Here are your download links (active for 48 hours):
• Tiger Waves I — [Download]
• Lava II — [Download]

Links expire in 48 hours. Questions? yasastudios@gmail.com
```

---

## Верификация после деплоя

1. Открыть `https://[домен]` → сайт загружается, preview-видео играют
2. Попробовать `https://[r2-url]/full/wr01.mp4` → **403** (полные видео закрыты)
3. Добавить товар в корзину → PayPal кнопки видны
4. Тест-покупка через **PayPal Sandbox**
5. Email приходит на PayPal Sandbox адрес с рабочими ссылками
6. Скачать видео → файл скачивается через R2 CDN
7. Supabase → таблица `orders` содержит запись
8. Повторить тот же `paypalOrderId` → ошибка (replay защита работает)
9. Через 48ч ссылка → 403

---

## Чеклист безопасности перед запуском

- [ ] `full/` в R2 недоступна публично (проверить браузером — 403)
- [ ] `.env` в `.gitignore`, не запушен в GitHub
- [ ] `SUPABASE_SERVICE_KEY` нигде в `site/` (только в `api/`)
- [ ] API проверяет сумму PayPal-ордера, не доверяет клиенту
- [ ] `paypal_order_id` имеет UNIQUE constraint в Supabase
- [ ] Ответы API не содержат stack traces
- [ ] CORS заголовок ограничен доменом сайта
- [ ] Supabase проект создан в регионе EU West (Frankfurt)
