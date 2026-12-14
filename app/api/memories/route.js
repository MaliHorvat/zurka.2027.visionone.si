import { addMemory, getGuest, listMemories, parseDataUrl } from '@/lib/db';
import { fail, json } from '@/lib/auth';
import { portalGuard } from '@/lib/guard';
import { LIMITS } from '@/lib/config';

export const dynamic = 'force-dynamic';

export async function GET() {
  const g = await portalGuard();
  if (g.resp) return g.resp;
  return json({ memories: await listMemories() });
}

export async function POST(req) {
  const g = await portalGuard();
  if (g.resp) return g.resp;
  const b = await req.json().catch(() => ({}));
  const img = parseDataUrl(b.photo, LIMITS.memoryBytes);
  if (!img) return fail('Slika je prevelika ali v čudnem formatu.');
  const thumb = b.thumb ? parseDataUrl(b.thumb, 400_000) : null;
  let guestId = null;
  if (b.guest_id) {
    const guest = await getGuest(b.guest_id);
    if (guest) guestId = guest.id;
  }
  const id = await addMemory({
    guest_id: guestId,
    caption: String(b.caption ?? '').trim().slice(0, LIMITS.caption),
    data: img.data,
    mime: img.mime,
    thumb: thumb?.mime === 'image/jpeg' ? thumb.data : null,
  });
  return json({ ok: true, id });
}
