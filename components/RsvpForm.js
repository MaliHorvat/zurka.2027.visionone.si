'use client';
import { useEffect, useState } from 'react';
import { api, champagne, confetti, guestName, initials, photoUrl, sadTrombone } from '@/lib/client';
import { EXCUSES, STAY_LEVELS, excuseFor, isoToSl, randomExcuse, rsvpClosed, rsvpDeadline } from '@/lib/fun';

const EXCUSE_COUNT = EXCUSES.length;

const EMPTY = { status: '', wish_party: '', wish_2027: '', brings: '', stay: 3 };

export default function RsvpForm({ guests, onSaved, settings }) {
  const [id, setId] = useState('');
  const [pin, setPin] = useState('');
  const [f, setF] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const [excuse, setExcuse] = useState('');

  const g = guests.find((x) => String(x.id) === String(id));

  useEffect(() => {
    try {
      const last = localStorage.getItem('zurka_jaz');
      if (last && guests.some((x) => String(x.id) === last)) setId(last);
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setMsg(null);
    setPin('');
    if (!g) return setF(EMPTY);
    setExcuse(excuseFor(g.id));
    setF({
      status: g.status === 'pending' ? '' : g.status,
      wish_party: g.wish_party || '',
      wish_2027: g.wish_2027 || '',
      brings: g.brings || '',
      stay: g.stay ?? 3,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    if (!f.status) return setMsg({ err: 'Najprej povej, ali prideš. 🙃' });
    setBusy(true);
    setMsg(null);
    try {
      const r = await api('/api/rsvp', { method: 'POST', body: { id: g.id, pin, ...f, stay: Number(f.stay) } });
      try { localStorage.setItem('zurka_jaz', String(g.id)); } catch {}
      if (f.status === 'yes') {
        champagne();
        confetti();
        setMsg({ ok: `Zabeleženo! Tvoj uradni naziv: ${r.title}` });
      } else {
        sadTrombone();
        setMsg({ ok: `Zabeleženo. Tvoj uradni izgovor: »${excuse}« Vidimo se na sramotilni tabli. 💀` });
      }
      onSaved?.();
    } catch (err) {
      setMsg({ err: err.message });
    } finally {
      setBusy(false);
    }
  }

  const deadlineSl = isoToSl(settings?.rsvp_deadline);
  const hasDeadline = rsvpDeadline(settings) !== null;
  const closed = rsvpClosed(settings);
  const daysLeft = hasDeadline ? Math.ceil((rsvpDeadline(settings) - Date.now()) / 86400000) : null;

  if (closed)
    return (
      <div className="card rsvp">
        <div className="deadline closed">
          <span>🔒</span>
          <div>
            <b>Prijave so zaprte od {deadlineSl}.</b>
            <small>Kdor se ni odloču, se je odloču. Za nujne spremembe pokliči gazdo.</small>
          </div>
        </div>
      </div>
    );

  const url = photoUrl(g);
  const stay = STAY_LEVELS[Number(f.stay)] || STAY_LEVELS[3];

  return (
    <form className="card rsvp" onSubmit={submit}>
      {hasDeadline && (
        <div className={`deadline ${daysLeft !== null && daysLeft <= 3 ? 'urgent' : ''}`}>
          <span>⏰</span>
          <div>
            <b>Od {deadlineSl} glasovanje za prisotnost ne bo več mogoče!</b>
            <small>
              {daysLeft > 1 ? `Še ${daysLeft} dni, da se odločiš.` : 'Zadnji dan! Hitro!'} Kasneje odgovora ne boš mogel ne oddati ne spremeniti.
            </small>
          </div>
        </div>
      )}
      <label className="field">
        <span>Kdo si?</span>
        <select value={id} onChange={(e) => setId(e.target.value)} required>
          <option value="">— izberi svoje ime —</option>
          {guests.map((x) => (
            <option key={x.id} value={x.id}>
              {guestName(x)} {x.status === 'yes' ? '✅' : x.status === 'no' ? '❌' : ''}
            </option>
          ))}
        </select>
      </label>

      {g && (
        <>
          <div className="me">
            <div className={`me-face ${g.status}`}>
              {url ? <img src={url} alt="" /> : <span>{initials(g)}</span>}
            </div>
            <div>
              <strong>Živjo, {g.first_name}!</strong>
              <div className="muted">
                {g.status === 'pending'
                  ? 'Še nisi odgovoril. Cel portal te čaka.'
                  : 'Odgovor si že oddal, lahko ga popraviš.'}
              </div>
            </div>
          </div>

          <label className="field">
            <span>{g.has_pin ? 'Tvoj PIN' : 'Izmisli si 4-mestni PIN'}</span>
            <input
              inputMode="numeric"
              pattern="\d{4}"
              maxLength={4}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
              placeholder="••••"
              required
              autoComplete="off"
            />
            <small className="muted">
              {g.has_pin
                ? 'Isti PIN, kot si ga izbral prvič.'
                : 'Nastavi si PIN, ke ti nede kdo vdrja v MEGA ŽUR in te odjava! 🔐'}
            </small>
          </label>

          <div className="choice">
            <button
              type="button"
              className={`btn big yes ${f.status === 'yes' ? 'sel' : ''}`}
              onClick={() => setF((x) => ({ ...x, status: 'yes' }))}
            >
              JA, PRIDEM! 🥂
            </button>
            <button
              type="button"
              className={`btn big no ${f.status === 'no' ? 'sel' : ''}`}
              onClick={() => setF((x) => ({ ...x, status: 'no' }))}
            >
              Ne morem 😢
            </button>
          </div>

          {f.status === 'yes' && (
            <div className="fields">
              <div className="money">
                <span>💰</span>
                <div>
                  <b>Prispevek: okrog 10 €</b>
                  <small>Denar se pobira na žurki. Točen znesek določimo na dan dogodka ali dan prej.</small>
                </div>
              </div>
              <label className="field">
                <span>Želje za žurko 🎶</span>
                <textarea rows={2} maxLength={500} value={f.wish_party} onChange={set('wish_party')} placeholder="Glasba, pijača, hrana, kdo naj pleše na mizi …" />
              </label>
              <label className="field">
                <span>Novoletna želja za 2027 ✨</span>
                <textarea rows={2} maxLength={500} value={f.wish_2027} onChange={set('wish_2027')} placeholder="Da bi končno šel v fitnes? Da bi zadel na lotu? …" />
              </label>
              <label className="field">
                <span>Kaj prineseš? 🎁 <small className="muted">(neobvezno – ni mus)</small></span>
                <input maxLength={200} value={f.brings} onChange={set('brings')} placeholder="karte, dobro volo, al pa samo sebe, nema veze" />
              </label>
              <label className="field">
                <span>Do katere ure zdržim?</span>
                <input type="range" min={0} max={STAY_LEVELS.length - 1} step={1} value={f.stay} onChange={set('stay')} />
                <div className="stay-out">
                  <b>{stay.time}</b> {stay.label}
                </div>
              </label>
            </div>
          )}

          {f.status === 'no' && (
            <div className="fields">
              <div className="excuse-preview">
                Tvoj izgovor: <em>»{excuse}«</em>
                <button type="button" className="btn small" style={{ marginLeft: 8 }} onClick={() => setExcuse(randomExcuse(excuse))}>
                  🎲 Drug izgovor
                </button>
                <div className="muted" style={{ fontSize: '0.8rem', marginTop: 4 }}>
                  Na sramotilni tabli se ti bodo izgovori sami menjavali. Imamo jih {EXCUSE_COUNT}.
                </div>
              </div>
              <label className="field">
                <span>Vsaj novoletna želja za 2027? ✨</span>
                <textarea rows={2} maxLength={500} value={f.wish_2027} onChange={set('wish_2027')} />
              </label>
            </div>
          )}

          <button className="btn gold" disabled={busy}>
            {busy ? 'Pošiljam …' : 'Oddaj odgovor'}
          </button>
          {msg?.ok && <p className="ok">{msg.ok}</p>}
          {msg?.err && <p className="err">{msg.err}</p>}
        </>
      )}
    </form>
  );
}
