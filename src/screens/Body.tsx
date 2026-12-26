import { useRef, useState } from 'react';
import { ArrowsClockwise } from '@phosphor-icons/react';
import { useScene, type Heat } from '../figure/scene';
import Tabs from '../ui/Tabs';

// Sample data until the store exists
const heat: Heat = { shoulders: 1, legs: 1, core: 1, chest: 0.5, back: 0.5, arms: 0.04, neutral: 0.6 };

export default function Body() {
  const [turn, setTurn] = useState(0);
  const panel = useRef<HTMLElement>(null);
  useScene({ kind: 'body', heat, turn }, panel);
  return (
    <main>
      <header className="top">
        <p>Woche 5</p>
        <button className="glass round" onClick={() => setTurn(turn + 180)} aria-label={turn % 360 ? 'Von vorn zeigen' : 'Von hinten zeigen'}><ArrowsClockwise aria-hidden="true" /></button>
      </header>
      <ul className="tags">
        <li className="right" style={{ top: '16%' }}><b>6/6</b>Schultern</li>
        <li style={{ top: '18%' }}><b>3/6</b>Brust</li>
        <li className="right" style={{ top: '32%' }}><b>0/6</b>Arme</li>
      </ul>
      <section className="glass panel above-tabs" ref={panel}>
        <h1>Deine Arme sind noch kalt.</h1>
        <p>Heute: Rücken, Brust und Arme. 12 Sätze in 20 Minuten.</p>
        <button className="cta">Training starten</button>
      </section>
      <Tabs />
    </main>
  );
}
