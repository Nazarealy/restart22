import { QUESTIONS, TEXT_MIN, TEXT_MAX, TELEGRAM_RE, normalizeTelegram } from '../../public/questions.js';

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });

const fail = (error, field, status = 400) => json({ ok: false, error, field }, status);

const allowed = (q) => new Set(q.options.map((o) => o.v));

export async function onRequestPost({ request, env }) {
  if (!env.DB) return fail('База даних не підключена до проєкту (binding DB).', null, 500);

  let body;
  try {
    body = await request.json();
  } catch {
    return fail('Некоректний запит.', null);
  }

  // пастка для ботів: справжня людина це поле не заповнює
  if (body.website) return json({ ok: true });

  const row = {};
  for (const q of QUESTIONS) {
    switch (q.type) {
      case 'name_age': {
        const name = String(body.name || '').trim().slice(0, 80);
        const age = Number(body.age);
        if (!name) return fail("Вкажіть ім'я.", 'name_age');
        if (!Number.isInteger(age) || age < 14 || age > 99) return fail('Вкажіть вік числом.', 'name_age');
        row.name = name;
        row.age = age;
        break;
      }
      case 'telegram': {
        const nick = normalizeTelegram(body.telegram);
        if (!TELEGRAM_RE.test(nick)) return fail('Некоректний нікнейм Telegram.', 'telegram');
        row.telegram = nick;
        break;
      }
      case 'text': {
        const t = String(body[q.id] || '').trim();
        if (t.length < TEXT_MIN) return fail('Відповідь на питання занадто коротка.', q.id);
        row[q.id] = t.slice(0, TEXT_MAX);
        break;
      }
      case 'scale': {
        const n = Number(body[q.id]);
        if (!Number.isInteger(n) || n < q.min || n > q.max) return fail('Оберіть значення на шкалі.', q.id);
        row[q.id] = n;
        break;
      }
      case 'checkbox': {
        const ok = allowed(q);
        const list = [...new Set([].concat(body[q.id] || []).map(String))].filter((v) => ok.has(v));
        if (!list.length || list.length > (q.maxChoices || q.options.length)) return fail('Оберіть варіанти відповіді.', q.id);
        row[q.id] = JSON.stringify(list);
        break;
      }
      case 'radio': {
        const v = String(body[q.id] || '');
        if (!allowed(q).has(v)) return fail('Оберіть варіант відповіді.', q.id);
        row[q.id] = v;
        break;
      }
    }
  }
  if (body.consent !== true) return fail('Потрібна згода на додавання в чат.', 'consent');

  row.consent = 1;
  row.user_agent = (request.headers.get('User-Agent') || '').slice(0, 300);
  row.country = request.cf?.country || null;

  const cols = Object.keys(row);
  const sql = `INSERT INTO responses (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`;

  try {
    await env.DB.prepare(sql).bind(...cols.map((c) => row[c])).run();
  } catch (err) {
    if (String(err.message || err).includes('UNIQUE')) {
      return fail(`Анкету від ${row.telegram} уже отримано. Якщо хочеш щось змінити, напиши організаторам у Telegram.`, 'telegram', 409);
    }
    console.error('D1 insert failed', err);
    return fail('Не вдалося зберегти анкету. Спробуй ще раз за хвилину.', null, 500);
  }

  return json({ ok: true });
}

export const onRequest = () => fail('Метод не підтримується.', null, 405);
