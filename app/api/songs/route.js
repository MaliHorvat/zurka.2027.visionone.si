import { addSong, getGuest, listSongs, validVoter } from '@/lib/db';
import { fail, json } from '@/lib/auth';
import { portalGuard } from '@/lib/guard';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  const g = await portalGuard();
  if (g.resp) return g.resp;
  const voter = new URL(req.url).searchParams.get('voter') || '';
  return json({ songs: await listSongs(validVoter(voter) ? voter : '') });
}

export async function POST(req) {
  const g = await portalGuard();
  if (g.resp) return g.resp;
  const b = await req.json().catch(() => ({}));
  if (!validVoter(b.voter)) return fail('Osveži stran in poskusi znova.');
  const title = String(b.title || '').trim().replace(/\s+/g, ' ').slice(0, 160);
  if (title.length < 2) return fail('Napiši pesem in izvajalca.');
  let guestId = null;
  if (b.guest_id) guestId = (await getGuest(b.guest_id))?.id || null;
  await addSong(title, guestId, b.voter);
  return json({ ok: true });
}
