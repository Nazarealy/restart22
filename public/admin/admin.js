import { QUESTIONS } from '/questions.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const Q = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]));
const label = (qid, v) => Q[qid]?.options?.find((o) => o.v === v)?.label ?? v ?? '';
const STATUS = { new: 'Нова', approved: 'Прийнята', waitlist: 'Резерв', rejected: 'Відхилена' };

let items = [];
let current = null;

/* ---------- Позначки для відбору ---------- */

function flags(r) {
  const f = [];
  const solid = (s) => (s || '').trim().length >= 40;
  if (['full', 'afraid'].includes(r.readiness) && r.setback !== 'quit' && solid(r.tried_before) && solid(r.why_now)) f.push('priority');
  if (r.readiness === 'unsure' || r.setback === 'quit') f.push('risk');
  if (r.age < 18) f.push('minor');
  return f;
}
const FLAG_TEXT = { priority: 'Пріоритет', risk: 'Ризик', minor: 'До 18' };

/* ---------- Дрібні помічники ---------- */

function el(tag, attrs = {}, children = []) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') n.className = v;
    else if (k === 'text') n.textContent = v;
    else n.setAttribute(k, v);
  }
  for (const c of [].concat(children)) if (c != null) n.append(c);
  return n;
}
const fmtDate = (iso) => {
  const d = new Date(iso);
  return isNaN(d) ? iso : d.toLocaleString('uk-UA', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
};
const tgUrl = (nick) => `https://t.me/${String(nick).replace(/^@/, '')}`;

async function api(path, opts = {}) {
  const res = await fetch(path, { headers: { 'Content-Type': 'application/json' }, ...opts });
  if (res.status === 401) { location.reload(); throw new Error('Потрібен вхід'); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.ok) throw new Error(data.error || `Помилка сервера (${res.status})`);
  return data;
}

/* ---------- Завантаження ---------- */

async function load() {
  try {
    const data = await api('/api/admin/responses');
    items = data.items;
    renderAll();
  } catch (e) {
    $('[data-count]').textContent = `Не вдалося завантажити анкети: ${e.message}`;
  }
}

function renderAll() {
  renderStats();
  renderList();
  renderChats();
  const groups = [...new Set(items.map((r) => r.chat_group).filter(Boolean))].sort();
  $('[data-chat-list]').replaceChildren(...groups.map((g) => el('option', { value: g })));
}

function renderStats() {
  const c = (fn) => items.filter(fn).length;
  const stats = [
    ['Усього анкет', items.length],
    ['Нові', c((r) => r.status === 'new')],
    ['Прийняті', c((r) => r.status === 'approved')],
    ['Резерв', c((r) => r.status === 'waitlist')],
    ['Пріоритет серед нових', c((r) => r.status === 'new' && flags(r).includes('priority'))],
  ];
  $('[data-stats]').replaceChildren(...stats.map(([t, n]) => el('div', { class: 'stat' }, [el('b', { text: String(n) }), el('span', { text: t })])));
}

/* ---------- Фільтри ---------- */

function fillSelect(sel, qid, allText) {
  sel.append(el('option', { value: '', text: allText }));
  Q[qid].options.forEach((o) => sel.append(el('option', { value: o.v, text: o.label })));
}
fillSelect($('[data-f="support_style"]'), 'support_style', 'Що мотивує: усі');
fillSelect($('[data-f="comm_style"]'), 'comm_style', 'Формат: усі');

function filtered() {
  const f = Object.fromEntries($$('[data-f]').map((i) => [i.dataset.f, i.value.trim().toLowerCase()]));
  return items.filter((r) => {
    if (f.status && r.status !== f.status) return false;
    if (f.support_style && r.support_style !== f.support_style) return false;
    if (f.comm_style && r.comm_style !== f.comm_style) return false;
    if (f.flag === 'nochat' && !(r.status === 'approved' && !r.chat_group)) return false;
    if (f.flag && f.flag !== 'nochat' && !flags(r).includes(f.flag)) return false;
    if (f.q) {
      const hay = [r.name, r.telegram, r.dissatisfied, r.tried_before, r.why_now, r.admin_note, r.chat_group].join(' ').toLowerCase();
      if (!hay.includes(f.q)) return false;
    }
    return true;
  });
}
$$('[data-f]').forEach((i) => i.addEventListener('input', renderList));

/* ---------- Таблиця ---------- */

function renderList() {
  const list = filtered();
  $('[data-count]').textContent = `Показано ${list.length} з ${items.length}. Натисніть на рядок, щоб відкрити анкету.`;
  $('[data-empty]').hidden = list.length > 0;
  $('[data-rows]').replaceChildren(...list.map((r) => {
    const tr = el('tr', { tabindex: '0', 'data-id': r.id }, [
      el('td', { class: 'nowrap muted', text: fmtDate(r.created_at) }),
      el('td', {}, [document.createTextNode(r.name), el('span', { class: 'muted', text: `, ${r.age}` })]),
      el('td', { class: 'nowrap' }, el('a', { class: 'tg', href: tgUrl(r.telegram), target: '_blank', rel: 'noopener', text: r.telegram })),
      el('td', { text: label('readiness', r.readiness) }),
      el('td', {}, flags(r).map((f) => el('span', { class: `tag tag-${f}`, text: FLAG_TEXT[f] }))),
      el('td', { text: label('support_style', r.support_style) }),
      el('td', { text: label('comm_style', r.comm_style) }),
      el('td', { text: label('chat_role', r.chat_role) }),
      el('td', { class: 'nowrap', text: label('energy_peak', r.energy_peak) }),
      el('td', {}, el('span', { class: `status st-${r.status}`, text: STATUS[r.status] || r.status })),
      el('td', { class: 'nowrap', text: r.chat_group || '—' }),
    ]);
    return tr;
  }));
}

$('[data-rows]').addEventListener('click', (e) => {
  if (e.target.closest('a')) return;
  const tr = e.target.closest('tr[data-id]');
  if (tr) openDrawer(Number(tr.dataset.id));
});
$('[data-rows]').addEventListener('keydown', (e) => {
  const tr = e.target.closest('tr[data-id]');
  if (tr && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openDrawer(Number(tr.dataset.id)); }
});

/* ---------- Чати ---------- */

function renderChats() {
  const approved = items.filter((r) => r.status === 'approved');
  const groups = new Map();
  for (const r of approved) {
    const g = r.chat_group || 'Без чату';
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g).push(r);
  }
  const names = [...groups.keys()].sort((a, b) => (a === 'Без чату') - (b === 'Без чату') || a.localeCompare(b, 'uk', { numeric: true }));
  if (!names.length) {
    $('[data-chats]').replaceChildren(el('p', { class: 'empty', text: 'Поки немає прийнятих учасників. Прийміть анкети на вкладці «Анкети».' }));
    return;
  }
  $('[data-chats]').replaceChildren(...names.map((g) => {
    const m = groups.get(g);
    const active = m.filter((r) => ['initiator', 'supporter'].includes(r.chat_role)).length;
    const styles = new Set(m.map((r) => r.support_style));
    const warns = [];
    if (g !== 'Без чату') {
      if (!active) warns.push('Немає жодного активного учасника, чат може затихнути.');
      if (styles.has('push') && styles.has('calm')) warns.push('Змішані «жорсткий пінок» і «спокійна підтримка».');
    }
    return el('article', { class: 'chat' }, [
      el('h3', { text: `${g} (${m.length})` }),
      el('p', { class: 'chat-meta', text: `Активних: ${active}. Ранкових: ${m.filter((r) => r.energy_peak === 'morning').length}. Нічних: ${m.filter((r) => r.energy_peak === 'night').length}.` }),
      ...warns.map((w) => el('p', { class: 'chat-warn', text: w })),
      el('ul', {}, m.map((r) => el('li', { 'data-id': r.id, tabindex: '0' }, [
        el('span', { text: `${r.name} ${r.telegram}` }),
        el('small', { text: `${label('support_style', r.support_style)}; ${label('comm_style', r.comm_style)}` }),
      ]))),
    ]);
  }));
}
$('[data-chats]').addEventListener('click', (e) => {
  const li = e.target.closest('li[data-id]');
  if (li) openDrawer(Number(li.dataset.id));
});

/* ---------- Картка анкети ---------- */

const drawer = $('[data-drawer]');
const scrim = $('[data-scrim]');

function answerText(q, r) {
  switch (q.type) {
    case 'name_age': return `${r.name}, ${r.age}`;
    case 'telegram': return r.telegram;
    case 'scale': return `${r[q.id]} з ${q.max}`;
    case 'checkbox': return (r[q.id] || []).map((v) => label(q.id, v)).join(', ');
    case 'radio': return label(q.id, r[q.id]);
    default: return r[q.id];
  }
}

function openDrawer(id) {
  const r = items.find((x) => x.id === id);
  if (!r) return;
  current = r;
  $('[data-d-title]').textContent = `${r.name}, ${r.age}`;
  $('[data-d-sub]').textContent = `${r.telegram}. Надіслано ${fmtDate(r.created_at)}${r.country ? `, ${r.country}` : ''}.`;
  $$('input[name="d-status"]').forEach((i) => { i.checked = i.value === r.status; });
  $('[data-d-chat]').value = r.chat_group || '';
  $('[data-d-note]').value = r.admin_note || '';
  $('[data-d-tg]').href = tgUrl(r.telegram);
  $('[data-save-msg]').textContent = '';
  $('[data-d-answers]').replaceChildren(...QUESTIONS.map((q, i) => el('div', {}, [
    el('dt', {}, [el('b', { text: String(i + 1) }), document.createTextNode(q.title)]),
    el('dd', { text: answerText(q, r) }),
  ])));
  const f = flags(r);
  if (f.length) $('[data-d-answers]').prepend(el('div', {}, f.map((x) => el('span', { class: `tag tag-${x}`, text: FLAG_TEXT[x] }))));

  drawer.classList.add('is-open');
  drawer.setAttribute('aria-hidden', 'false');
  scrim.hidden = false;
  $('[data-close]').focus();
}

function closeDrawer() {
  drawer.classList.remove('is-open');
  drawer.setAttribute('aria-hidden', 'true');
  scrim.hidden = true;
  current = null;
}
$('[data-close]').addEventListener('click', closeDrawer);
scrim.addEventListener('click', closeDrawer);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && current) closeDrawer(); });

$('[data-save]').addEventListener('click', async () => {
  if (!current) return;
  const msg = $('[data-save-msg]');
  const body = {
    status: $('input[name="d-status"]:checked')?.value || current.status,
    chat_group: $('[data-d-chat]').value,
    admin_note: $('[data-d-note]').value,
  };
  try {
    const { item } = await api(`/api/admin/responses/${current.id}`, { method: 'PATCH', body: JSON.stringify(body) });
    Object.assign(current, item);
    msg.className = 'save-msg';
    msg.textContent = 'Збережено';
    renderAll();
  } catch (e) {
    msg.className = 'save-msg is-error';
    msg.textContent = e.message;
  }
});

$('[data-delete]').addEventListener('click', async () => {
  if (!current) return;
  if (!confirm(`Видалити анкету ${current.telegram} назавжди?`)) return;
  try {
    await api(`/api/admin/responses/${current.id}`, { method: 'DELETE' });
    items = items.filter((x) => x.id !== current.id);
    closeDrawer();
    renderAll();
  } catch (e) {
    $('[data-save-msg]').className = 'save-msg is-error';
    $('[data-save-msg]').textContent = e.message;
  }
});

/* ---------- Експорт і копіювання ---------- */

$('[data-export]').addEventListener('click', () => {
  const list = filtered();
  const head = ['id', 'Дата', 'Статус', 'Чат', 'Позначки', ...QUESTIONS.map((q, i) => `${i + 1}. ${q.short}`), 'Нотатка'];
  const rows = list.map((r) => [
    r.id, r.created_at, STATUS[r.status] || r.status, r.chat_group, flags(r).map((f) => FLAG_TEXT[f]).join(', '),
    ...QUESTIONS.map((q) => answerText(q, r)), r.admin_note,
  ]);
  const esc = (v) => {
    let s = String(v ?? '');
    if (/^[=+\-@]/.test(s)) s = "'" + s; // захист від формул в Excel
    return `"${s.replace(/"/g, '""')}"`;
  };
  const csv = '﻿' + [head, ...rows].map((row) => row.map(esc).join(';')).join('\r\n');
  const a = el('a', { href: URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })), download: `restart22-ankety-${new Date().toISOString().slice(0, 10)}.csv` });
  document.body.append(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
});

$('[data-copy-nicks]').addEventListener('click', async (e) => {
  const nicks = filtered().map((r) => r.telegram).join('\n');
  const btn = e.currentTarget;
  try {
    await navigator.clipboard.writeText(nicks);
    btn.textContent = 'Скопійовано';
  } catch {
    btn.textContent = 'Не вдалося скопіювати';
  }
  setTimeout(() => { btn.textContent = 'Копіювати ніки'; }, 1800);
});

/* ---------- Вкладки ---------- */

$$('[data-tab]').forEach((t) => t.addEventListener('click', () => {
  $$('[data-tab]').forEach((x) => { x.classList.toggle('is-on', x === t); x.setAttribute('aria-selected', String(x === t)); });
  $$('[data-view]').forEach((v) => { v.hidden = v.dataset.view !== t.dataset.tab; });
}));
$('[data-reload]').addEventListener('click', load);

load();
