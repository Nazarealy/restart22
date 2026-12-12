// Basic Auth для адмінки. Логін і пароль беруться зі змінних середовища Cloudflare:
//   ADMIN_USER     (необов'язково, за замовчуванням "admin")
//   ADMIN_PASSWORD (обов'язково; без нього адмінка закрита для всіх)

function safeEqual(a, b) {
  const enc = new TextEncoder();
  const x = enc.encode(String(a));
  const y = enc.encode(String(b));
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] || 0) ^ (y[i] || 0);
  return diff === 0;
}

function decodeBasic(header) {
  if (!header || !header.startsWith('Basic ')) return null;
  try {
    const bin = atob(header.slice(6).trim());
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const text = new TextDecoder().decode(bytes); // підтримка паролів не лише латиницею
    const i = text.indexOf(':');
    if (i < 0) return null;
    return { user: text.slice(0, i), pass: text.slice(i + 1) };
  } catch {
    return null;
  }
}

export async function requireAdmin(context) {
  const { env, request } = context;
  const expectedUser = env.ADMIN_USER || 'admin';
  const expectedPass = env.ADMIN_PASSWORD;

  if (!expectedPass) {
    return new Response('Адмінку не налаштовано: додайте змінну ADMIN_PASSWORD у налаштуваннях проєкту Cloudflare Pages.', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }

  const creds = decodeBasic(request.headers.get('Authorization'));
  if (!creds || !safeEqual(creds.user, expectedUser) || !safeEqual(creds.pass, expectedPass)) {
    return new Response('Потрібен вхід', {
      status: 401,
      headers: {
        'WWW-Authenticate': 'Basic realm="RESTART 22 admin", charset="UTF-8"',
        'Content-Type': 'text/plain; charset=utf-8',
      },
    });
  }

  const res = await context.next();
  const out = new Response(res.body, res);
  out.headers.set('Cache-Control', 'no-store');
  out.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return out;
}
