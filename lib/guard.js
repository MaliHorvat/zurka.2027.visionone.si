import { dbConfigured, getSettings } from './db';
import { hasAccess, isAdmin, fail } from './auth';

// Za javne API-je: baza mora delovati in gost mora imeti vstopno kodo.
export async function portalGuard() {
  if (!dbConfigured()) return { resp: fail('Žurka se še pripravlja.', 503) };
  let settings;
  try {
    settings = await getSettings();
  } catch (e) {
    console.error(e);
    return { resp: fail('Baza trenutno ni dosegljiva.', 503) };
  }
  if (!(await hasAccess(settings.access_code))) return { resp: fail('Najprej vpiši skrivno kodo.', 401) };
  return { settings };
}

export async function adminGuard() {
  if (!(await isAdmin())) return fail('Samo za admina.', 401);
  return null;
}
