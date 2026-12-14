'use client';
import { useMemo, useState } from 'react';
import { guestName, initials, photoUrl } from '@/lib/client';
import { titleFor } from '@/lib/fun';

// Razporedi n obrazov v kroge na plošči. Vse v odstotkih premera.
function layout(n) {
  if (!n) return { size: 0, spots: [] };
  for (let s = 16; s >= 4; s -= 0.5) {
    const rings = [];
    for (let r = 47 - s / 2; r - s / 2 >= 24.5; r -= s * 1.08) {
      rings.push({ r, cap: Math.floor((2 * Math.PI * r) / (s * 1.12)) });
    }
    const total = rings.reduce((a, x) => a + x.cap, 0);
    if (total < n) continue;
    const spots = [];
    let left = n;
    rings.forEach((ring, ri) => {
      const k = Math.min(ring.cap, left);
      left -= k;
      const off = ri * 0.5 + (ri % 2 ? Math.PI / k : 0);
      for (let i = 0; i < k; i++) {
        const a = off + (i / k) * Math.PI * 2 - Math.PI / 2;
        spots.push({ x: 50 + ring.r * Math.cos(a) - s / 2, y: 50 + ring.r * Math.sin(a) - s / 2 });
      }
    });
    return { size: s, spots };
  }
  return { size: 4, spots: [] };
}

const STATUS_TXT = { yes: 'PRIDE 🥳', no: 'NE PRIDE 💀', pending: 'še razmišlja… 🤔' };

export default function Disc({ guests }) {
  const [active, setActive] = useState(null);
  const { size, spots } = useMemo(() => layout(guests.length), [guests.length]);
  const act = guests.find((g) => g.id === active);
  return (
    <div className="disc-wrap">
      <div className="disc no-fw" onMouseLeave={() => setActive(null)}>
        <div className="disc-grooves" />
        <div className="disc-shine" />
        {guests.map((g, i) => {
          const p = spots[i];
          if (!p) return null;
          const url = photoUrl(g);
          return (
            <button
              key={g.id}
              type="button"
              className={`face ${g.status} ${active === g.id ? 'on' : ''}`}
              style={{ left: `${p.x}%`, top: `${p.y}%`, width: `${size}%`, height: `${size}%` }}
              onMouseEnter={() => setActive(g.id)}
              onFocus={() => setActive(g.id)}
              onClick={() => setActive(g.id)}
              aria-label={`${guestName(g)} – ${STATUS_TXT[g.status]}`}
            >
              <span className="face-in">
                {url ? <img src={url} alt="" loading="lazy" /> : <span className="face-ini">{initials(g)}</span>}
                {g.status === 'pending' && <span className="face-badge">?</span>}
              </span>
            </button>
          );
        })}
        <div className="disc-label">
          <div className="disc-label-top">
            <small>Silvestrski hit</small>
          </div>
          <div className="disc-hole" />
          <div className="disc-label-bottom">
            <strong>2027</strong>
            <small>Kultivator team</small>
          </div>
        </div>
      </div>
      <div className="disc-caption" aria-live="polite">
        {act ? (
          <>
            <strong>{guestName(act)}</strong>
            <span className={`pill ${act.status}`}>{STATUS_TXT[act.status]}</span>
            <em>{titleFor(act)}</em>
          </>
        ) : (
          <span className="muted">Pokaži na obraz in plošča se ustavi 💿</span>
        )}
      </div>
    </div>
  );
}
