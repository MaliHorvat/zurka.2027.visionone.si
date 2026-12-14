'use client';
import { useCallback, useEffect, useState } from 'react';
import { api, champagne, confetti, voterId } from '@/lib/client';
import { partyTimes } from '@/lib/fun';

const LABELS = ['', 'Bolje bi bilo doma. 😐', 'Je šlo. 🙂', 'Dober žur! 😄', 'Mega žur! 🤩', 'PARTY DO POSRONEGA!!! 🔥'];

export default function Rating({ settings }) {
  const [r, setR] = useState(null);
  const [hover, setHover] = useState(0);
  const [err, setErr] = useState(null);
  const [now, setNow] = useState(null);

  const load = useCallback(async () => {
    try {
      setR(await api(`/api/rating?voter=${voterId()}`));
    } catch (e) {
      setErr(e.message);
    }
  }, []);
  useEffect(() => {
    load();
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(t);
  }, [load]);

  if (!r || now === null) return null;
  const open = now >= partyTimes(settings).start;

  async function vote(stars) {
    setErr(null);
    try {
      await api('/api/rating', { method: 'POST', body: { stars, voter: voterId() } });
      if (stars === 5) {
        champagne();
        confetti();
      }
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  const shown = hover || r.mine || 0;
  return (
    <div className="card rating">
      {open ? (
        <>
          <div className="beers no-fw" onMouseLeave={() => setHover(0)}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" className={n <= shown ? 'on' : ''} onMouseEnter={() => setHover(n)} onClick={() => vote(n)} aria-label={`${n} piv`}>
                🍺
              </button>
            ))}
          </div>
          <div className="rating-label">{shown ? LABELS[shown] : 'Koliko piv si zasluži ta žur?'}</div>
          {r.mine && <small className="muted">Tvoja ocena: {r.mine}/5 (lahko jo spremeniš)</small>}
        </>
      ) : (
        <div className="rating-label muted">🔒 Ocenjevanje se odpre, ko se žurka začne. Najprej preživi, potem oceni.</div>
      )}
      <div className="rating-avg">
        {r.count ? (
          <>
            Povprečje: <b>{r.avg.toFixed(1)}</b> / 5 🍺 · {r.count} {r.count === 1 ? 'ocena' : r.count === 2 ? 'oceni' : r.count < 5 ? 'ocene' : 'ocen'}
          </>
        ) : (
          <span className="muted">Še ni ocen.</span>
        )}
      </div>
      {err && <p className="err">{err}</p>}
    </div>
  );
}
