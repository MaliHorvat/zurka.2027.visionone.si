import { getGuestPhoto } from '@/lib/db';
import { fail } from '@/lib/auth';
import { portalGuard } from '@/lib/guard';

export const dynamic = 'force-dynamic';

export async function GET(req, { params }) {
  const g = await portalGuard();
  if (g.resp) return g.resp;
  const { id } = await params;
  const p = await getGuestPhoto(id);
  if (!p) return fail('Ni slike.', 404);
  return new Response(p.data, {
    headers: { 'Content-Type': p.mime, 'Cache-Control': 'private, max-age=31536000, immutable' },
  });
}
