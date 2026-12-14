import { getBets, getGuest, placeBet, validVoter } from '@/lib/db';
import { fail, json } from '@/lib/auth';
import { portalGuard } from '@/lib/guard';
import { BETS } from '@/lib/fun';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  const g = await portalGuard();
  if (g.resp) return g.resp;
  const voter = new URL(req.url).searchParams.get('voter') || '';
  return json({ bets: await getBets(validVoter(voter) ? voter : '') });
}

export async function POST(req) {
  const g = await portalGuard();
  if (g.resp) return g.resp;
  const b = await req.json().catch(() => ({}));
  if (!validVoter(b.voter)) return fail('Osveži stran in poskusi znova.');
  if (!BETS.some((x) => x.key === b.bet)) return fail('Te stave ni.');
  const guest = await getGuest(b.guest_id);
  if (!guest) return fail('Tega gosta ni.');
  await placeBet(b.voter, b.bet, guest.id);
  return json({ ok: true });
}
