import { getGuest, saveRsvp } from '@/lib/db';
import { fail, hashPin, json, safeEqual, sleep } from '@/lib/auth';
import { portalGuard } from '@/lib/guard';
import { LIMITS } from '@/lib/config';
import { STAY_LEVELS, isoToSl, rsvpClosed, titleFor } from '@/lib/fun';

export const dynamic = 'force-dynamic';

const txt = (v, max) => String(v ?? '').trim().slice(0, max);

export async function POST(req) {
  const g = await portalGuard();
  if (g.resp) return g.resp;
  if (rsvpClosed(g.settings)) {
    return fail(`Prijave so se zaprle ${isoToSl(g.settings.rsvp_deadline)}. Za spremembe pokliči gazdo. 📞`, 403);
  }
  const b = await req.json().catch(() => ({}));
  const guest = await getGuest(b.id);
  if (!guest) return fail('Tega gosta ni na seznamu.', 404);

  const pin = String(b.pin ?? '').trim();
  if (!/^\d{4}$/.test(pin)) return fail('PIN mora imeti točno 4 številke.');
  let newPinHash = null;
  if (guest.pin_hash) {
    if (!safeEqual(hashPin(guest.id, pin), guest.pin_hash)) {
      await sleep(800);
      return fail('Napačen PIN. Če si ga pozabil, se pritoži pri organizatorju. 🙃', 403);
    }
  } else {
    newPinHash = hashPin(guest.id, pin);
  }

  if (b.status !== 'yes' && b.status !== 'no') return fail('Izberi, ali prideš.');
  const yes = b.status === 'yes';
  let stay = null;
  if (yes) {
    stay = Number(b.stay);
    if (!Number.isInteger(stay) || stay < 0 || stay >= STAY_LEVELS.length) stay = 3;
  }
  const data = {
    status: b.status,
    wish_party: yes ? txt(b.wish_party, LIMITS.wish) : '',
    wish_2027: txt(b.wish_2027, LIMITS.wish),
    brings: yes ? txt(b.brings, LIMITS.brings) : '',
    plus_one: '',
    stay,
  };
  await saveRsvp(guest.id, data, newPinHash);
  return json({ ok: true, title: titleFor({ ...data }) });
}
