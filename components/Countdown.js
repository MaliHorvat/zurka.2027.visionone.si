'use client';
import { useEffect, useState } from 'react';
import { countdownMood, partyTimes } from '@/lib/fun';

const pad = (n) => String(n).padStart(2, '0');

export default function Countdown({ settings }) {
  const [now, setNow] = useState(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  if (now === null) return <div className="countdown" />;
  const times = partyTimes(settings);
  const left = Math.max(0, times.midnight - now);
  const d = Math.floor(left / 86400000);
  const h = Math.floor((left % 86400000) / 3600000);
  const m = Math.floor((left % 3600000) / 60000);
  const s = Math.floor((left % 60000) / 1000);
  const days = left / 86400000;
  const panic = days < 2 ? (days < 1 ? 'panic-3' : 'panic-2') : days < 5 ? 'panic-1' : '';
  return (
    <div className={`countdown ${panic}`}>
      <div className="cd-label">Do polnoči še</div>
      <div className="cd-digits">
        <span><b>{d}</b><i>dni</i></span>
        <span><b>{pad(h)}</b><i>ur</i></span>
        <span><b>{pad(m)}</b><i>min</i></span>
        <span><b>{pad(s)}</b><i>sek</i></span>
      </div>
      <div className="cd-mood">{countdownMood(now, times)}</div>
    </div>
  );
}
