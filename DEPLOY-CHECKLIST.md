# Deploy Checklist — Bulavin site

Пошаговый чеклист для развёртывания. Технический контекст — в [DEPLOY-PLAN.md](DEPLOY-PLAN.md).

**Фаза A (локальный код) — ✅ ЗАВЕРШЕНА:**
- ✅ Шаг 0: 33 видео переименованы, `visual/wallpapers/{preview,full}/`
- ✅ `.gitignore` — обновлён (`.env`, `.vercel/`, package.json теперь трекается)
- ✅ `package.json` — добавлены `@aws-sdk/*`, `@supabase/supabase-js`, `resend`
- ✅ `vercel.json` — регион `fra1`, `maxDuration: 15s` для api-функций
- ✅ `api/catalog.js` — server-side prices + `r2Path()`
- ✅ `api/verify-payment.js` — PayPal verify + Supabase insert + R2 presigned + Resend email
- ✅ `site/cart.html` — PayPal SDK + fetch к `/api/verify-payment`
- ✅ `.env.example` — шаблон переменных окружения

---

## Фаза B — Внешние сервисы (dashboards)

Порядок важен: некоторые шаги зависят от предыдущих (домен → Resend DKIM → email).

### 1. GitHub (5 мин)

- [ ] Создать приватный репозиторий (например `bulavin-site`)
- [ ] Локально:
  ```
  git remote add origin git@github.com:dkadts/bulavin-site.git
  git add .gitignore package.json package-lock.json vercel.json api/ DEPLOY-CHECKLIST.md DEPLOY-PLAN.md .env.example
  git add site/cart.html site/css/cart.css site/data/wallpapers.js scripts/rename-wallpapers.mjs
  git status  # проверить что .env, node_modules, visual/ не попали
  git commit -m "feat(deploy): api + PayPal wiring + flat wallpapers dir"
  git push -u origin main
  ```
- [ ] Проверить в GitHub Web UI — файла `.env` нет, `node_modules/` нет, `visual/` нет

### 2. Vercel (10 мин)

- [ ] vercel.com → Import Git Repository → выбрать `bulavin-site`
- [ ] Framework preset: `Other`
- [ ] Root Directory: оставить `./`
- [ ] Build Command: пусто
- [ ] Output Directory: `site` (уже в vercel.json)
- [ ] Deploy → получить preview URL типа `bulavin-site-xxx.vercel.app`
- [ ] Проверить: главная страница открывается, видео пока НЕ играют (файлов нет — переедут в R2)

### 3. Cloudflare R2 (30 мин — из-за загрузки)

- [ ] cloudflare.com → аккаунт → R2 → Create bucket → `bulavin-wallpapers`
- [ ] Через Cloudflare UI загрузить:
  - `visual/wallpapers/preview/*` (33 файла, ~40 МБ) → в папку `preview/` bucket'а
  - `visual/wallpapers/full/*` (33 файла, ~600 МБ) → в папку `full/`
- [ ] Bucket → Settings → Public Access:
  - Разрешить public только для префикса `preview/*`
  - `full/*` **остаётся приватным** (доступ только через presigned URL)
- [ ] Settings → CORS → добавить правило: разрешить `<CDN domain>` GET/HEAD для `preview/*`
- [ ] Сохранить R2 Public Base URL (для preview): `https://pub-xxxx.r2.dev` или свой домен
- [ ] R2 → API Tokens → Create API Token:
  - Permissions: Object Read & Write
  - Bucket: `bulavin-wallpapers`
  - Сохранить: `Account ID`, `Access Key ID`, `Secret Access Key`
- [ ] **Проверка безопасности:** открыть `<r2-public-url>/full/wr01.mp4` в браузере без авторизации → должно быть **403** (или 404)

### 4. Supabase (10 мин)

- [ ] supabase.com → New Project
- [ ] Регион: **West EU (Frankfurt)** — критично, изменить нельзя!
- [ ] SQL Editor → выполнить:
  ```sql
  CREATE TABLE orders (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    paypal_order_id TEXT UNIQUE NOT NULL,
    buyer_email TEXT NOT NULL,
    items JSONB NOT NULL,
    total_eur DECIMAL(10,2) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
  );

  -- Индекс для быстрого поиска по email (для CS-запросов)
  CREATE INDEX orders_buyer_email_idx ON orders (buyer_email);
  ```
- [ ] Settings → API → сохранить:
  - `Project URL`
  - `service_role` key (⚠️ только сервер, никогда не во frontend)

### 5. Resend + DNS (15 мин + до 24ч propagation)

- [ ] resend.com → зарегистрироваться / войти
- [ ] Domains → Add Domain → `yarbulavin.com`
- [ ] Скопировать 3 DNS-записи (SPF, DKIM, DMARC)
- [ ] Namecheap → Advanced DNS → добавить эти записи
- [ ] Через 15 мин – 24ч в Resend статус домена: `Verified`
- [ ] API Keys → Create API Key → сохранить

### 6. PayPal Sandbox (15 мин)

- [ ] developer.paypal.com → войти
- [ ] My Apps & Credentials → **Sandbox** → Create App
- [ ] Тип: **Merchant**
- [ ] Сохранить `Client ID` и `Secret`
- [ ] Sandbox → Accounts → создать тестовый Buyer-аккаунт (для теста покупки)

### 7. Namecheap DNS → Vercel (10 мин + до 24ч)

- [ ] Vercel → Project → Settings → Domains → добавить `yarbulavin.com`
- [ ] Vercel покажет DNS-записи (A + CNAME или NS)
- [ ] Namecheap → Advanced DNS → добавить
- [ ] Ждать propagation → в Vercel Domain → `Valid Configuration`

### 8. Env Vars в Vercel (5 мин)

- [ ] Project → Settings → Environment Variables → добавить **все переменные из `.env.example`**:
  ```
  PAYPAL_CLIENT_ID          → sandbox client id (из шага 6)
  PAYPAL_CLIENT_SECRET      → sandbox secret
  PAYPAL_BASE_URL           → https://api-m.sandbox.paypal.com
  SUPABASE_URL              → из шага 4
  SUPABASE_SERVICE_KEY      → из шага 4
  R2_ACCOUNT_ID             → из шага 3
  R2_ACCESS_KEY_ID          → из шага 3
  R2_SECRET_ACCESS_KEY      → из шага 3
  R2_BUCKET_NAME            → bulavin-wallpapers
  RESEND_API_KEY            → из шага 5
  FROM_EMAIL                → noreply@yarbulavin.com
  ALLOWED_ORIGIN            → https://yarbulavin.com
  ```
- [ ] Environments: **Production**, **Preview**, **Development** — везде проставить
- [ ] Redeploy проекта (Deployments → last → Redeploy) чтобы новые env применились

### 9. Обновить `paypal-client-id` в cart.html

- [ ] Локально:
  ```
  # Заменить AeSANDBOX_PLACEHOLDER_REPLACE_ME на реальный sandbox client id
  ```
- [ ] Обновить `<meta name="paypal-client-id" content="…">` в `site/cart.html`
- [ ] Commit + push → Vercel auto-deploy

### 10. Обновить пути видео (после R2 upload)

- [ ] `site/data/wallpapers.js` — заменить `WP_BASE = '../visual/wallpapers/'` на `WP_BASE = 'https://pub-xxxx.r2.dev/'`
- [ ] Убрать `videoFull:` из клиентского кода (теперь только серверный `api/catalog.js` знает `full/`)
- [ ] Commit + push

---

## Фаза C — Sandbox тестирование

- [ ] Открыть prod-URL в браузере → сайт грузится, preview-видео играют
- [ ] Wallpapers → добавить 3 товара в корзину (≥15 €)
- [ ] Cart → PayPal-кнопки видны (не placeholder)
- [ ] Нажать **PayPal** → войти под Sandbox Buyer → оплатить
- [ ] Статус на cart-странице: `✓ Payment received…`
- [ ] Проверить email на sandbox buyer-адресе → 3 ссылки на скачивание
- [ ] Кликнуть по ссылке → mp4 скачивается через R2 CDN
- [ ] Через минуту заново кликнуть по ссылке → **успех** (48ч ещё активны)
- [ ] Supabase → Table Editor → `orders` → появилась запись
- [ ] Проверка replay: повторить POST на `/api/verify-payment` с тем же `paypalOrderId` → 409

## Фаза D — Переход в Live

- [ ] developer.paypal.com → **Live** → Create App → получить Live `Client ID` + `Secret`
- [ ] Vercel env vars → обновить `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_BASE_URL=https://api-m.paypal.com`
- [ ] Обновить `<meta name="paypal-client-id">` в cart.html на Live client id → push
- [ ] Первая реальная покупка на 15 € (можно на свою карту) → проверить email + скачивание
- [ ] Через 48ч попробовать ссылку из email → должна вернуть 403 (expired)

## Post-launch monitoring

- [ ] Настроить Slack/email alerts на ошибки Vercel Function
- [ ] Supabase → еженедельно смотреть `orders` таблицу
- [ ] Resend → мониторить bounce rate, DKIM alignment
