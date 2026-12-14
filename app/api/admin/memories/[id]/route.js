import { deleteMemory } from '@/lib/db';
import { json } from '@/lib/auth';
import { adminGuard } from '@/lib/guard';

export const dynamic = 'force-dynamic';

export async function DELETE(req, { params }) {
  const denied = await adminGuard();
  if (denied) return denied;
  const { id } = await params;
  await deleteMemory(id);
  return json({ ok: true });
}
