# RESTART 22 — лендінг з анкетою

Статичний лендінг (HTML/CSS/JS) + Cloudflare Pages Functions + база Cloudflare D1 + адмінка з паролем.

```
public/
  index.html, styles.css, app.js   лендінг і анкета
  questions.js                      15 питань (одне джерело для сайту, сервера й адмінки)
  admin/                            адмінка: /admin
functions/
  api/submit.js                     POST /api/submit — зберігає анкету в D1
  api/admin/responses.js            GET  /api/admin/responses — список анкет
  api/admin/responses/[id].js       PATCH/DELETE — статус, чат, нотатка, видалення
  admin/_middleware.js              пароль на /admin
  api/admin/_middleware.js          пароль на /api/admin
lib/auth.js                         перевірка логіна й пароля
schema.sql                          таблиця responses
wrangler.toml                       налаштування Pages + D1
```

## Деплой на Cloudflare (один раз)

Потрібен Node.js 18+.

1. **Залийте репозиторій на GitHub.**

2. **Створіть базу D1:**
   ```bash
   npx wrangler login
   npx wrangler d1 create restart22
   ```
   Скопіюйте `database_id` з відповіді у `wrangler.toml` і закомітьте.

3. **Створіть таблицю в базі:**
   ```bash
   npx wrangler d1 execute restart22 --remote --file=schema.sql
   ```

4. **Підключіть репозиторій у Cloudflare:** Workers & Pages → Create → Pages → Connect to Git → оберіть репозиторій.
   - Framework preset: `None`
   - Build command: залиште порожнім
   - Build output directory: `public`

   Cloudflare сам підхопить базу з `wrangler.toml` (binding `DB`). Якщо в Settings → Bindings її немає, додайте D1 binding вручну: назва `DB`, база `restart22`.

5. **Задайте пароль адмінки:** Settings → Variables and Secrets → додайте **Secret**:
   - `ADMIN_PASSWORD` — ваш пароль (обов'язково)
   - `ADMIN_USER` — логін (необов'язково, за замовчуванням `admin`)

   Після цього зробіть Retry deployment, щоб змінні підхопилися.

6. Готово: сайт на `https://<проєкт>.pages.dev`, адмінка на `https://<проєкт>.pages.dev/admin`. Власний домен: Custom domains → Set up a domain.

Далі кожен `git push` у main автоматично деплоїть сайт.

## Локальний запуск

```bash
npx wrangler d1 execute restart22 --local --file=schema.sql
cp .dev.vars.example .dev.vars     # пароль адмінки для локальної розробки
npx wrangler pages dev
```
Відкрийте http://localhost:8788 і http://localhost:8788/admin

## Адмінка

- **Анкети:** таблиця з фільтрами (статус, позначки, що мотивує, формат спілкування), пошук, експорт CSV, копіювання ніків відфільтрованих людей.
- **Картка анкети:** усі 15 відповідей, статус (нова / прийнята / резерв / відхилена), назва чату, нотатка, кнопка «Написати в Telegram».
- **Чати:** прийняті учасники, згруповані за полем «Чат». Попереджає, якщо в чаті немає жодного активного учасника або змішані «жорсткий пінок» і «спокійна підтримка».

Автоматичні позначки:
- **Пріоритет** — готовий(а) на 100% або «боюся зірватися», не обрав(ла) «часто кидаю справу», відповіді на питання 7 і 10 довші за 40 символів.
- **Ризик** — «не впевнений(а)» або «часто кидаю справу».
- **До 18** — вік менше 18.

Правила позначок — функція `flags()` у `public/admin/admin.js`.

## Як змінити питання

Усі тексти питань і варіантів — у `public/questions.js`. Текст (`title`, `label`) можна міняти вільно. Значення `v` краще не чіпати: вони вже лежать у базі. Якщо додаєте нове питання, додайте й колонку в `schema.sql` та в базу:
```bash
npx wrangler d1 execute restart22 --remote --command "ALTER TABLE responses ADD COLUMN new_q TEXT NOT NULL DEFAULT ''"
```

## Захист і дані

- Один Telegram-нік = одна анкета (повторна відправка отримає повідомлення, що анкету вже отримано).
- Від простих ботів захищає приховане поле-пастка. Якщо почнеться спам, наступний крок — Cloudflare Turnstile.
- Адмінка закрита паролем (Basic Auth). Для команди надійніше поставити зверху Cloudflare Access (Zero Trust → Access → Applications, шлях `/admin*` і `/api/admin*`), тоді вхід буде через пошту.
- Резервна копія бази: `npx wrangler d1 export restart22 --remote --output=backup.sql`
