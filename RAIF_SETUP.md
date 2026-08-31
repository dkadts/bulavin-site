# Raiffeisen (UPC) — Setup & Test Runbook

Пошаговая инструкция для запуска карточной оплаты Raiffeisen на `yarbulavin.com`.
Всё, что уже в коде — готово. Осталось: сгенерировать ключи, накатить миграцию Supabase, залить env-переменные в Vercel, зарегистрировать URL в Merchant Portal, прогнать тестовые карты.

---

## 1. Сгенерировать ключи (локально, один раз)

Понадобится `openssl` (уже установлен в git-bash на Windows).

```bash
cd e-com-raif/config_datafile
# Отредактируй config.dat — впиши реальные CN/O/L/ST/emailAddress.
# ST=SRB, L=BEOGRAD, O="Yaroslav Bulavin", OU=ECOMMERCE,
# CN="Yaroslav Bulavin", emailAddress=yasastudios@gmail.com

MID=1731864

openssl genrsa -out ${MID}.pem 1024
openssl req -new -key ${MID}.pem -x509 -days 365 -config config.dat -out ${MID}.crt
openssl x509 -in ${MID}.crt -noout -pubkey > ${MID}.pub
```

Отправить `${MID}.crt` в `.zip` архиве на **ec@upc.ua** (cc `pos@raiffeisenbank.rs`).
Дождаться подтверждения от UPC: «сертификат загружен».

Файл `${MID}.pem` (приватный ключ) — **никогда не коммитить**. Он пойдёт в Vercel как env-переменная (шаг 3). Папка `e-com-raif/` уже в `.gitignore`.

---

## 2. Миграция Supabase

Раскатать в SQL-редакторе Supabase (одна миграция, идемпотентно):

```sql
alter table orders
  add column if not exists raif_order_id       text unique,
  add column if not exists raif_approval_code  text,
  add column if not exists raif_rrn            text,
  add column if not exists raif_xid            text,
  add column if not exists raif_tran_code      text,
  add column if not exists status              text default 'paid',
  add column if not exists provider            text default 'paypal';

create index if not exists orders_raif_order_id_idx on orders(raif_order_id);
```

Существующие PayPal-заказы автоматом получат `status='paid'`, `provider='paypal'`.

---

## 3. Env-переменные в Vercel

`Project Settings → Environment Variables`. Добавить (Production + Preview):

| Переменная | Значение | Заметка |
|---|---|---|
| `RAIF_MERCHANT_ID` | `1731864` | тест, для прода банк пришлёт другой |
| `RAIF_TERMINAL_ID` | `E1731885` | тест |
| `RAIF_GATEWAY_URL` | `https://ecg.test.upc.ua/rbrs/pay` | прод: `https://ecommerce.raiffeisenbank.rs/rbrs/pay` |
| `RAIF_CURRENCY` | `978` | EUR по ISO 4217 |
| `RAIF_PRIVATE_KEY_PEM` | содержимое `${MID}.pem` полностью (`-----BEGIN RSA PRIVATE KEY-----` … `-----END RSA PRIVATE KEY-----`) | многострочно, вставить как есть |
| `RAIF_SERVER_CERT_PEM` | содержимое `e-com-raif/testni_fajlovi/test-server.cert` | для прода UPC пришлёт `prod-server.cert` |

Уже существующие переменные (`SUPABASE_*`, `R2_*`, `RESEND_API_KEY`, `FROM_EMAIL`) переиспользуются как есть.

После сохранения переменных — сделать redeploy (Vercel → Deployments → Redeploy latest).

---

## 4. Зарегистрировать URL в Merchant Portal

Зайти в **https://ecg.test.upc.ua/rbrs/merchant/** (login `1731864` / `Qwerty12345!`), сменить пароль, затем вкладка **Terminal** → **URLs**:

| Поле | URL |
|---|---|
| SUCCESS_URL | `https://www.yarbulavin.com/api/raif-success` |
| FAILURE_URL | `https://www.yarbulavin.com/api/raif-failure` |
| NOTIFY_URL  | `https://www.yarbulavin.com/api/raif-notify` |

Сохранить.

---

## 5. Локальная проверка подписи (опционально, до деплоя)

Убеждаемся, что Node подписывает так же, как `openssl` CLI:

```bash
DATA="1731864;E1731885;250831120000;Btest001;978;600;;"
echo -n "$DATA" > /tmp/data.bin
openssl dgst -sha1 -sign 1731864.pem -out /tmp/sig.bin /tmp/data.bin
openssl base64 -in /tmp/sig.bin -A

# Сравнить с Node:
node -e "
const crypto=require('crypto');
const fs=require('fs');
const pem=fs.readFileSync('1731864.pem','utf8');
const s=crypto.createSign('RSA-SHA1');
s.update('1731864;E1731885;250831120000;Btest001;978;600;;','utf8');
console.log(s.sign(pem,'base64'));
"
```

Обе строки должны совпадать байт-в-байт.

---

## 6. Тестовые транзакции

Файл `e-com-raif/Uputstva/Test card numbers.docx` — источник карт.

Основные:
- **Успех (VISA):** `666666****4444` — где `****` = 6 знаков «середина», exp/CVV любые валидные. Ответ `TranCode=000`.
- **Успех (Mastercard):** `555949****0007` — аналогично, `TranCode=000`.
- **Отказ (недостаточно средств):** VISA `499999****0029` → `TranCode=116`.
- **Отказ (карта не разрешена):** VISA `499999****0011` → `TranCode=105`.
- **Отмена пользователем:** `TranCode=501`.

Порядок теста:
1. Открыть `https://yarbulavin.com/cart.html`, положить 1-2 обоя.
2. Ввести email, поставить чекбокс, нажать **Pay by card (Raiffeisen)**.
3. Ожидаемо: редирект на `ecg.test.upc.ua/rbrs/pay` → страница ввода карты.
4. Ввести тестовую успешную карту.
5. После авторизации: браузер вернётся на `/api/raif-success`. Параллельно UPC POSTит на `/api/raif-notify` — в Supabase запись `status=paid`, приходит письмо с ссылками.
6. В Merchant Portal → **Reports** транзакция видна с TranCode=000.

Повторить для отказа (карта на `0029`) — редирект на `/api/raif-failure`, письмо **не** уходит, `status=failed`.

---

## 7. Уведомить банк и получить прод-креды

Когда все тестовые кейсы прошли (успех + минимум 2 отказа + отмена):

Email на **pos@raiffeisenbank.rs**, cc **ec@upc.ua**:

> Subject: MID 1731864 — integration test completed, requesting production credentials
>
> Dear team, we have completed the integration and testing of the UPC e-commerce gateway for merchant ID 1731864 / terminal E1731885. All test transactions (approve, decline, cancel, 3-D Secure) have been processed successfully; transactions are visible in the Merchant Portal.
> Please review our test results and provide the production MerchantID / TerminalID, production gateway URL and the production server certificate so that we can switch the live checkout.
> Kind regards, …

---

## 8. Переключение на прод (после ответа банка)

1. В Vercel обновить: `RAIF_MERCHANT_ID`, `RAIF_TERMINAL_ID`, `RAIF_GATEWAY_URL=https://ecommerce.raiffeisenbank.rs/rbrs/pay`, `RAIF_SERVER_CERT_PEM` (прод-сертификат).
2. Сгенерировать новую пару ключей `${PROD_MID}.pem / .crt / .pub` (шаг 1), обновить `RAIF_PRIVATE_KEY_PEM`, отправить `.crt` в UPC.
3. В прод Merchant Portal (`https://ecommerce.raiffeisenbank.rs/rbrs/merchant/`) прописать те же три URL.
4. Тестовая транзакция реальной картой на минимальную сумму (€6 — минимальный заказ).
5. Готово.

---

## Что мониторить в проде

- **Vercel logs** для `/api/raif-notify` — тут ловим `signature invalid`, `amount mismatch`, `order not found`.
- **Supabase `orders`** — сверять количество `paid` с тем, что видно в Merchant Portal.
- **Resend dashboard** — доставка писем со ссылками.
- **Хранение доказательств доставки:** Supabase `orders` + Resend logs = минимум 120 дней (требование банка, п. 3 refund-policy).
