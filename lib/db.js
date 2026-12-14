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

// ---------------------------------------------------------------- top lista, stave, ocena
// Te tabele se ustvarijo same ob prvi uporabi (za že nameščene portale).
const EXTRA_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS zurka_songs (
    id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(160) NOT NULL,
    guest_id INT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS zurka_song_votes (
    song_id INT NOT NULL,
    voter VARCHAR(40) NOT NULL,
    PRIMARY KEY (song_id, voter)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS zurka_bets (
    voter VARCHAR(40) NOT NULL,
    bet VARCHAR(30) NOT NULL,
    guest_id INT NOT NULL,
    PRIMARY KEY (voter, bet)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS zurka_bet_results (
    bet VARCHAR(30) NOT NULL PRIMARY KEY,
    guest_id INT NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS zurka_ratings (
    voter VARCHAR(40) NOT NULL PRIMARY KEY,
    stars TINYINT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
];

let extraReady = null;
async function ensureExtra() {
  if (DEMO) {
    const s = mem();
    s.songs ||= [];
    s.songVotes ||= new Set();
    s.bets ||= new Map();
    s.betResults ||= new Map();
    s.ratings ||= new Map();
    s.sid ||= 1;
    return;
  }
  if (!extraReady) {
    extraReady = (async () => {
      for (const sql of EXTRA_SCHEMA) await q(sql);
    })().catch((e) => {
      extraReady = null;
      throw e;
    });
  }
  await extraReady;
}

export function validVoter(v) {
  return typeof v === 'string' && /^[a-zA-Z0-9-]{8,40}$/.test(v);
}

export async function listSongs(voter) {
  await ensureExtra();
  if (DEMO) {
    const s = mem();
    return s.songs
      .map((x) => {
        let votes = 0, mine = false;
        for (const k of s.songVotes) {
          const [sid, v] = k.split('|');
          if (Number(sid) === x.id) { votes++; if (v === voter) mine = true; }
        }
        return { ...x, votes, mine };
      })
      .sort((a, b) => b.votes - a.votes || a.id - b.id);
  }
  const rows = await q(
    `SELECT s.id, s.title, s.guest_id, COUNT(v.voter) AS votes, MAX(v.voter = ?) AS mine
     FROM zurka_songs s LEFT JOIN zurka_song_votes v ON v.song_id = s.id
     GROUP BY s.id, s.title, s.guest_id ORDER BY votes DESC, s.id ASC`,
    [voter || '']
  );
  return rows.map((r) => ({
    id: Number(r.id),
    title: r.title,
    guest_id: r.guest_id === null ? null : Number(r.guest_id),
    votes: Number(r.votes),
    mine: !!Number(r.mine),
  }));
}

export async function addSong(title, guestId, voter) {
  await ensureExtra();
  if (DEMO) {
    const s = mem();
    const exists = s.songs.find((x) => x.title.toLowerCase() === title.toLowerCase());
    const id = exists ? exists.id : s.sid++;
    if (!exists) s.songs.push({ id, title, guest_id: guestId || null });
    s.songVotes.add(`${id}|${voter}`);
    return id;
  }
  const ex = await q('SELECT id FROM zurka_songs WHERE LOWER(title) = LOWER(?)', [title]);
  let id = ex[0]?.id;
  if (!id) {
    const r = await q('INSERT INTO zurka_songs (title, guest_id) VALUES (?, ?)', [title, guestId || null]);
    id = r.insertId;
  }
  await q('INSERT IGNORE INTO zurka_song_votes (song_id, voter) VALUES (?, ?)', [id, voter]);
  return Number(id);
}

export async function voteSong(songId, voter, on) {
  await ensureExtra();
  songId = Number(songId);
  if (DEMO) {
    const k = `${songId}|${voter}`;
    on ? mem().songVotes.add(k) : mem().songVotes.delete(k);
    return;
  }
  if (on) await q('INSERT IGNORE INTO zurka_song_votes (song_id, voter) SELECT id, ? FROM zurka_songs WHERE id = ?', [voter, songId]);
  else await q('DELETE FROM zurka_song_votes WHERE song_id = ? AND voter = ?', [songId, voter]);
}

export async function deleteSong(id) {
  await ensureExtra();
  id = Number(id);
  if (DEMO) {
    const s = mem();
    s.songs = s.songs.filter((x) => x.id !== id);
    for (const k of [...s.songVotes]) if (k.startsWith(`${id}|`)) s.songVotes.delete(k);
    return;
  }
  await q('DELETE FROM zurka_song_votes WHERE song_id = ?', [id]);
  await q('DELETE FROM zurka_songs WHERE id = ?', [id]);
}

// stave: { [bet]: { counts: {guestId: n}, mine: guestId|null, winner: guestId|null } }
export async function getBets(voter) {
  await ensureExtra();
  const out = {};
  const slot = (b) => (out[b] ||= { counts: {}, mine: null, winner: null });
  if (DEMO) {
    const s = mem();
    for (const [k, gid] of s.bets) {
      const [v, b] = k.split('|');
      const o = slot(b);
      o.counts[gid] = (o.counts[gid] || 0) + 1;
      if (v === voter) o.mine = gid;
    }
    for (const [b, gid] of s.betResults) slot(b).winner = gid;
    return out;
  }
  const rows = await q('SELECT bet, guest_id, COUNT(*) AS n, MAX(voter = ?) AS mine FROM zurka_bets GROUP BY bet, guest_id', [voter || '']);
  for (const r of rows) {
    const o = slot(r.bet);
    o.counts[Number(r.guest_id)] = Number(r.n);
    if (Number(r.mine)) o.mine = Number(r.guest_id);
  }
  const res = await q('SELECT bet, guest_id FROM zurka_bet_results');
  for (const r of res) slot(r.bet).winner = Number(r.guest_id);
  return out;
}

export async function placeBet(voter, bet, guestId) {
  await ensureExtra();
  if (DEMO) {
    mem().bets.set(`${voter}|${bet}`, Number(guestId));
    return;
  }
  await q(
    'INSERT INTO zurka_bets (voter, bet, guest_id) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE guest_id = VALUES(guest_id)',
    [voter, bet, Number(guestId)]
  );
}

export async function setBetWinner(bet, guestId) {
  await ensureExtra();
  if (DEMO) {
    guestId ? mem().betResults.set(bet, Number(guestId)) : mem().betResults.delete(bet);
    return;
  }
  if (guestId) {
    await q('INSERT INTO zurka_bet_results (bet, guest_id) VALUES (?, ?) ON DUPLICATE KEY UPDATE guest_id = VALUES(guest_id)', [bet, Number(guestId)]);
  } else {
    await q('DELETE FROM zurka_bet_results WHERE bet = ?', [bet]);
  }
}

export async function getRating(voter) {
  await ensureExtra();
  if (DEMO) {
    const r = mem().ratings;
    const vals = [...r.values()];
    return { count: vals.length, avg: vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null, mine: r.get(voter) || null };
  }
  const rows = await q('SELECT COUNT(*) AS n, AVG(stars) AS avg, MAX(CASE WHEN voter = ? THEN stars END) AS mine FROM zurka_ratings', [voter || '']);
  const r = rows[0];
  return { count: Number(r.n), avg: r.avg === null ? null : Number(r.avg), mine: r.mine === null ? null : Number(r.mine) };
}

export async function rate(voter, stars) {
  await ensureExtra();
  if (DEMO) {
    mem().ratings.set(voter, stars);
    return;
  }
  await q('INSERT INTO zurka_ratings (voter, stars) VALUES (?, ?) ON DUPLICATE KEY UPDATE stars = VALUES(stars)', [voter, stars]);
}
