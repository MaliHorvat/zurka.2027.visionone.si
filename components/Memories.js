'use client';
import { useCallback, useEffect, useState } from 'react';
import { zipSync } from 'fflate';
import { api, guestName, resizeImage } from '@/lib/client';

const MAX_SIDE = 2000;

export default function Memories({ guests }) {
  const [items, setItems] = useState([]);
  const [who, setWho] = useState('');
  const [caption, setCaption] = useState('');
  const [files, setFiles] = useState([]);
  const [progress, setProgress] = useState(null);
  const [zipState, setZipState] = useState(null);
  const [open, setOpen] = useState(null);
  const [err, setErr] = useState(null);

  const load = useCallback(async () => {
    try {
      const r = await api('/api/memories');
      setItems(r.memories);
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

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(null);
      const i = items.findIndex((x) => x.id === open.id);
      if (e.key === 'ArrowRight' && items[i + 1]) setOpen(items[i + 1]);
      if (e.key === 'ArrowLeft' && items[i - 1]) setOpen(items[i - 1]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, items]);

  const byId = Object.fromEntries(guests.map((g) => [g.id, g]));

  async function upload(e) {
    e.preventDefault();
    if (!files.length) return;
    setErr(null);
    let done = 0;
    const failed = [];
    for (const file of files) {
      setProgress(`Nalagam ${done + 1} / ${files.length} …`);
      try {
        const photo = await resizeImage(file, MAX_SIDE, { quality: 0.85 });
        const thumb = await resizeImage(file, 480, { quality: 0.78 });
        await api('/api/memories', { method: 'POST', body: { photo, thumb, caption, guest_id: who || null } });
        done++;
      } catch (ex) {
        failed.push(`${file.name}: ${ex.message}`);
      }
    }
    setProgress(null);
    setFiles([]);
    setCaption('');
    e.target.reset();
    if (failed.length) setErr(`Nekaj ni šlo: ${failed.join('; ')}`);
    await load();
  }

  async function downloadAll() {
    if (!items.length) return;
    setErr(null);
    const out = {};
    let i = 0;
    for (const m of [...items].reverse()) {
      i++;
      setZipState(`Pripravljam ${i} / ${items.length} …`);
      try {
        const res = await fetch(`/api/memories/${m.id}`);
        if (!res.ok) throw new Error(res.status);
        const buf = new Uint8Array(await res.arrayBuffer());
        const g = byId[m.guest_id];
        const who = g ? `-${guestName(g).replace(/[^\p{L}\p{N}]+/gu, '_')}` : '';
        const ext = m.photo_mime === 'image/png' ? 'png' : m.photo_mime === 'image/webp' ? 'webp' : 'jpg';
        out[`zurka-2027-${String(i).padStart(3, '0')}${who}.${ext}`] = [buf, { level: 0 }];
      } catch {
        // preskoči sliko, ki je ni bilo mogoče prenesti
      }
    }
    setZipState('Pakiram ZIP …');
    const zipped = zipSync(out);
    const url = URL.createObjectURL(new Blob([zipped], { type: 'application/zip' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'spominska-knjiga-zurka-2027.zip';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    setZipState(null);
  }

  const totalMb = items.reduce((a, m) => a + (m.bytes || 0), 0) / 1e6;

  return (
    <div className="memories">
      <form className="card mem-upload" onSubmit={upload}>
        <label className="field">
          <span>Kdo nalaga?</span>
          <select value={who} onChange={(e) => setWho(e.target.value)}>
            <option value="">— skrivnostni paparazzo —</option>
            {guests.map((g) => (
              <option key={g.id} value={g.id}>
                {guestName(g)}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Opis (neobvezno)</span>
          <input maxLength={200} value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Npr. »Dokaz, da je nekdo plesal na mizi«" />
        </label>
        <label className="field file">
          <span>Slike 📸</span>
          <input type="file" accept="image/*" multiple onChange={(e) => setFiles([...e.target.files])} />
          <small className="muted">Izbereš lahko več slik naenkrat. Brskalnik jih pred nalaganjem sam pomanjša.</small>
        </label>
        <button className="btn gold" disabled={!files.length || !!progress}>
          {progress || (files.length ? `Naloži ${files.length} ${files.length === 1 ? 'sliko' : files.length === 2 ? 'sliki' : files.length < 5 ? 'slike' : 'slik'}` : 'Izberi slike')}
        </button>
        {err && <p className="err">{err}</p>}
      </form>

      <div className="mem-bar">
        <span className="muted">
          {items.length} {items.length === 1 ? 'spomin' : 'spominov'} · {totalMb.toFixed(1)} MB
        </span>
        <button type="button" className="btn" onClick={downloadAll} disabled={!items.length || !!zipState}>
          {zipState || '⬇️ Prenesi vse (ZIP)'}
        </button>
      </div>

      {items.length === 0 ? (
        <p className="muted center">Še nobenega spomina. Po polnoči bo tukaj vse polno dokazov. 📸</p>
      ) : (
        <div className="mem-grid">
          {items.map((m) => (
            <button key={m.id} type="button" className="mem-item" onClick={() => setOpen(m)}>
              <img src={`/api/memories/${m.id}?thumb=1`} alt={m.caption || 'spomin'} loading="lazy" />
              {(m.caption || byId[m.guest_id]) && (
                <span className="mem-cap">
                  {m.caption}
                  {byId[m.guest_id] && <em> — {byId[m.guest_id].first_name}</em>}
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      {open && (
        <div className="lightbox no-fw" onClick={() => setOpen(null)} role="dialog" aria-modal="true">
          <figure onClick={(e) => e.stopPropagation()}>
            <img src={`/api/memories/${open.id}`} alt={open.caption || 'spomin'} />
            <figcaption>
              <span>
                {open.caption}
                {byId[open.guest_id] && <em> — {guestName(byId[open.guest_id])}</em>}
              </span>
              <span className="lb-actions">
                <a className="btn" href={`/api/memories/${open.id}?dl=1`}>⬇️ Prenesi</a>
                <button type="button" className="btn" onClick={() => setOpen(null)}>✕</button>
              </span>
            </figcaption>
          </figure>
        </div>
      )}
    </div>
  );
}
