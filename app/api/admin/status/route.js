import { dbStatus } from '@/lib/db';
import { isAdmin, json } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const adminPasswordSet = !!process.env.ADMIN_PASSWORD;
  const admin = await isAdmin();
  if (!admin) return json({ admin: false, adminPasswordSet });
  return json({ admin: true, adminPasswordSet, db: await dbStatus() });
}
