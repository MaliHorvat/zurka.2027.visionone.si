'use client';
import { useState } from 'react';
import { api } from '@/lib/client';

const WRONG = [
  'Napačno. Varnostnik je že obveščen. 🚨',
  'Ne, ne in ne. Poskusi znova.',
  'Hmm. Si sploh povabljen? 🤨',
  'Napačna koda. Pingvini so razočarani.',
  'Še en poskus in pokličemo mamo.',
];

export default function Gate({ party, onEnter }) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [n, setN] = useState(0);
  const [err, setErr] = useState(null);
  const [shake, setShake] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      await api('/api/enter', { method: 'POST', body: { code } });
      onEnter();
    } catch {
      setErr(WRONG[n % WRONG.length]);
      setN(n + 1);
      setShake(true);
      setTimeout(() => setShake(false), 500);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="gate">
      <div className={`gate-box ${shake ? 'shake' : ''}`}>
        <div className="gate-eyebrow">Strogo zaupno · samo za povabljene</div>
        <h1 className="title-main">{party?.main || 'New Year Party'}</h1>
        {party?.mid && <div className="title-kitsch">{party.mid}</div>}
        {party?.sub && <div className="title-sub">{party.sub}</div>}
        <div className="slogan">Na silo na silo</div>
        <form onSubmit={submit}>
          <label className="field">
            <span>Skrivna koda</span>
            <input value={code} onChange={(e) => setCode(e.target.value)} autoFocus autoComplete="off" placeholder="Koda iz povabila" />
          </label>
          <button className="btn gold" disabled={busy || !code}>
            {busy ? 'Preverjam …' : 'Vstopi 🍾'}
          </button>
          {err && <p className="err">{err}</p>}
        </form>
      </div>
    </main>
  );
}
