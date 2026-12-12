import { BLOCKS, QUESTIONS, TEXT_MIN, TEXT_MAX, TELEGRAM_RE, normalizeTelegram } from './questions.js';

const DRAFT_KEY = 'restart22-draft-v1';
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const form = $('[data-form]');
const qWrap = $('[data-questions]');
const nav = $('[data-nav]');
const sidebar = $('#sidebar');
const scrim = $('[data-scrim]');
const menuBtn = $('[data-menu-toggle]');

/* ---------- Рендер ---------- */

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else node.setAttribute(k, v === true ? '' : v);
  }
  for (const c of [].concat(children)) if (c) node.append(c);
  return node;
}

function optionList(q, type) {
  const wrap = el('div', { class: 'opts' + (q.options.length > 5 ? ' opts-2' : ''), role: type === 'radio' ? 'radiogroup' : 'group', 'aria-labelledby': `t-${q.id}` });
  q.options.forEach((o) => {
    wrap.append(el('label', { class: 'opt' }, [
      el('input', { type, name: q.id, value: o.v }),
      el('span', { text: o.label }),
    ]));
  });
  return wrap;
}

function renderBody(q) {
  switch (q.type) {
    case 'name_age':
      return el('div', { class: 'row-2' }, [
        el('label', { class: 'field' }, [
          el('span', { class: 'field-label', text: "Ім'я" }),
          el('input', { class: 'input', name: 'name', type: 'text', autocomplete: 'given-name', maxlength: 80, placeholder: 'Олена' }),
        ]),
        el('label', { class: 'field' }, [
          el('span', { class: 'field-label', text: 'Вік' }),
          el('input', { class: 'input', name: 'age', type: 'number', inputmode: 'numeric', min: 14, max: 99, placeholder: '27' }),
        ]),
      ]);
    case 'telegram':
      return el('label', { class: 'field' }, [
        el('span', { class: 'sr-only', text: 'Нікнейм у Telegram' }),
        el('input', { class: 'input', name: 'telegram', type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', maxlength: 64, placeholder: '@username', 'aria-describedby': `h-${q.id}` }),
      ]);
    case 'text':
      return el('div', {}, [
        el('textarea', { class: 'textarea', name: q.id, maxlength: TEXT_MAX, rows: 4, 'aria-labelledby': `t-${q.id}`, placeholder: 'Напиши кілька речень' }),
        el('p', { class: 'counter', 'data-counter': q.id, 'aria-hidden': 'true' }),
      ]);
    case 'scale': {
      const row = el('div', { class: 'scale-row', role: 'radiogroup', 'aria-labelledby': `t-${q.id}` });
      for (let i = q.min; i <= q.max; i++) {
        row.append(el('label', { class: 'opt' }, [
          el('input', { type: 'radio', name: q.id, value: String(i), 'aria-label': `${i} з ${q.max}` }),
          el('span', { text: String(i) }),
        ]));
      }
      return el('div', { class: 'scale' }, [
        row,
        el('div', { class: 'scale-ends', 'aria-hidden': 'true' }, [el('span', { text: `1 — ${q.scaleLabels[0]}` }), el('span', { text: `10 — ${q.scaleLabels[1]}` })]),
      ]);
    }
    case 'radio': return optionList(q, 'radio');
    case 'checkbox': return optionList(q, 'checkbox');
  }
}

function render() {
  let n = 0;
  BLOCKS.forEach((b) => {
    qWrap.append(el('div', { class: 'block-head' }, [
      el('h3', { text: b.title }),
      b.note ? el('p', { text: b.note }) : null,
    ]));
    nav.append(el('p', { class: 'nav-block', text: b.title }));

    QUESTIONS.filter((q) => q.block === b.id).forEach((q) => {
      n += 1;
      q.n = n;
      qWrap.append(el('section', { class: 'q', id: `q-${q.id}`, 'data-q': q.id }, [
        el('div', { class: 'q-num', text: String(n).padStart(2, '0'), 'aria-hidden': 'true' }),
        el('div', {}, [
          el('h4', { class: 'q-title', id: `t-${q.id}`, text: q.title }),
          q.hint ? el('p', { class: 'q-hint', id: `h-${q.id}`, text: q.hint }) : null,
          el('div', { class: 'q-body' }, renderBody(q)),
          el('p', { class: 'q-error', 'data-error-for': q.id, role: 'alert' }),
        ]),
      ]));
      nav.append(el('a', { class: 'nav-link', href: `#q-${q.id}`, 'data-target': q.id }, [
        el('span', { class: 'nav-num', text: String(n) }),
        el('span', { text: q.short }),
      ]));
    });
  });
}

/* ---------- Значення та перевірка ---------- */

function readValues() {
  const fd = new FormData(form);
  const v = {};
  for (const q of QUESTIONS) {
    if (q.type === 'name_age') {
      v.name = (fd.get('name') || '').trim();
      v.age = (fd.get('age') || '').trim();
    } else if (q.type === 'checkbox') {
      v[q.id] = fd.getAll(q.id);
    } else {
      v[q.id] = (fd.get(q.id) || '').toString().trim();
    }
  }
  v.consent = fd.get('consent') === 'on';
  v.website = (fd.get('website') || '').toString();
  return v;
}

// Повертає текст помилки або '' якщо все добре
function check(q, v) {
  switch (q.type) {
    case 'name_age': {
      if (!v.name) return "Напиши своє ім'я.";
      const age = Number(v.age);
      if (!v.age || !Number.isInteger(age) || age < 14 || age > 99) return 'Вкажи вік числом.';
      return '';
    }
    case 'telegram': {
      const nick = normalizeTelegram(v.telegram);
      if (!nick) return 'Вкажи нікнейм у Telegram.';
      if (!TELEGRAM_RE.test(nick)) return 'Нікнейм має бути у форматі @username: латиниця, цифри або _, від 5 символів.';
      return '';
    }
    case 'text':
      if (v[q.id].length < TEXT_MIN) return 'Напиши хоча б одне речення.';
      return '';
    case 'checkbox':
      if (!v[q.id].length) return 'Обери хоча б один варіант.';
      return '';
    default:
      return v[q.id] ? '' : 'Обери один варіант.';
  }
}

function isAnswered(q, v) { return check(q, v) === ''; }

let showErrors = false;

function refresh() {
  const v = readValues();
  let answered = 0;
  for (const q of QUESTIONS) {
    const ok = isAnswered(q, v);
    if (ok) answered += 1;
    const section = $(`#q-${q.id}`);
    const link = $(`.nav-link[data-target="${q.id}"]`);
    section.classList.toggle('is-answered', ok);
    link.classList.toggle('is-answered', ok);
    const msg = showErrors ? check(q, v) : '';
    section.classList.toggle('is-invalid', !!msg);
    link.classList.toggle('is-invalid', !!msg);
    $(`[data-error-for="${q.id}"]`).textContent = msg;
  }
  $$('[data-answered]').forEach((n) => { n.textContent = answered; });
  $$('[data-progress-fill]').forEach((n) => { n.style.width = `${(answered / QUESTIONS.length) * 100}%`; });

  // обмеження «до 2 варіантів»
  for (const q of QUESTIONS.filter((x) => x.type === 'checkbox' && x.maxChoices)) {
    const boxes = $$(`input[name="${q.id}"]`);
    const full = boxes.filter((b) => b.checked).length >= q.maxChoices;
    boxes.forEach((b) => { b.disabled = full && !b.checked; });
  }
  // лічильники символів
  $$('[data-counter]').forEach((c) => {
    const len = v[c.dataset.counter].length;
    c.textContent = len ? `${len} / ${TEXT_MAX}` : '';
  });
  if (showErrors) $('[data-error-for="consent"]').textContent = v.consent ? '' : 'Без згоди ми не зможемо додати тебе в чат.';
  return v;
}

/* ---------- Чернетка ---------- */

function saveDraft() {
  try {
    const v = readValues();
    delete v.website;
    localStorage.setItem(DRAFT_KEY, JSON.stringify(v));
  } catch { /* приватний режим тощо — без чернетки */ }
}

function loadDraft() {
  let v;
  try { v = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null'); } catch { v = null; }
  if (!v) return;
  for (const [k, val] of Object.entries(v)) {
    if (k === 'consent') { form.elements.consent.checked = !!val; continue; }
    const fields = $$(`[name="${k}"]`, form);
    if (!fields.length) continue;
    if (fields[0].type === 'radio' || fields[0].type === 'checkbox') {
      const set = new Set([].concat(val));
      fields.forEach((f) => { f.checked = set.has(f.value); });
    } else {
      fields[0].value = val ?? '';
    }
  }
}

/* ---------- Активне питання в навігації ---------- */

function setActive(id) {
  $$('.nav-link').forEach((l) => l.classList.toggle('is-active', l.dataset.target === id));
  $$('.q').forEach((s) => s.classList.toggle('is-active', s.dataset.q === id));
  const link = $(`.nav-link[data-target="${id}"]`);
  if (link) {
    // прокручуємо лише сам список, не всю сторінку
    const top = link.offsetTop - nav.offsetTop;
    if (top < nav.scrollTop + 8 || top + link.offsetHeight > nav.scrollTop + nav.clientHeight - 8) {
      nav.scrollTo({ top: top - nav.clientHeight / 2 + link.offsetHeight / 2, behavior: 'smooth' });
    }
  }
}

function trackActive() {
  const targets = [...$$('[data-section]'), ...$$('.q'), $('#submit')];
  let current = null;
  const pick = () => {
    // активним вважаємо блок, що перетинає лінію на 35% висоти екрана
    const line = window.innerHeight * 0.35;
    let found = null;
    for (const t of targets) {
      const r = t.getBoundingClientRect();
      if (r.top <= line && r.bottom > line) { found = t; break; }
    }
    let id = null;
    if (found) id = found.dataset.q || (found.id === 'submit' ? null : 'about');
    if (found && found.id === 'submit') id = QUESTIONS[QUESTIONS.length - 1].id;
    if (id !== current) { current = id; setActive(id); }
  };
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { ticking = false; pick(); });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  pick();
}

/* ---------- Мобільне меню ---------- */

function setMenu(open) {
  sidebar.classList.toggle('is-open', open);
  scrim.hidden = !open;
  menuBtn.setAttribute('aria-expanded', String(open));
  document.body.style.overflow = open ? 'hidden' : '';
}
menuBtn.addEventListener('click', () => setMenu(!sidebar.classList.contains('is-open')));
scrim.addEventListener('click', () => setMenu(false));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
sidebar.addEventListener('click', (e) => {
  if (e.target.closest('a')) setMenu(false);
});

/* ---------- Hero: 22 дні з хаосу в систему ---------- */

function heroDays() {
  const box = $('[data-days]');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  for (let i = 1; i <= 22; i++) {
    const d = el('div', { class: 'day' + (i === 22 ? ' is-finish' : ''), text: String(i) });
    d.style.setProperty('--i', i);
    d.style.setProperty('--tx', `${Math.round((Math.random() - 0.5) * 220)}%`);
    d.style.setProperty('--ty', `${Math.round((Math.random() - 0.5) * 260)}%`);
    d.style.setProperty('--r', `${Math.round((Math.random() - 0.5) * 120)}deg`);
    box.append(d);
  }
  if (reduce) return;
  box.classList.add('is-chaos');
  // один раз: розкидані дні збираються в сітку
  setTimeout(() => box.classList.remove('is-chaos'), 450);
}

/* ---------- Відправка ---------- */

const statusEl = $('[data-form-status]');
const submitBtn = $('[data-submit]');

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  showErrors = true;
  const v = refresh();

  const firstBad = QUESTIONS.find((q) => !isAnswered(q, v));
  if (firstBad) {
    statusEl.textContent = 'Заповни питання, позначені червоним.';
    statusEl.className = 'form-status is-error';
    const s = $(`#q-${firstBad.id}`);
    s.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const focusable = s.querySelector('input:not([disabled]), textarea');
    if (focusable) setTimeout(() => focusable.focus({ preventScroll: true }), 400);
    return;
  }
  if (!v.consent) {
    statusEl.textContent = 'Постав позначку згоди, щоб надіслати анкету.';
    statusEl.className = 'form-status is-error';
    form.elements.consent.focus();
    return;
  }

  const payload = { ...v, telegram: normalizeTelegram(v.telegram), age: Number(v.age) };
  submitBtn.disabled = true;
  submitBtn.textContent = 'Надсилаємо…';
  statusEl.textContent = '';
  statusEl.className = 'form-status';

  try {
    const res = await fetch('/api/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) throw new Error(data.error || 'Сервер не прийняв анкету. Спробуй ще раз за хвилину.');

    try { localStorage.removeItem(DRAFT_KEY); } catch { /* */ }
    form.hidden = true;
    const done = $('[data-done]');
    $('[data-done-nick]').textContent = payload.telegram;
    done.hidden = false;
    done.scrollIntoView({ behavior: 'smooth', block: 'center' });
    done.focus({ preventScroll: true });
  } catch (err) {
    statusEl.textContent = err.message === 'Failed to fetch'
      ? 'Немає зʼєднання з сервером. Перевір інтернет і натисни ще раз.'
      : err.message;
    statusEl.className = 'form-status is-error';
    submitBtn.disabled = false;
    submitBtn.textContent = 'Надіслати анкету';
  }
});

/* ---------- Старт ---------- */

render();
loadDraft();
refresh();
heroDays();
trackActive();

form.addEventListener('input', () => { refresh(); saveDraft(); });
form.addEventListener('change', () => { refresh(); saveDraft(); });
// нормалізуємо нік, коли людина виходить із поля
form.elements.telegram.addEventListener('blur', (e) => {
  const n = normalizeTelegram(e.target.value);
  if (n) e.target.value = n;
  refresh(); saveDraft();
});
