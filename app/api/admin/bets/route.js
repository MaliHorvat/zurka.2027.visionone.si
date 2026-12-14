import { setBetWinner } from '@/lib/db';
import { fail, json } from '@/lib/auth';
import { adminGuard } from '@/lib/guard';
import { BETS } from '@/lib/fun';

export const dynamic = 'force-dynamic';

export async function PUT(req) {
  const denied = await adminGuard();
  if (denied) return denied;
  const b = await req.json().catch(() => ({}));
  if (!BETS.some((x) => x.key === b.bet)) return fail('Te stave ni.');
  await setBetWinner(b.bet, b.guest_id ? Number(b.guest_id) : null);
  return json({ ok: true });
}
