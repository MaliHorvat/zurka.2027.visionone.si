import { getSettings, saveSettings } from '@/lib/db';
import { fail, json } from '@/lib/auth';
import { adminGuard } from '@/lib/guard';
import { SETTING_KEYS } from '@/lib/config';

export const dynamic = 'force-dynamic';

export async function GET() {
  const denied = await adminGuard();
  if (denied) return denied;
  return json({ settings: await getSettings() });
}

export async function PUT(req) {
  const denied = await adminGuard();
  if (denied) return denied;
  const b = await req.json().catch(() => ({}));
  const out = {};
  for (const k of SETTING_KEYS) if (b[k] !== undefined) out[k] = String(b[k]).trim().slice(0, 300);
  if (out.party_date && !/^\d{4}-\d{2}-\d{2}$/.test(out.party_date)) return fail('Datum mora biti oblike dd.mm.llll.');
  if (out.rsvp_deadline && !/^\d{4}-\d{2}-\d{2}$/.test(out.rsvp_deadline)) return fail('Rok za prijavo mora biti oblike dd.mm.llll.');
  if (out.party_time && !/^\d{2}:\d{2}$/.test(out.party_time)) return fail('Ura mora biti oblike HH:MM.');
  if ('access_code' in out && !out.access_code) return fail('Vstopna koda ne sme biti prazna.');
  await saveSettings(out);
  return json({ ok: true });
}
