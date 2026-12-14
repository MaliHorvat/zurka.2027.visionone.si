'use client';
import { useEffect, useState } from 'react';
import { champagne, confetti } from '@/lib/client';

// Animacija ob vstopu v portal: zavesa se odpre, pok šampanjca, konfeti
export default function Welcome({ onDone }) {
  const [phase, setPhase] = useState('in');
  useEffect(() => {
    const t1 = setTimeout(() => {
      setPhase('open');
      champagne();
      confetti();
    }, 1500);
    const t2 = setTimeout(() => {
      setPhase('out');
    }, 2700);
    const t3 = setTimeout(() => onDone?.(), 3300);
    return () => [t1, t2, t3].forEach(clearTimeout);
  }, [onDone]);
  return (
    <div className={`welcome ${phase} no-fw`} onClick={() => onDone?.()}>
      <div className="curtain left" />
      <div className="curtain right" />
      <div className="welcome-text">
        <div className="welcome-pop">🍾</div>
        <div className="welcome-hi">DOBRODOŠLI</div>
        <div className="welcome-sub">na mega žuru!</div>
        <div className="slogan">Na silo na silo</div>
      </div>
    </div>
  );
}
