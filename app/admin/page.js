'use client';
import { useCallback, useEffect, useState } from 'react';
import { api, guestName, initials, photoUrl, resizeImage } from '@/lib/client';
import { BETS, isoToSl, slToIso, stayLabel, titleFor } from '@/lib/fun';

const FACE_SIZE = 420;

function Login({ passwordSet, onOk }) {
  const [pw, setPw] = useState('');
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);
  if (!passwordSet)
    return (
      <div className="card">
        <h2>Admin še ni nastavljen</h2>
        <p>
          V Vercelu odpri <b>Settings → Environment Variables</b>, dodaj <code>ADMIN_PASSWORD</code> in nato naredi <b>Redeploy</b>.
        </p>
      </div>
    );
  return (
    <form
      className="card"
      style={{ maxWidth: 420 }}
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setErr(null);
        try {
          await api('/api/admin/login', { method: 'POST', body: { password: pw } });
          onOk();
        } catch (ex) {
          setErr(ex.message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <label className="field">
        <span>Admin geslo</span>
        <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus />
      </label>
      <button className="btn gold" disabled={busy || !pw}>Vstopi</button>
      {err && <p className="err">{err}</p>}
    </form>
  );
}

function DbStatus({ db }) {
  const mark = (v) => (v ? '✅' : '❌');
  return (
    <div className="card">
      <h2>Baza</h2>
      <div className="status-row">
        <span><b>{mark(db.configured)}</b>podatki vpisani v Vercel</span>
        <span><b>{mark(db.connected)}</b>povezava deluje</span>
        <span><b>{mark(db.tables)}</b>tabele ustvarjene</span>
        {db.demo && <span>🧪 DEMO način (samo pomnilnik)</span>}
      </div>
      {!db.configured && (
        <p className="hint">
          V Vercelu dodaj <code>DB_HOST</code>, <code>DB_PORT</code>, <code>DB_USER</code>, <code>DB_PASSWORD</code>, <code>DB_NAME</code> in naredi Redeploy.
        </p>
      )}
      {db.error && (
        <p className="err">
          Napaka: {db.error}
          <br />
          <span className="hint">
            Najpogosteje: v Neoserv cPanelu → Remote MySQL ni dovoljen host <code>%</code>, ali pa so podatki napačni.
          </span>
        </p>
      )}
    </div>
  );
}

function Setup({ onDone }) {
  const [code, setCode] = useState('');
  const [address, setAddress] = useState('');
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="card"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setErr(null);
        try {
          await api('/api/admin/setup', { method: 'POST', body: { access_code: code, address } });
          onDone();
        } catch (ex) {
          setErr(ex.message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <h2>Prvi zagon</h2>
      <p className="hint">Ustvaril bom tabele <code>zurka_settings</code>, <code>zurka_guests</code> in <code>zurka_memories</code>. Ostalih tabel v bazi se ne dotikam.</p>
      <div className="grid2">
        <label className="field">
          <span>Vstopna koda za goste</span>
          <input value={code} onChange={(e) => setCode(e.target.value)} required placeholder="npr. skrivna beseda iz povabila" />
        </label>
        <label className="field">
          <span>Naslov žurke</span>
          <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Ulica in številka, kraj" />
        </label>
      </div>
      <button className="btn gold" disabled={busy || !code}>{busy ? 'Ustvarjam …' : 'Ustvari tabele 🚀'}</button>
      {err && <p className="err">{err}</p>}
    </form>
  );
}

const SETTING_FIELDS = [
  ['party_name', 'Ime žurke (deli loči z » - «)'],
  ['party_date', 'Datum žurke (dd.mm.llll)'],
  ['party_time', 'Ura začetka (HH:MM)'],
  ['rsvp_deadline', 'Rok za prijavo – od tega dne ni več mogoče (dd.mm.llll)'],
  ['location_name', 'Ime lokacije'],
  ['address', 'Naslov (za Google Maps)'],
  ['access_code', 'Vstopna koda za goste'],
];

function Settings() {
  const [s, setS] = useState(null);
  const [msg, setMsg] = useState(null);
  useEffect(() => {
    api('/api/admin/settings')
      .then((r) => setS({ ...r.settings, party_date: isoToSl(r.settings.party_date), rsvp_deadline: isoToSl(r.settings.rsvp_deadline) }))
      .catch((e) => setMsg({ err: e.message }));
  }, []);
  if (!s) return <div className="card">Nalagam nastavitve …</div>;
  return (
    <form
      className="card"
      onSubmit={async (e) => {
        e.preventDefault();
        setMsg(null);
        try {
          const body = { ...s };
          for (const k of ['party_date', 'rsvp_deadline']) {
            const iso = slToIso(s[k]);
            if (!iso) throw new Error(`Datum »${s[k]}« ni v obliki dd.mm.llll`);
            body[k] = iso;
          }
          await api('/api/admin/settings', { method: 'PUT', body });
          setMsg({ ok: 'Shranjeno ✅ (če si zamenjal kodo, morajo gostje vpisati novo)' });
        } catch (ex) {
          setMsg({ err: ex.message });
        }
      }}
    >
      <h2>Nastavitve žurke</h2>
      <div className="grid2">
        {SETTING_FIELDS.map(([k, label]) => (
          <label key={k} className="field">
            <span>{label}</span>
            <input value={s[k] || ''} onChange={(e) => setS({ ...s, [k]: e.target.value })} />
          </label>
        ))}
      </div>
      <button className="btn gold">Shrani nastavitve</button>
      {msg?.ok && <p className="ok">{msg.ok}</p>}
      {msg?.err && <p className="err">{msg.err}</p>}
    </form>
  );
}

function AddGuests({ onChange }) {
  const [first, setFirst] = useState('');
  const [last, setLast] = useState('');
  const [photo, setPhoto] = useState(null);
  const [bulk, setBulk] = useState('');
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  async function addOne(e) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      await api('/api/admin/guests', { method: 'POST', body: { first_name: first, last_name: last, photo } });
      setFirst('');
      setLast('');
      setPhoto(null);
      e.target.reset();
      setMsg({ ok: 'Gost dodan 🎉' });
      onChange();
    } catch (ex) {
      setMsg({ err: ex.message });
    } finally {
      setBusy(false);
    }
  }

  async function addBulk() {
    setBusy(true);
    setMsg(null);
    try {
      const r = await api('/api/admin/guests', { method: 'POST', body: { bulk } });
      setBulk('');
      setMsg({ ok: `Dodanih ${r.added} gostov. Slike jim dodaš v tabeli spodaj (klik na krog).` });
      onChange();
    } catch (ex) {
      setMsg({ err: ex.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card">
      <h2>Dodaj goste</h2>
      <form onSubmit={addOne}>
        <div className="grid2">
          <label className="field">
            <span>Ime</span>
            <input value={first} onChange={(e) => setFirst(e.target.value)} required />
          </label>
          <label className="field">
            <span>Priimek</span>
            <input value={last} onChange={(e) => setLast(e.target.value)} />
          </label>
          <label className="field">
            <span>Slika obraza</span>
            <input
              type="file"
              accept="image/*"
              onChange={async (e) => {
                const f = e.target.files[0];
                if (!f) return setPhoto(null);
                try {
                  setPhoto(await resizeImage(f, FACE_SIZE, { square: true }));
                } catch (ex) {
                  setMsg({ err: ex.message });
                }
              }}
            />
          </label>
          {photo && <img src={photo} alt="" style={{ width: 80, height: 80, borderRadius: '50%', objectFit: 'cover' }} />}
        </div>
        <button className="btn gold" disabled={busy || !first}>Dodaj gosta</button>
      </form>
      <details style={{ marginTop: '1.2rem' }}>
        <summary>Dodaj več naenkrat (en gost na vrstico)</summary>
        <textarea rows={6} value={bulk} onChange={(e) => setBulk(e.target.value)} placeholder={'Janez Novak\nMaja Kovač\n…'} style={{ marginTop: '0.6rem' }} />
        <button type="button" className="btn" onClick={addBulk} disabled={busy || !bulk.trim()} style={{ marginTop: '0.6rem' }}>
          Dodaj vse
        </button>
      </details>
      {msg?.ok && <p className="ok">{msg.ok}</p>}
      {msg?.err && <p className="err">{msg.err}</p>}
    </div>
  );
}

function GuestRow({ g, onChange }) {
  const [first, setFirst] = useState(g.first_name);
  const [last, setLast] = useState(g.last_name);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setFirst(g.first_name);
    setLast(g.last_name);
  }, [g.first_name, g.last_name]);

  async function patch(body, confirmText) {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(true);
    try {
      await api(`/api/admin/guests/${g.id}`, { method: 'PATCH', body });
      onChange();
    } catch (ex) {
      alert(ex.message);
    } finally {
      setBusy(false);
    }
  }

  const url = photoUrl(g);
  const dirty = first !== g.first_name || last !== g.last_name;
  return (
    <tr>
      <td>
        <label className="photo-cell" title="Klikni za novo sliko">
          {url ? <img src={url} alt="" style={g.status === 'no' ? { filter: 'grayscale(1)' } : undefined} /> : initials(g)}
          <input
            type="file"
            accept="image/*"
            onChange={async (e) => {
              const f = e.target.files[0];
              if (!f) return;
              try {
                const photo = await resizeImage(f, FACE_SIZE, { square: true });
                await patch({ photo });
              } catch (ex) {
                alert(ex.message);
              }
            }}
          />
        </label>
      </td>
      <td>
        <input value={first} onChange={(e) => setFirst(e.target.value)} />
        <input value={last} onChange={(e) => setLast(e.target.value)} style={{ marginTop: 4 }} />
        {dirty && (
          <button className="btn small" style={{ marginTop: 4 }} disabled={busy} onClick={() => patch({ first_name: first, last_name: last })}>
            Shrani ime
          </button>
        )}
      </td>
      <td>
        <span className={`pill ${g.status}`}>{g.status === 'yes' ? 'PRIDE' : g.status === 'no' ? 'NE PRIDE' : 'čaka'}</span>
        <div className="resp">{titleFor(g)}</div>
        <div className="resp">{g.has_pin ? '🔒 ima PIN' : 'brez PIN-a'}</div>
      </td>
      <td className="resp">
        {g.wish_party && <div>🎉 {g.wish_party}</div>}
        {g.wish_2027 && <div>✨ {g.wish_2027}</div>}
        {g.brings && <div>🎁 {g.brings}</div>}
        {g.stay !== null && <div>⏰ {stayLabel(g.stay)}</div>}
      </td>
      <td>
        <div className="row-actions">
          {g.has_photo && (
            <button className="btn small" disabled={busy} onClick={() => patch({ removePhoto: true }, `Odstranim sliko za ${guestName(g)}?`)}>
              Brez slike
            </button>
          )}
          {g.status !== 'pending' && (
            <button className="btn small" disabled={busy} onClick={() => patch({ resetResponse: true }, `Ponastavim odgovor za ${guestName(g)}?`)}>
              Ponastavi odgovor
            </button>
          )}
          {g.has_pin && (
            <button className="btn small" disabled={busy} onClick={() => patch({ resetPin: true }, `Ponastavim PIN za ${guestName(g)}? Ob naslednji prijavi si bo izbral novega.`)}>
              Ponastavi PIN
            </button>
          )}
          <button
            className="btn small danger"
            disabled={busy}
            onClick={async () => {
              if (!window.confirm(`Res izbrišem ${guestName(g)}? Tega ni mogoče razveljaviti.`)) return;
              setBusy(true);
              try {
                await api(`/api/admin/guests/${g.id}`, { method: 'DELETE' });
                onChange();
              } catch (ex) {
                alert(ex.message);
                setBusy(false);
              }
            }}
          >
            Izbriši
          </button>
        </div>
      </td>
    </tr>
  );
}

function Guests({ guests, onChange }) {
  const yes = guests.filter((g) => g.status === 'yes').length;
  const no = guests.filter((g) => g.status === 'no').length;
  return (
    <div className="card">
      <h2>Gostje</h2>
      <p className="hint">
        Skupaj {guests.length} · pridejo {yes} · ne pridejo {no} · čakamo {guests.length - yes - no}. Klik na krog zamenja sliko.
      </p>
      <div className="table-wrap">
        <table className="gtable">
          <thead>
            <tr>
              <th>Slika</th>
              <th>Ime in priimek</th>
              <th>Status</th>
              <th>Odgovori</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {guests.map((g) => (
              <GuestRow key={g.id} g={g} onChange={onChange} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AdminMemories() {
  const [items, setItems] = useState(null);
  const load = useCallback(() => api('/api/memories').then((r) => setItems(r.memories)).catch(() => setItems([])), []);
  useEffect(() => {
    load();
  }, [load]);
  if (!items) return null;
  return (
    <div className="card">
      <h2>Spominska knjiga</h2>
      <p className="hint">{items.length} slik · {(items.reduce((a, m) => a + m.bytes, 0) / 1e6).toFixed(1)} MB v bazi</p>
      <div className="admin-mem">
        {items.map((m) => (
          <div key={m.id}>
            <img src={`/api/memories/${m.id}?thumb=1`} alt="" loading="lazy" />
            <button
              className="btn small danger"
              onClick={async () => {
                if (!window.confirm('Izbrišem to sliko iz spominske knjige?')) return;
                await api(`/api/admin/memories/${m.id}`, { method: 'DELETE' }).catch((e) => alert(e.message));
                load();
              }}
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function AdminSongs() {
  const [songs, setSongs] = useState(null);
  const load = useCallback(() => api('/api/songs').then((r) => setSongs(r.songs)).catch(() => setSongs([])), []);
  useEffect(() => {
    load();
  }, [load]);
  if (!songs) return null;
  return (
    <div className="card">
      <h2>Top lista</h2>
      <p className="hint">Glasbene želje</p>
      <ol className="chart">
        {songs.map((s, i) => (
          <li key={s.id}>
            <span className="rank">{i + 1}</span>
            <div className="song-main"><strong>{s.title}</strong><small>{s.votes} glasov</small></div>
            <button
              className="btn small danger"
              onClick={async () => {
                if (!window.confirm(`Izbrišem »${s.title}«?`)) return;
                await api(`/api/admin/songs/${s.id}`, { method: 'DELETE' }).catch((e) => alert(e.message));
                load();
              }}
            >
              Izbriši
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}

function AdminBets({ guests }) {
  const [data, setData] = useState(null);
  const load = useCallback(() => api('/api/bets').then((r) => setData(r.bets)).catch(() => setData({})), []);
  useEffect(() => {
    load();
  }, [load]);
  if (!data) return null;
  const byId = Object.fromEntries(guests.map((g) => [g.id, g]));
  return (
    <div className="card">
      <h2>Stave – uradni zmagovalci</h2>
      <div className="grid2">
        {BETS.map((b) => {
          const d = data[b.key] || { counts: {}, winner: null };
          const top = Object.entries(d.counts).sort((a, c) => c[1] - a[1]).slice(0, 3)
            .map(([gid, n]) => `${byId[gid]?.first_name || '?'} (${n})`).join(', ');
          return (
            <label key={b.key} className="field">
              <span>{b.q}</span>
              <select
                value={d.winner || ''}
                onChange={async (e) => {
                  await api('/api/admin/bets', { method: 'PUT', body: { bet: b.key, guest_id: e.target.value || null } }).catch((ex) => alert(ex.message));
                  load();
                }}
              >
                <option value="">— še ni razglašeno —</option>
                {guests.map((g) => (
                  <option key={g.id} value={g.id}>{guestName(g)}</option>
                ))}
              </select>
              <small className="muted">Stave: {top || 'še nobene'}</small>
            </label>
          );
        })}
      </div>
    </div>
  );
}

export default function Admin() {
  const [st, setSt] = useState(null);
  const [guests, setGuests] = useState([]);

  const loadStatus = useCallback(async () => {
    const r = await api('/api/admin/status').catch(() => ({ admin: false, adminPasswordSet: true }));
    setSt(r);
    return r;
  }, []);
  const loadGuests = useCallback(async () => {
    const r = await api('/api/admin/guests').catch(() => ({ guests: [] }));
    setGuests(r.guests);
  }, []);

  useEffect(() => {
    loadStatus().then((r) => {
      if (r.admin && r.db?.tables) loadGuests();
    });
  }, [loadStatus, loadGuests]);

  if (!st) return <main className="loading">🔐</main>;

  return (
    <main className="admin">
      <div className="admin-top">
        <h1>🔐 Admin – žurka 2027</h1>
        {st.admin && (
          <div className="row-actions">
            <a className="btn" href="/">Odpri portal ↗</a>
            <a className="btn" href="/tv">📺 TV način</a>
            <button
              className="btn"
              onClick={async () => {
                await api('/api/admin/login', { method: 'DELETE' });
                loadStatus();
              }}
            >
              Odjava
            </button>
          </div>
        )}
      </div>

      {!st.admin ? (
        <Login passwordSet={st.adminPasswordSet} onOk={() => loadStatus().then((r) => r.db?.tables && loadGuests())} />
      ) : (
        <>
          <DbStatus db={st.db} />
          {st.db.connected && !st.db.tables && <Setup onDone={() => loadStatus().then(loadGuests)} />}
          {st.db.tables && (
            <>
              <Settings />
              <AddGuests onChange={loadGuests} />
              <Guests guests={guests} onChange={loadGuests} />
              <AdminSongs />
              <AdminBets guests={guests} />
              <AdminMemories />
            </>
          )}
        </>
      )}
    </main>
  );
}
