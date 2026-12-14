import { setupTables } from '@/lib/db';
import { fail, json } from '@/lib/auth';
import { adminGuard } from '@/lib/guard';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  const denied = await adminGuard();
  if (denied) return denied;
  const b = await req.json().catch(() => ({}));
  try {
    await setupTables({
      access_code: String(b.access_code || '').trim(),
      address: String(b.address || '').trim(),
    });
  } catch (e) {
    console.error(e);
    return fail(`Ustvarjanje tabel ni uspelo: ${e.code || ''} ${e.message}`, 500);
  }
  return json({ ok: true });
}
