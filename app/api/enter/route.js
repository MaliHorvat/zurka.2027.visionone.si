import { getSettings, dbConfigured } from '@/lib/db';
import { ACCESS_COOKIE, accessToken, cookieOpts, fail, json, normCode, sleep } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  if (!dbConfigured()) return fail('Žurka se še pripravlja.', 503);
  const { code } = await req.json().catch(() => ({}));
  const settings = await getSettings();
  if (!settings.access_code || normCode(code) !== normCode(settings.access_code)) {
    await sleep(700);
    return fail('Napačna koda.', 401);
  }
  const res = json({ ok: true });
  res.cookies.set(ACCESS_COOKIE, accessToken(settings.access_code), cookieOpts);
  return res;
}
