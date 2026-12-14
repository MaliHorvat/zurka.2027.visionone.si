'use client';
import { useEffect, useRef } from 'react';

// Klik kjerkoli na strani → majhen ognjemet
export default function Fireworks() {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current;
    const g = c.getContext('2d');
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let dpr = 1, W = 0, H = 0, parts = [], running = false;
    const resize = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = c.width = innerWidth * dpr;
      H = c.height = innerHeight * dpr;
    };
    resize();
    const colors = ['#f5d76e', '#ffe9a8', '#ff4fa3', '#4fd1ff', '#9dff6a', '#ff8a3d', '#c18cff'];
    const loop = () => {
      g.globalCompositeOperation = 'destination-out';
      g.fillStyle = 'rgba(0,0,0,0.28)';
      g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'lighter';
      parts = parts.filter((p) => p.life > 0);
      for (const p of parts) {
        p.vx *= 0.96;
        p.vy = p.vy * 0.96 + 0.06 * dpr;
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 1;
        g.globalAlpha = Math.max(0, p.life / p.max);
        g.fillStyle = p.c;
        g.beginPath();
        g.arc(p.x, p.y, p.s, 0, Math.PI * 2);
        g.fill();
      }
      g.globalAlpha = 1;
      if (parts.length) requestAnimationFrame(loop);
      else {
        g.clearRect(0, 0, W, H);
        running = false;
      }
    };
    const onDown = (e) => {
      if (reduce) return;
      if (e.target.closest?.('input, textarea, select, label, .no-fw')) return;
      spawn(e.clientX, e.clientY);
    };
    const onBurst = (e) => {
      if (reduce) return;
      spawn(e.detail?.x ?? innerWidth / 2, e.detail?.y ?? innerHeight / 2, e.detail?.big);
    };
    const spawn = (cx, cy, big) => {
      const x = cx * dpr, y = cy * dpr;
      const c1 = colors[(Math.random() * colors.length) | 0];
      const c2 = colors[(Math.random() * colors.length) | 0];
      const n = big ? 90 : 46;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + Math.random() * 0.2;
        const sp = (2.2 + Math.random() * 3.2) * dpr * (big ? 2.2 : 1);
        const max = 45 + Math.random() * 25;
        parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: max, max, s: (1.4 + Math.random() * 1.6) * dpr, c: i % 2 ? c1 : c2 });
      }
      if (!running) {
        running = true;
        requestAnimationFrame(loop);
      }
    };
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('zurka-fw', onBurst);
    window.addEventListener('resize', resize);
    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('zurka-fw', onBurst);
      window.removeEventListener('resize', resize);
    };
  }, []);
  return <canvas ref={ref} className="fx-canvas" aria-hidden="true" />;
}
