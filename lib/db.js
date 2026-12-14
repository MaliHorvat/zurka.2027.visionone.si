import mysql from 'mysql2/promise';
import { DEFAULT_SETTINGS, SETTING_KEYS } from './config';

// ZURKA_DEMO=1 → podatki samo v pomnilniku (za lokalno testiranje brez baze)
const DEMO = process.env.ZURKA_DEMO === '1';

const GUEST_COLS =
  'id, first_name, last_name, photo_v, (photo IS NOT NULL) AS has_photo, status, wish_party, wish_2027, brings, plus_one, stay, (pin_hash IS NOT NULL) AS has_pin, responded_at';

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS zurka_settings (
    k VARCHAR(64) NOT NULL PRIMARY KEY,
    v TEXT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS zurka_guests (
    id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    first_name VARCHAR(80) NOT NULL,
    last_name VARCHAR(80) NOT NULL DEFAULT '',
    photo MEDIUMBLOB NULL,
    photo_mime VARCHAR(40) NULL,
    photo_v INT NOT NULL DEFAULT 0,
    status VARCHAR(10) NOT NULL DEFAULT 'pending',
    wish_party TEXT NULL,
    wish_2027 TEXT NULL,
    brings VARCHAR(200) NULL,
    plus_one VARCHAR(120) NULL,
    stay TINYINT NULL,
    pin_hash CHAR(64) NULL,
    responded_at DATETIME NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS zurka_memories (
    id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    guest_id INT NULL,
    caption VARCHAR(200) NULL,
    photo MEDIUMBLOB NOT NULL,
    photo_mime VARCHAR(40) NOT NULL,
    thumb MEDIUMBLOB NULL,
    bytes INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX (guest_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
];

export function dbConfigured() {
  if (DEMO) return true;
  return !!(process.env.DATABASE_URL || (process.env.DB_HOST && process.env.DB_USER && process.env.DB_NAME));
}

let pool;
function getPool() {
  if (pool) return pool;
  const ssl = process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : undefined;
  const common = {
    connectionLimit: 2,
    maxIdle: 2,
    idleTimeout: 20000,
    connectTimeout: 10000,
    charset: 'utf8mb4',
    dateStrings: true,
    supportBigNumbers: true,
    ssl,
  };
  pool = process.env.DATABASE_URL
    ? mysql.createPool({ uri: process.env.DATABASE_URL, ...common })
    : mysql.createPool({
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT || 3306),
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        ...common,
      });
  return pool;
}

async function q(sql, params = []) {
  const [rows] = await getPool().query(sql, params);
  return rows;
}

const nowSql = () => new Date().toISOString().slice(0, 19).replace('T', ' ');

function cleanGuest(r) {
  return {
    id: Number(r.id),
    first_name: r.first_name,
    last_name: r.last_name,
    photo_v: Number(r.photo_v || 0),
    has_photo: !!Number(r.has_photo),
    status: r.status,
    wish_party: r.wish_party || '',
    wish_2027: r.wish_2027 || '',
    brings: r.brings || '',
    plus_one: r.plus_one || '',
    stay: r.stay === null || r.stay === undefined ? null : Number(r.stay),
    has_pin: !!Number(r.has_pin),
    responded_at: r.responded_at || null,
  };
}

// ---------------------------------------------------------------- DEMO store
function mem() {
  if (!globalThis.__zurkaMem) {
    globalThis.__zurkaMem = { tables: false, settings: {}, guests: [], memories: [], gid: 1, mid: 1 };
  }
  return globalThis.__zurkaMem;
}
function memGuestView(g) {
  return cleanGuest({ ...g, has_photo: g.photo ? 1 : 0, has_pin: g.pin_hash ? 1 : 0 });
}

// ---------------------------------------------------------------- API
export async function dbStatus() {
  const out = { configured: dbConfigured(), connected: false, tables: false, error: null, demo: DEMO };
  if (!out.configured) return out;
  if (DEMO) return { ...out, connected: true, tables: mem().tables };
  try {
    await q('SELECT 1');
    out.connected = true;
    const rows = await q(
      "SELECT COUNT(*) AS n FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name IN ('zurka_settings','zurka_guests','zurka_memories')"
    );
    out.tables = Number(rows[0].n) === 3;
  } catch (e) {
    out.error = `${e.code || ''} ${e.message || e}`.trim();
  }
  return out;
}

export async function setupTables(initial = {}) {
  if (DEMO) {
    mem().tables = true;
  } else {
    for (const s of SCHEMA) await q(s);
  }
  const current = await getSettings(true);
  const toSave = {};
  for (const k of SETTING_KEYS) {
    if (initial[k]) toSave[k] = initial[k];
    else if (current[k] === undefined) toSave[k] = DEFAULT_SETTINGS[k];
  }
  await saveSettings(toSave);
}

export async function getSettings(raw = false) {
  let stored = {};
  if (DEMO) stored = { ...mem().settings };
  else {
    const rows = await q('SELECT k, v FROM zurka_settings');
    for (const r of rows) stored[r.k] = r.v;
  }
  return raw ? stored : { ...DEFAULT_SETTINGS, ...stored };
}

export async function saveSettings(obj) {
  const entries = Object.entries(obj).filter(([k]) => SETTING_KEYS.includes(k));
  if (DEMO) {
    for (const [k, v] of entries) mem().settings[k] = String(v ?? '');
    return;
  }
  for (const [k, v] of entries) {
    await q('INSERT INTO zurka_settings (k, v) VALUES (?, ?) ON DUPLICATE KEY UPDATE v = VALUES(v)', [k, String(v ?? '')]);
  }
}

export async function listGuests() {
  if (DEMO) return mem().guests.map(memGuestView);
  const rows = await q(`SELECT ${GUEST_COLS} FROM zurka_guests ORDER BY first_name, last_name`);
  return rows.map(cleanGuest);
}

export async function getGuest(id) {
  if (DEMO) {
    const g = mem().guests.find((x) => x.id === Number(id));
    return g ? { ...memGuestView(g), pin_hash: g.pin_hash || null } : null;
  }
  const rows = await q(`SELECT ${GUEST_COLS}, pin_hash FROM zurka_guests WHERE id = ?`, [Number(id)]);
  if (!rows[0]) return null;
  return { ...cleanGuest(rows[0]), pin_hash: rows[0].pin_hash || null };
}

export async function getGuestPhoto(id) {
  if (DEMO) {
    const g = mem().guests.find((x) => x.id === Number(id));
    return g?.photo ? { data: g.photo, mime: g.photo_mime } : null;
  }
  const rows = await q('SELECT photo, photo_mime FROM zurka_guests WHERE id = ?', [Number(id)]);
  return rows[0]?.photo ? { data: rows[0].photo, mime: rows[0].photo_mime } : null;
}

export async function addGuest({ first_name, last_name, photo, mime }) {
  if (DEMO) {
    const s = mem();
    const g = {
      id: s.gid++, first_name, last_name: last_name || '', photo: photo || null, photo_mime: mime || null,
      photo_v: photo ? 1 : 0, status: 'pending', stay: null, pin_hash: null, responded_at: null,
    };
    s.guests.push(g);
    s.guests.sort((a, b) => (a.first_name + a.last_name).localeCompare(b.first_name + b.last_name, 'sl'));
    return g.id;
  }
  const r = await q(
    'INSERT INTO zurka_guests (first_name, last_name, photo, photo_mime, photo_v) VALUES (?, ?, ?, ?, ?)',
    [first_name, last_name || '', photo || null, mime || null, photo ? 1 : 0]
  );
  return r.insertId;
}

export async function updateGuest(id, { first_name, last_name, photo, mime, removePhoto }) {
  id = Number(id);
  if (DEMO) {
    const g = mem().guests.find((x) => x.id === id);
    if (!g) return;
    if (first_name !== undefined) g.first_name = first_name;
    if (last_name !== undefined) g.last_name = last_name;
    if (photo) { g.photo = photo; g.photo_mime = mime; g.photo_v++; }
    if (removePhoto) { g.photo = null; g.photo_mime = null; g.photo_v++; }
    return;
  }
  if (first_name !== undefined) await q('UPDATE zurka_guests SET first_name = ? WHERE id = ?', [first_name, id]);
  if (last_name !== undefined) await q('UPDATE zurka_guests SET last_name = ? WHERE id = ?', [last_name, id]);
  if (photo) await q('UPDATE zurka_guests SET photo = ?, photo_mime = ?, photo_v = photo_v + 1 WHERE id = ?', [photo, mime, id]);
  if (removePhoto) await q('UPDATE zurka_guests SET photo = NULL, photo_mime = NULL, photo_v = photo_v + 1 WHERE id = ?', [id]);
}

export async function saveRsvp(id, d, pinHash) {
  id = Number(id);
  const vals = {
    status: d.status,
    wish_party: d.wish_party || null,
    wish_2027: d.wish_2027 || null,
    brings: d.brings || null,
    plus_one: d.plus_one || null,
    stay: d.stay === null || d.stay === undefined ? null : Number(d.stay),
  };
  if (DEMO) {
    const g = mem().guests.find((x) => x.id === id);
    Object.assign(g, vals, { responded_at: nowSql() });
    if (pinHash) g.pin_hash = pinHash;
    return;
  }
  await q(
    `UPDATE zurka_guests SET status = ?, wish_party = ?, wish_2027 = ?, brings = ?, plus_one = ?, stay = ?, responded_at = ?${
      pinHash ? ', pin_hash = ?' : ''
    } WHERE id = ?`,
    [vals.status, vals.wish_party, vals.wish_2027, vals.brings, vals.plus_one, vals.stay, nowSql(), ...(pinHash ? [pinHash] : []), id]
  );
}

export async function resetResponse(id) {
  id = Number(id);
  if (DEMO) {
    const g = mem().guests.find((x) => x.id === id);
    Object.assign(g, { status: 'pending', wish_party: null, wish_2027: null, brings: null, plus_one: null, stay: null, responded_at: null });
    return;
  }
  await q(
    "UPDATE zurka_guests SET status = 'pending', wish_party = NULL, wish_2027 = NULL, brings = NULL, plus_one = NULL, stay = NULL, responded_at = NULL WHERE id = ?",
    [id]
  );
}

export async function resetPin(id) {
  if (DEMO) {
    const g = mem().guests.find((x) => x.id === Number(id));
    if (g) g.pin_hash = null;
    return;
  }
  await q('UPDATE zurka_guests SET pin_hash = NULL WHERE id = ?', [Number(id)]);
}

export async function deleteGuest(id) {
  if (DEMO) {
    const s = mem();
    s.guests = s.guests.filter((x) => x.id !== Number(id));
    s.memories.forEach((m) => { if (m.guest_id === Number(id)) m.guest_id = null; });
    return;
  }
  await q('DELETE FROM zurka_guests WHERE id = ?', [Number(id)]);
  await q('UPDATE zurka_memories SET guest_id = NULL WHERE guest_id = ?', [Number(id)]);
}

// ---------------------------------------------------------------- spominska knjiga
export async function listMemories() {
  if (DEMO) {
    return mem().memories.map(({ photo, thumb, ...m }) => m).sort((a, b) => b.id - a.id);
  }
  const rows = await q('SELECT id, guest_id, caption, photo_mime, bytes, created_at FROM zurka_memories ORDER BY id DESC');
  return rows.map((r) => ({
    id: Number(r.id),
    guest_id: r.guest_id === null ? null : Number(r.guest_id),
    caption: r.caption || '',
    photo_mime: r.photo_mime,
    bytes: Number(r.bytes),
    created_at: r.created_at,
  }));
}

export async function getMemory(id, thumb = false) {
  if (DEMO) {
    const m = mem().memories.find((x) => x.id === Number(id));
    if (!m) return null;
    return thumb && m.thumb ? { data: m.thumb, mime: 'image/jpeg' } : { data: m.photo, mime: m.photo_mime };
  }
  const col = thumb ? 'COALESCE(thumb, photo) AS photo, IF(thumb IS NULL, photo_mime, \'image/jpeg\') AS photo_mime' : 'photo, photo_mime';
  const rows = await q(`SELECT ${col} FROM zurka_memories WHERE id = ?`, [Number(id)]);
  return rows[0] ? { data: rows[0].photo, mime: rows[0].photo_mime } : null;
}

export async function addMemory({ guest_id, caption, data, mime, thumb }) {
  if (DEMO) {
    const s = mem();
    const id = s.mid++;
    s.memories.push({ id, guest_id: guest_id || null, caption: caption || '', photo: data, photo_mime: mime, thumb: thumb || null, bytes: data.length, created_at: nowSql() });
    return id;
  }
  const r = await q(
    'INSERT INTO zurka_memories (guest_id, caption, photo, photo_mime, thumb, bytes) VALUES (?, ?, ?, ?, ?, ?)',
    [guest_id || null, caption || null, data, mime, thumb || null, data.length]
  );
  return r.insertId;
}

export async function deleteMemory(id) {
  if (DEMO) {
    const s = mem();
    s.memories = s.memories.filter((x) => x.id !== Number(id));
    return;
  }
  await q('DELETE FROM zurka_memories WHERE id = ?', [Number(id)]);
}

export function parseDataUrl(dataUrl, maxBytes) {
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl || ''));
  if (!m) return null;
  const data = Buffer.from(m[2], 'base64');
  if (!data.length || data.length > maxBytes) return null;
  return { mime: m[1], data };
}
