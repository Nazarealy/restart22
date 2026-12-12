// GET /api/admin/responses — усі анкети (нові зверху)
export async function onRequestGet({ env }) {
  const { results } = await env.DB.prepare('SELECT * FROM responses ORDER BY id DESC').all();
  for (const r of results) {
    try { r.spheres = JSON.parse(r.spheres); } catch { r.spheres = []; }
  }
  return Response.json({ ok: true, items: results });
}
