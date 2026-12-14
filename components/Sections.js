'use client';
import { useEffect, useState } from 'react';
import { guestName, initials, photoUrl } from '@/lib/client';
import { STAY_LEVELS, excuseFor, randomExcuse, stayLabel, titleFor } from '@/lib/fun';

function Mini({ g }) {
  const url = photoUrl(g);
  return (
    <span className={`mini ${g.status}`}>
      {url ? <img src={url} alt="" loading="lazy" /> : <span>{initials(g)}</span>}
    </span>
  );
}

export function GuestList({ guests }) {
  const groups = [
    ['yes', 'Pridejo 🥳'],
    ['pending', 'Še razmišljajo 🤔'],
    ['no', 'Ne pridejo 💀'],
  ];
  return (
    <div className="glist">
      {groups.map(([st, title]) => {
        const list = guests.filter((g) => g.status === st);
        return (
          <div key={st} className={`glist-col ${st}`}>
            <h3>
              {title} <span className="count">{list.length}</span>
            </h3>
            {list.length === 0 && <p className="muted">Nihče. Zaenkrat.</p>}
            <ul>
              {list.map((g) => (
                <li key={g.id}>
                  <Mini g={g} />
                  <div>
                    <strong>{guestName(g)}</strong>
                    <small>{titleFor(g)}</small>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

const NOTE_COLORS = ['#ffe98a', '#ffb3d1', '#b4f0ff', '#c9ffb0', '#ffd2a1', '#dcc6ff'];

export function Wall({ guests }) {
  const notes = [];
  for (const g of guests) {
    if (g.wish_party) notes.push({ key: `p${g.id}`, g, kind: '🎉 Za žurko', text: g.wish_party });
    if (g.wish_2027) notes.push({ key: `n${g.id}`, g, kind: '✨ Za 2027', text: g.wish_2027 });
  }
  if (!notes.length) return <p className="muted center">Zid je še prazen. Bodi prvi, ki si nekaj zaželi!</p>;
  return (
    <div className="wall">
      {notes.map((n, i) => (
        <figure
          key={n.key}
          className="note"
          style={{ background: NOTE_COLORS[(n.g.id + i) % NOTE_COLORS.length], '--rot': `${((n.g.id * 37 + i * 11) % 9) - 4}deg` }}
        >
          <span className="pin" />
          <small>{n.kind}</small>
          <blockquote>{n.text}</blockquote>
          <figcaption>— {n.g.first_name}</figcaption>
        </figure>
      ))}
    </div>
  );
}

function RotatingExcuse({ id }) {
  const [ex, setEx] = useState(() => excuseFor(id));
  const [fade, setFade] = useState(false);
  useEffect(() => {
    const ms = 4500 + ((id * 977) % 3000);
    const t = setInterval(() => {
      setFade(true);
      setTimeout(() => {
        setEx((cur) => randomExcuse(cur));
        setFade(false);
      }, 350);
    }, ms);
    return () => clearInterval(t);
  }, [id]);
  return (
    <em className={`excuse-rot ${fade ? 'out' : ''}`} onClick={() => setEx((cur) => randomExcuse(cur))} title="Klikni za nov izgovor">
      »{ex}«
    </em>
  );
}

export function Shame({ guests }) {
  const list = guests.filter((g) => g.status === 'no');
  if (!list.length)
    return <p className="muted center">Sramotilna tabla je prazna. Zaenkrat so vsi junaki. 🦸</p>;
  return (
    <div className="shame">
      {list.map((g) => {
        const url = photoUrl(g);
        return (
          <div key={g.id} className="wanted">
            <div className="wanted-head">ODSOTEN</div>
            <div className="wanted-photo">{url ? <img src={url} alt="" loading="lazy" /> : <span>{initials(g)}</span>}</div>
            <strong>{guestName(g)}</strong>
            <div className="wanted-ex">
              Uradni izgovor dneva:
              <RotatingExcuse id={g.id} />
            </div>
            <div className="stamp">DEZERTER</div>
          </div>
        );
      })}
    </div>
  );
}

export function Stats({ guests }) {
  const yes = guests.filter((g) => g.status === 'yes');
  const no = guests.filter((g) => g.status === 'no');
  const pending = guests.filter((g) => g.status === 'pending');
  const stays = yes.map((g) => g.stay).filter((s) => s !== null && s !== undefined);
  const avg = stays.length ? Math.round(stays.reduce((a, b) => a + b, 0) / stays.length) : null;
  const hero = yes.filter((g) => g.stay !== null).sort((a, b) => b.stay - a.stay)[0];
  const bringers = yes.filter((g) => g.brings);
  const pct = guests.length ? Math.round((yes.length / guests.length) * 100) : 0;
  return (
    <>
      <div className="stats">
        <div className="stat"><b>{yes.length}</b><span>glav na žurki</span></div>
        <div className="stat"><b>{pct}%</b><span>udeležba</span></div>
        <div className="stat"><b>{no.length}</b><span>partibrejkerof</span></div>
        <div className="stat"><b>{pending.length}</b><span>še razmišlja</span></div>
        <div className="stat wide">
          <b>{avg === null ? '?' : STAY_LEVELS[avg].time}</b>
          <span>povprečna napovedana zdržljivost{avg !== null && <> · {STAY_LEVELS[avg].label}</>}</span>
        </div>
        {hero && (
          <div className="stat wide">
            <b>🏆 {hero.first_name}</b>
            <span>največji optimist: {stayLabel(hero.stay)}</span>
          </div>
        )}
      </div>
      {bringers.length > 0 && (
        <div className="brings card">
          <h3>Kdo kaj prinese 🧺</h3>
          <ul>
            {bringers.map((g) => (
              <li key={g.id}>
                <strong>{guestName(g)}:</strong> {g.brings}
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
