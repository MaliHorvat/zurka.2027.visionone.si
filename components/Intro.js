'use client';
import { useRef, useState } from 'react';
import { champagne, confetti } from '@/lib/client';

// Smešna vprašanja, preden gost pride do vpisa kode.
// runaway: gumb »NE« beži pred prstom/miško.
const STEPS = [
  {
    emoji: '🎆',
    q: 'Si prpravleni na novo leto?',
    yes: ['DA!'],
  },
  {
    emoji: '🤨',
    q: 'Si siguren? Nega tü heca.',
    yes: ['DA, SIGURNO'],
    runaway: 'NE',
  },
  {
    emoji: '🫀',
    q: 'Maš doma rezervna jetra?',
    yes: ['Mam dve! 💪', 'Ka je to?'],
  },
  {
    emoji: '😴',
    q: 'Oblubiš ke neboš prvi zospa na mize?',
    yes: ['Obluben 🤞', 'Nič ne obluben 😅'],
  },
  {
    emoji: '🍺',
    q: 'Pa za konec: kak dugo zdržiš?',
    yes: ['Do polnoči', 'Do vujtrega', 'Do 2028'],
  },
  {
    emoji: '🔥',
    q: 'Zadnje vprašanje: si za MEGA ŽUR?',
    yes: ['NA SILO NA SILO!'],
    final: true,
  },
];

const RUNAWAY_LINES = ['NE', 'Ne?', 'Res ne?', 'Ne moreš me ujet', 'Haha', 'Daj no…', 'OK, DA 🙄'];

export default function Intro({ onDone }) {
  const [i, setI] = useState(0);
  const [anim, setAnim] = useState(0);
  const [pos, setPos] = useState(null);
  const [escapes, setEscapes] = useState(0);
  const box = useRef(null);
  const step = STEPS[i];

  function next() {
    if (step.final) {
      champagne();
      confetti();
      setTimeout(onDone, 700);
      return;
    }
    setI(i + 1);
    setAnim((a) => a + 1);
    setPos(null);
    setEscapes(0);
  }

  const gaveUp = escapes >= RUNAWAY_LINES.length - 1;

  function flee(e) {
    if (gaveUp) return;
    e.preventDefault();
    const b = box.current?.getBoundingClientRect();
    if (!b) return;
    const w = 140, h = 48;
    setPos({ left: Math.random() * Math.max(10, b.width - w), top: Math.random() * Math.max(10, b.height - h) });
    setEscapes((n) => n + 1);
  }

  return (
    <main className="gate intro">
      <div className="gate-box intro-box" ref={box}>
        <div className="intro-dots" aria-hidden="true">
          {STEPS.map((_, k) => (
            <span key={k} className={k <= i ? 'on' : ''} />
          ))}
        </div>
        <div key={anim} className="intro-step">
          <div className="intro-emoji">{step.emoji}</div>
          <h1 className="intro-q">{step.q}</h1>
          <div className="intro-btns">
            {step.yes.map((label) => (
              <button key={label} type="button" className="btn gold intro-yes" onClick={next}>
                {label}
              </button>
            ))}
            {step.runaway && !pos && (
              <button type="button" className="btn intro-no" onPointerEnter={flee} onPointerDown={flee} onClick={gaveUp ? next : undefined}>
                {RUNAWAY_LINES[escapes]}
              </button>
            )}
          </div>
        </div>
        {step.runaway && pos && (
          <button
            type="button"
            className="btn intro-no floating"
            style={{ left: pos.left, top: pos.top }}
            onPointerEnter={flee}
            onPointerDown={flee}
            onClick={gaveUp ? next : undefined}
          >
            {RUNAWAY_LINES[escapes]}
          </button>
        )}
        <button type="button" className="intro-skip" onClick={onDone}>
          preskoči →
        </button>
      </div>
    </main>
  );
}
