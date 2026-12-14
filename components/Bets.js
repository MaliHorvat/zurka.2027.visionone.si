'use client';
import { useCallback, useEffect, useState } from 'react';
import { api, initials, photoUrl, voterId } from '@/lib/client';
import { BETS } from '@/lib/fun';

export default function Bets({ guests }) {
  const [data, setData] = useState(null);
  const [err, setErr] = useState(null);

  const load = useCallback(async () => {
    try {
      const r = await api(`/api/bets?voter=${voterId()}`);
      setData(r.bets);
    } catch (e) {
      setErr(e.message);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const candidates = guests.filter((g) => g.status !== 'no');
  const byId = Object.fromEntries(guests.map((g) => [g.id, g]));

  async function bet(key, gid) {
    setErr(null);
    try {
      await api('/api/bets', { method: 'POST', body: { bet: key, guest_id: gid, voter: voterId() } });
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  if (!data) return null;
  return (
    <>
      {err && <p className="err">{err}</p>}
      <div className="bets">
        {BETS.map((b) => {
          const d = data[b.key] || { counts: {}, mine: null, winner: null };
          const total = Object.values(d.counts).reduce((a, n) => a + n, 0);
          const ranking = Object.entries(d.counts)
            .map(([gid, n]) => ({ g: byId[gid], n }))
            .filter((x) => x.g)
            .sort((a, b2) => b2.n - a.n)
            .slice(0, 3);
          const winner = byId[d.winner];
          return (
            <div key={b.key} className="card bet">
              <h3>{b.q}</h3>
              {winner && (
                <div className="bet-winner">
                  🏆 Uradni zmagovalec: <b>{winner.first_name}</b>
                  {d.mine === winner.id && <span> · ti si zadel! 🎯</span>}
                </div>
              )}
              <div className="bet-faces">
                {candidates.map((g) => {
                  const url = photoUrl(g);
                  return (
                    <button
                      key={g.id}
                      type="button"
                      className={`bet-face no-fw ${d.mine === g.id ? 'on' : ''}`}
                      onClick={() => bet(b.key, g.id)}
                      title={g.first_name}
                    >
                      {url ? <img src={url} alt="" loading="lazy" /> : <span>{initials(g)}</span>}
                    </button>
                  );
                })}
              </div>
              <div className="bet-results">
                {ranking.length === 0 ? (
                  <span className="muted">Še nihče ni stavil.</span>
                ) : (
                  ranking.map(({ g, n }, i) => (
                    <div key={g.id} className="bet-row">
                      <span>{['🥇', '🥈', '🥉'][i]} {g.first_name}</span>
                      <div className="bar"><i style={{ width: `${(n / total) * 100}%` }} /></div>
                      <small>{Math.round((n / total) * 100)}%</small>
                    </div>
                  ))
                )}
              </div>
              <small className="muted">{d.mine ? `Tvoja stava: ${byId[d.mine]?.first_name || '?'} (klikni drug obraz za spremembo)` : 'Klikni na obraz in stavi.'}</small>
            </div>
          );
        })}
      </div>
    </>
  );
}
