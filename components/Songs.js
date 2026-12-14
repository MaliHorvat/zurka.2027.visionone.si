'use client';
import { useCallback, useEffect, useState } from 'react';
import { api, guestName, voterId } from '@/lib/client';

export default function Songs({ guests }) {
  const [songs, setSongs] = useState(null);
  const [title, setTitle] = useState('');
  const [who, setWho] = useState('');
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await api(`/api/songs?voter=${voterId()}`);
      setSongs(r.songs);
    } catch (e) {
      setErr(e.message);
    }
  }, []);

  useEffect(() => {
    load();
    try {
      const me = localStorage.getItem('zurka_jaz');
      if (me) setWho(me);
    } catch {}
  }, [load]);

  const byId = Object.fromEntries(guests.map((g) => [g.id, g]));
  const max = Math.max(1, ...(songs || []).map((s) => s.votes));

  async function add(e) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      await api('/api/songs', { method: 'POST', body: { title, guest_id: who || null, voter: voterId() } });
      setTitle('');
      await load();
    } catch (ex) {
      setErr(ex.message);
    } finally {
      setBusy(false);
    }
  }

  async function toggle(s) {
    setSongs((list) => list.map((x) => (x.id === s.id ? { ...x, mine: !x.mine, votes: x.votes + (x.mine ? -1 : 1) } : x)));
    try {
      await api('/api/songs/vote', { method: 'POST', body: { song_id: s.id, on: !s.mine, voter: voterId() } });
    } catch (ex) {
      setErr(ex.message);
    }
    load();
  }

  return (
    <div className="songs">
      <form className="card song-add" onSubmit={add}>
        <label className="field">
          <span>Predlagaj pesem 🎶</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={160} placeholder="Izvajalec – pesem" />
        </label>
        <div className="song-add-row">
          <select value={who} onChange={(e) => setWho(e.target.value)} aria-label="Kdo predlaga">
            <option value="">— anonimni DJ —</option>
            {guests.map((g) => (
              <option key={g.id} value={g.id}>{guestName(g)}</option>
            ))}
          </select>
          <button className="btn gold" disabled={busy || title.trim().length < 2}>Dodaj na listo</button>
        </div>
        {err && <p className="err">{err}</p>}
      </form>

      {!songs ? null : songs.length === 0 ? (
        <p className="muted center">Lista je prazna. DJ bo vrtel, kar bo hotel. Nevarno! 😱</p>
      ) : (
        <ol className="chart">
          {songs.map((s, i) => (
            <li key={s.id} className={i < 3 ? `top top${i + 1}` : ''}>
              <span className="rank">{i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : i + 1}</span>
              <div className="song-main">
                <strong>{s.title}</strong>
                {byId[s.guest_id] && <small>predlaga {byId[s.guest_id].first_name}</small>}
                <div className="bar"><i style={{ width: `${(s.votes / max) * 100}%` }} /></div>
              </div>
              <button type="button" className={`vote no-fw ${s.mine ? 'on' : ''}`} onClick={() => toggle(s)} title={s.mine ? 'Umakni glas' : 'Glasuj'}>
                {s.mine ? '🔥' : '👍'} <b>{s.votes}</b>
              </button>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
