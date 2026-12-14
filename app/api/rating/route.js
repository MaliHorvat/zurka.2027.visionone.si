import { getRating, rate, validVoter } from '@/lib/db';
import { fail, json } from '@/lib/auth';
import { portalGuard } from '@/lib/guard';
import { partyTimes } from '@/lib/fun';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  const g = await portalGuard();
  if (g.resp) return g.resp;
  const voter = new URL(req.url).searchParams.get('voter') || '';
  return json(await getRating(validVoter(voter) ? voter : ''));
}

export async function POST(req) {
  const g = await portalGuard();
  if (g.resp) return g.resp;
  if (Date.now() < partyTimes(g.settings).start) return fail('Ocenjevanje se odpre, ko se žurka začne. 😉');
  const b = await req.json().catch(() => ({}));
  if (!validVoter(b.voter)) return fail('Osveži stran in poskusi znova.');
  const stars = Number(b.stars);
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) return fail('Ocena od 1 do 5 piv.');
  await rate(b.voter, stars);
  return json({ ok: true });
}
