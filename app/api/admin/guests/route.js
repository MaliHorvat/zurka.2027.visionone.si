import { addGuest, listGuests, parseDataUrl } from '@/lib/db';
import { fail, json } from '@/lib/auth';
import { adminGuard } from '@/lib/guard';
import { LIMITS } from '@/lib/config';

export const dynamic = 'force-dynamic';

export async function GET() {
  const denied = await adminGuard();
  if (denied) return denied;
  return json({ guests: await listGuests() });
}

// { first_name, last_name, photo? }  ali  { bulk: "Ime Priimek\nIme Priimek" }
export async function POST(req) {
  const denied = await adminGuard();
  if (denied) return denied;
  const b = await req.json().catch(() => ({}));
  if (b.bulk) {
    const lines = String(b.bulk).split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 200);
    for (const line of lines) {
      const [first, ...rest] = line.split(/\s+/);
      await addGuest({ first_name: first.slice(0, LIMITS.name), last_name: rest.join(' ').slice(0, LIMITS.name) });
    }
    return json({ ok: true, added: lines.length });
  }
  const first = String(b.first_name || '').trim().slice(0, LIMITS.name);
  if (!first) return fail('Vpiši vsaj ime.');
  let img = null;
  if (b.photo) {
    img = parseDataUrl(b.photo, LIMITS.photoBytes);
    if (!img) return fail('Slika je prevelika ali v čudnem formatu.');
  }
  const id = await addGuest({
    first_name: first,
    last_name: String(b.last_name || '').trim().slice(0, LIMITS.name),
    photo: img?.data,
    mime: img?.mime,
  });
  return json({ ok: true, id });
}
