import { deleteGuest, getGuest, parseDataUrl, resetPin, resetResponse, updateGuest } from '@/lib/db';
import { fail, json } from '@/lib/auth';
import { adminGuard } from '@/lib/guard';
import { LIMITS } from '@/lib/config';

export const dynamic = 'force-dynamic';

export async function PATCH(req, { params }) {
  const denied = await adminGuard();
  if (denied) return denied;
  const { id } = await params;
  if (!(await getGuest(id))) return fail('Gost ne obstaja.', 404);
  const b = await req.json().catch(() => ({}));
  const upd = {};
  if (b.first_name !== undefined) {
    upd.first_name = String(b.first_name).trim().slice(0, LIMITS.name);
    if (!upd.first_name) return fail('Ime ne sme biti prazno.');
  }
  if (b.last_name !== undefined) upd.last_name = String(b.last_name).trim().slice(0, LIMITS.name);
  if (b.photo) {
    const img = parseDataUrl(b.photo, LIMITS.photoBytes);
    if (!img) return fail('Slika je prevelika ali v čudnem formatu.');
    upd.photo = img.data;
    upd.mime = img.mime;
  }
  if (b.removePhoto) upd.removePhoto = true;
  await updateGuest(id, upd);
  if (b.resetResponse) await resetResponse(id);
  if (b.resetPin) await resetPin(id);
  return json({ ok: true });
}

export async function DELETE(req, { params }) {
  const denied = await adminGuard();
  if (denied) return denied;
  const { id } = await params;
  await deleteGuest(id);
  return json({ ok: true });
}
