import { ADMIN_COOKIE, cookieOpts, fail, json, safeEqual, sign, sleep } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  const pass = process.env.ADMIN_PASSWORD;
  if (!pass) return fail('ADMIN_PASSWORD v Vercelu še ni nastavljen.', 503);
  const { password } = await req.json().catch(() => ({}));
  if (!safeEqual(password, pass)) {
    await sleep(900);
    return fail('Napačno geslo.', 401);
  }
  const res = json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, sign('admin'), { ...cookieOpts, maxAge: 60 * 60 * 24 * 14 });
  return res;
}

export async function DELETE() {
  const res = json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, '', { ...cookieOpts, maxAge: 0 });
  return res;
}
