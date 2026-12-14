'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api, burst, champagne, guestName, unlockAudio } from '@/lib/client';
import { partyTimes, splitPartyName } from '@/lib/fun';
import Fireworks from '@/components/Fireworks';
import Gate from '@/components/Gate';

const SLIDE_MS = 7000;
const POLL_MS = 20000;
const BIG_COUNTDOWN_MS = 10 * 60 * 1000; // zadnjih 10 minut: velik odštevalnik
const PARTY_MS = 3 * 60 * 1000; // 3 minute ognjemeta po polnoči

const pad = (n) => String(n).padStart(2, '0');

function useNow() {
  const [now, setNow] = useState(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, []);
  return now;
}

function BigCountdown({ left, name }) {
  const s = Math.ceil(left / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const final = s <= 10;
  return (
    <div className={`tv-count ${final ? 'final' : ''}`}>
      <div className="tv-eyebrow">{name.main} · {name.sub}</div>
      {final ? (
        <div className="tv-final" key={s}>{s}</div>
      ) : (
        <div className="tv-digits">
          {h > 0 && <><span>{pad(h)}</span><em>:</em></>}
          <span>{pad(m)}</span>
          <em>:</em>
          <span>{pad(sec)}</span>
        </div>
      )}
      <div className="tv-sub">{final ? 'ODŠTEVAJ NA GLAS!!!' : 'do leta 2027'}</div>
    </div>
  );
}

function Celebrate() {
  return (
    <div className="tv-celebrate">
      <div className="tv-happy">SREČNO</div>
      <div className="tv-year">2027</div>
      <div className="slogan">Na silo na silo</div>
    </div>
  );
}

function Slideshow({ items, guests, name, left }) {
  const [i, setI] = useState(0);
  const seen = useRef(new Set());
  const queue = useRef([]);

  // nove slike gredo na vrsto takoj
  useEffect(() => {
    const fresh = items.filter((m) => !seen.current.has(m.id));
    if (seen.current.size > 0) queue.current.push(...fresh.map((m) => m.id));
    fresh.forEach((m) => seen.current.add(m.id));
  }, [items]);

  useEffect(() => {
    if (items.length < 2) return;
    const t = setInterval(() => {
      const nextId = queue.current.shift();
      if (nextId) {
        const idx = items.findIndex((m) => m.id === nextId);
        if (idx >= 0) return setI(idx);
      }
      setI((x) => (x + 1) % items.length);
    }, SLIDE_MS);
    return () => clearInterval(t);
  }, [items]);

  const byId = Object.fromEntries(guests.map((g) => [g.id, g]));
  const cur = items[i % items.length];
  const s = Math.max(0, Math.floor(left / 1000));
  return (
    <div className="tv-slides">
      {[...new Set([-1, 0, 1].map((d) => (i + d + items.length) % items.length))].map((k) => {
        const m = items[k];
        if (!m) return null;
        return <img key={m.id} src={`/api/memories/${m.id}`} alt="" className={k === i % items.length ? 'on' : ''} />;
      })}
      {cur && (cur.caption || byId[cur.guest_id]) && (
        <div className="tv-caption">
          {cur.caption}
          {byId[cur.guest_id] && <em> — 📸 {guestName(byId[cur.guest_id])}</em>}
        </div>
      )}
      <div className="tv-corner">
        <b>{name.main}</b>
        {left > 0 && (
          <span>
            do 2027: {Math.floor(s / 86400) > 0 && `${Math.floor(s / 86400)}d `}
            {pad(Math.floor((s % 86400) / 3600))}:{pad(Math.floor((s % 3600) / 60))}:{pad(s % 60)}
          </span>
        )}
      </div>
    </div>
  );
}

export default function TV() {
  const [state, setState] = useState(null);
  const [items, setItems] = useState([]);
  const [mode, setMode] = useState('auto');
  const [testOffset, setTestOffset] = useState(0);
  const [idle, setIdle] = useState(false);
  const realNow = useNow();
  const popped = useRef(false);

  const load = useCallback(async () => {
    try {
      setState(await api('/api/state'));
    } catch {
      setState({ ready: false });
    }
  }, []);

  const loadMem = useCallback(async () => {
    try {
      const r = await api('/api/memories');
      setItems(r.memories);
    } catch {}
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!state?.settings) return;
    loadMem();
    const t = setInterval(() => {
      loadMem();
      load();
    }, POLL_MS);
    return () => clearInterval(t);
  }, [state?.settings, loadMem, load]);

  // zaslon naj ne ugasne + skrij miško
  useEffect(() => {
    let lock;
    const getLock = async () => {
      try {
        lock = await navigator.wakeLock?.request('screen');
      } catch {}
    };
    getLock();
    const vis = () => document.visibilityState === 'visible' && getLock();
    document.addEventListener('visibilitychange', vis);
    let t;
    const move = () => {
      setIdle(false);
      clearTimeout(t);
      t = setTimeout(() => setIdle(true), 3000);
    };
    window.addEventListener('mousemove', move);
    window.addEventListener('pointerdown', unlockAudio);
    move();
    return () => {
      document.removeEventListener('visibilitychange', vis);
      window.removeEventListener('mousemove', move);
      window.removeEventListener('pointerdown', unlockAudio);
      clearTimeout(t);
      lock?.release?.();
    };
  }, []);

  const now = realNow === null ? null : realNow + testOffset;
  const times = state?.settings ? partyTimes(state.settings) : null;
  const left = times && now !== null ? times.midnight - now : 0;

  let view = mode;
  if (mode === 'auto' && times && now !== null) {
    if (left <= 0 && -left < PARTY_MS) view = 'celebrate';
    else if (left > 0 && left <= BIG_COUNTDOWN_MS) view = 'countdown';
    else view = items.length ? 'slides' : left > 0 ? 'countdown' : 'celebrate';
  }

  // ognjemet in pok ob polnoči
  useEffect(() => {
    if (view !== 'celebrate') {
      popped.current = false;
      return;
    }
    if (!popped.current) {
      popped.current = true;
      champagne();
    }
    const t = setInterval(() => {
      burst(Math.random() * innerWidth, innerHeight * (0.15 + Math.random() * 0.5), Math.random() < 0.4);
    }, 260);
    return () => clearInterval(t);
  }, [view]);

  if (!state) return <main className="loading">📺</main>;
  if (!state.ready) return <main className="gate"><div className="gate-box"><h1 className="title-main">Žurka se še pripravlja</h1></div></main>;
  if (state.locked) return <><Fireworks /><Gate party={state.party} onEnter={load} /></>;

  const name = splitPartyName(state.settings.party_name);

  function testMidnight() {
    setMode('auto');
    setTestOffset(times.midnight - Date.now() - 15000);
  }

  return (
    <main className={`tv ${idle ? 'idle' : ''}`}>
      <Fireworks />
      {view === 'slides' && <Slideshow items={items} guests={state.guests} name={name} left={left} />}
      {view === 'countdown' && <BigCountdown left={Math.max(0, left)} name={name} />}
      {view === 'celebrate' && <Celebrate />}

      <div className="tv-tools no-fw">
        {[
          ['auto', 'Avto'],
          ['countdown', 'Odštevanje'],
          ['slides', 'Diaprojekcija'],
          ['celebrate', 'Ognjemet'],
        ].map(([k, l]) => (
          <button key={k} className={`btn small ${mode === k ? 'sel' : ''}`} onClick={() => setMode(k)}>
            {l}
          </button>
        ))}
        <button className="btn small" onClick={testMidnight} title="Simulira zadnjih 15 sekund pred polnočjo">
          🧪 Test polnoči
        </button>
        {testOffset !== 0 && (
          <button className="btn small" onClick={() => setTestOffset(0)}>Pravi čas</button>
        )}
        <button
          className="btn small"
          onClick={() => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())}
        >
          ⛶ Cel zaslon
        </button>
        <a className="btn small" href="/">← Portal</a>
      </div>
    </main>
  );
}
