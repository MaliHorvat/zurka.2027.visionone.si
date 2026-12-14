import { validVoter, voteSong } from '@/lib/db';
import { fail, json } from '@/lib/auth';
import { portalGuard } from '@/lib/guard';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  const g = await portalGuard();
  if (g.resp) return g.resp;
  const b = await req.json().catch(() => ({}));
  if (!validVoter(b.voter)) return fail('Osveži stran in poskusi znova.');
  await voteSong(b.song_id, b.voter, !!b.on);
  return json({ ok: true });
}
