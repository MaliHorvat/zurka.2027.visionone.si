import { dbConfigured, dbStatus, getSettings, listGuests } from '@/lib/db';
import { hasAccess, json } from '@/lib/auth';
import { splitPartyName } from '@/lib/fun';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!dbConfigured()) return json({ ready: false });
  try {
    const st = await dbStatus();
    if (!st.connected || !st.tables) return json({ ready: false });
    const settings = await getSettings();
    if (!settings.access_code) return json({ ready: false });
    if (!(await hasAccess(settings.access_code))) {
      return json({ ready: true, locked: true, party: splitPartyName(settings.party_name) });
    }
    const { access_code, ...pub } = settings;
    const guests = await listGuests();
    return json({ ready: true, locked: false, settings: pub, guests });
  } catch (e) {
    console.error(e);
    return json({ ready: false });
  }
}
