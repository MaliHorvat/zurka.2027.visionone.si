import { getMemory } from '@/lib/db';
import { fail } from '@/lib/auth';
import { portalGuard } from '@/lib/guard';

export const dynamic = 'force-dynamic';

export async function GET(req, { params }) {
  const g = await portalGuard();
  if (g.resp) return g.resp;
  const { id } = await params;
  const sp = new URL(req.url).searchParams;
  const m = await getMemory(id, !!sp.get('thumb'));
  if (!m) return fail('Ni slike.', 404);
  const ext = m.mime.split('/')[1] === 'jpeg' ? 'jpg' : m.mime.split('/')[1];
  const headers = { 'Content-Type': m.mime, 'Cache-Control': 'private, max-age=31536000, immutable' };
  if (sp.get('dl')) {
    headers['Content-Disposition'] = `attachment; filename="zurka-2027-${id}.${ext}"`;
  }
  return new Response(m.data, { headers });
}
