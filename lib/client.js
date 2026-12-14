'use client';

export async function api(url, opts = {}) {
  const res = await fetch(url, {
    ...opts,
    headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
    body: opts.body && typeof opts.body !== 'string' ? JSON.stringify(opts.body) : opts.body,
    cache: 'no-store',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Napaka ${res.status}`);
  return data;
}

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ img, url });
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Te slike ne znam odpreti. Poskusi JPG ali PNG.'));
    };
    img.src = url;
  });
}

// Zmanjša sliko v brskalniku. square=true → izreže kvadrat (za obraze).
export async function resizeImage(file, maxSize, { square = false, quality = 0.85 } = {}) {
  const { img, url } = await loadImage(file);
  try {
    let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;
    if (square) {
      const s = Math.min(sw, sh);
      sx = (sw - s) / 2;
      sy = (sh - s) / 2;
      sw = sh = s;
    }
    const scale = Math.min(1, maxSize / Math.max(sw, sh));
    const w = Math.round(sw * scale);
    const h = Math.round(sh * scale);
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
    return c.toDataURL('image/jpeg', quality);
  } finally {
    URL.revokeObjectURL(url);
  }
}

// ------------------------------------------------------------- zvoki (brez datotek)
let ctx;
function audio() {
  if (typeof window === 'undefined') return null;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function noise(a, seconds) {
  const buf = a.createBuffer(1, Math.floor(a.sampleRate * seconds), a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const src = a.createBufferSource();
  src.buffer = buf;
  return src;
}

// Pok zamaška + šumenje mehurčkov
export function champagne() {
  const a = audio();
  if (!a) return;
  const t = a.currentTime;
  const pop = a.createOscillator();
  const pg = a.createGain();
  pop.type = 'sine';
  pop.frequency.setValueAtTime(900, t);
  pop.frequency.exponentialRampToValueAtTime(120, t + 0.08);
  pg.gain.setValueAtTime(0.9, t);
  pg.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
  pop.connect(pg).connect(a.destination);
  pop.start(t);
  pop.stop(t + 0.15);

  const fizz = noise(a, 2.5);
  const bp = a.createBiquadFilter();
  bp.type = 'highpass';
  bp.frequency.value = 4000;
  const fg = a.createGain();
  fg.gain.setValueAtTime(0.0001, t + 0.05);
  fg.gain.exponentialRampToValueAtTime(0.25, t + 0.2);
  fg.gain.exponentialRampToValueAtTime(0.001, t + 2.4);
  fizz.connect(bp).connect(fg).connect(a.destination);
  fizz.start(t + 0.05);
}

// Žalostna trobenta: wah wah wah waaah
export function sadTrombone() {
  const a = audio();
  if (!a) return;
  const notes = [[311, 0.35], [294, 0.35], [277, 0.35], [262, 1.1]];
  let t = a.currentTime + 0.02;
  for (const [f, d] of notes) {
    const o = a.createOscillator();
    const g = a.createGain();
    const lp = a.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1200;
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(f, t);
    if (d > 1) {
      const lfo = a.createOscillator();
      const lg = a.createGain();
      lfo.frequency.value = 6;
      lg.gain.value = 6;
      lfo.connect(lg).connect(o.frequency);
      lfo.start(t);
      lfo.stop(t + d);
    }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.18, t + 0.05);
    g.gain.setValueAtTime(0.18, t + d - 0.1);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(lp).connect(g).connect(a.destination);
    o.start(t);
    o.stop(t + d + 0.02);
    t += d + 0.05;
  }
}

// ------------------------------------------------------------- konfeti
export function confetti() {
  if (typeof window === 'undefined') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const c = document.createElement('canvas');
  c.className = 'fx-canvas';
  document.body.appendChild(c);
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = (c.width = innerWidth * dpr);
  const H = (c.height = innerHeight * dpr);
  const g = c.getContext('2d');
  const colors = ['#f5d76e', '#d4af37', '#ff4fa3', '#4fd1ff', '#9dff6a', '#ffffff', '#ff8a3d'];
  const parts = Array.from({ length: 220 }, () => ({
    x: W / 2 + (Math.random() - 0.5) * W * 0.3,
    y: H * 0.6,
    vx: (Math.random() - 0.5) * 26 * dpr,
    vy: (-Math.random() * 26 - 10) * dpr,
    s: (6 + Math.random() * 8) * dpr,
    r: Math.random() * Math.PI,
    vr: (Math.random() - 0.5) * 0.4,
    c: colors[(Math.random() * colors.length) | 0],
  }));
  let frame = 0;
  (function tick() {
    g.clearRect(0, 0, W, H);
    for (const p of parts) {
      p.vy += 0.55 * dpr;
      p.vx *= 0.985;
      p.x += p.vx;
      p.y += p.vy;
      p.r += p.vr;
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.r);
      g.fillStyle = p.c;
      g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
      g.restore();
    }
    if (++frame < 220) requestAnimationFrame(tick);
    else c.remove();
  })();
}

export function guestName(g) {
  return [g?.first_name, g?.last_name].filter(Boolean).join(' ');
}

export function initials(g) {
  return ((g?.first_name?.[0] || '') + (g?.last_name?.[0] || '')).toUpperCase() || '?';
}

export function photoUrl(g) {
  return g?.has_photo ? `/api/photo/${g.id}?v=${g.photo_v}` : null;
}

// Anonimni ID brskalnika za glasovanja (top lista, stave, ocena)
export function voterId() {
  try {
    let v = localStorage.getItem('zurka_voter');
    if (!v) {
      v = (crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`).replace(/[^a-zA-Z0-9-]/g, '').slice(0, 40);
      localStorage.setItem('zurka_voter', v);
    }
    return v;
  } catch {
    window.__zurkaVoter ||= `t${Date.now()}${Math.random().toString(36).slice(2, 10)}`;
    return window.__zurkaVoter;
  }
}

// Sproži ognjemet iz kode (npr. ob polnoči)
export function burst(x, y, big = false) {
  window.dispatchEvent(new CustomEvent('zurka-fw', { detail: { x, y, big } }));
}

// Brskalnik dovoli zvok šele po prvem kliku – pokliči ob kliku
export function unlockAudio() {
  audio();
}
