// PATCH  /api/admin/responses/:id — змінити статус, чат, нотатку
// DELETE /api/admin/responses/:id — видалити анкету

const STATUSES = new Set(['new', 'approved', 'waitlist', 'rejected']);

const bad = (error, status = 400) => Response.json({ ok: false, error }, { status });

function idFrom(params) {
  const id = Number(params.id);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function onRequestPatch({ request, env, params }) {
  const id = idFrom(params);
  if (!id) return bad('Некоректний id.');

  let body;
  try { body = await request.json(); } catch { return bad('Некоректний запит.'); }

  const sets = [];
  const vals = [];
  if ('status' in body) {
    if (!STATUSES.has(body.status)) return bad('Невідомий статус.');
    sets.push('status = ?'); vals.push(body.status);
  }
  if ('chat_group' in body) { sets.push('chat_group = ?'); vals.push(String(body.chat_group || '').trim().slice(0, 60)); }
  if ('admin_note' in body) { sets.push('admin_note = ?'); vals.push(String(body.admin_note || '').slice(0, 2000)); }
  if (!sets.length) return bad('Немає що змінювати.');

  sets.push("updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')");
  const res = await env.DB.prepare(`UPDATE responses SET ${sets.join(', ')} WHERE id = ?`).bind(...vals, id).run();
  if (!res.meta.changes) return bad('Анкету не знайдено.', 404);

  const row = await env.DB.prepare('SELECT * FROM responses WHERE id = ?').bind(id).first();
  try { row.spheres = JSON.parse(row.spheres); } catch { row.spheres = []; }
  return Response.json({ ok: true, item: row });
}

export async function onRequestDelete({ env, params }) {
  const id = idFrom(params);
  if (!id) return bad('Некоректний id.');
  const res = await env.DB.prepare('DELETE FROM responses WHERE id = ?').bind(id).run();
  if (!res.meta.changes) return bad('Анкету не знайдено.', 404);
  return Response.json({ ok: true });
}
