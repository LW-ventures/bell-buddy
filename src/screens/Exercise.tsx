import { useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from '@phosphor-icons/react';
import { useScene, type Heat } from '../figure/scene';
import { useStore } from '../store/useStore';
import { EXERCISES, MUSCLES, warms, type ExerciseId } from '../program/exercises';
import { GROUPS } from '../logic/stats';
import { rungLabel } from '../ui/format';

/** Look at a movement in peace, outside a training session. */
export default function Exercise() {
  const { id } = useParams();
  const states = useStore((s) => s.exercises), navigate = useNavigate();
  const [atEnd, setAtEnd] = useState(false);
  const panel = useRef<HTMLElement>(null);
  const ex = Object.hasOwn(EXERCISES, id ?? '') ? EXERCISES[id as ExerciseId] : null;
  const state = ex && states[ex.id];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const heat = { ...Object.fromEntries(GROUPS.map((g) => [g, ex?.muscle === g ? 0.95 : ex && warms(ex, g) ? 0.68 : 0.22])), neutral: 0.5 } as Heat;
  const variant = ex && state ? ex.variants[state.variant] : null;
  useScene(variant ? { kind: 'exercise', move: variant.move, heat, bell: state!.weight !== null, paused: false, hold: still ? (atEnd ? 0.46 : 0) : undefined } : { kind: 'cold' }, panel);

  if (!ex || !state || !variant) return <Navigate to="/plan" replace />;
  return (
    <main className="side">
      <header className="top">
        <button className="glass round" onClick={() => navigate(-1)} aria-label="Zurück"><ArrowLeft aria-hidden="true" /></button>
        {still && <button className="glass soft" onClick={() => setAtEnd(!atEnd)}>{atEnd ? 'Anfang zeigen' : 'Ende zeigen'}</button>}
      </header>
      <p className="fallback">{ex.name}</p>
      <section className="glass panel reading" ref={panel}>
        <h1>{ex.name}</h1>
        <p className="sub">{MUSCLES[ex.muscle]}, {variant.lo} bis {variant.hi}{ex.perSide && ' je Seite'}{ex.load !== 'body' && `, ${rungLabel(state)}`}</p>
        {variant.hint && <p className="sub">{variant.hint}</p>}
        <ol className="how">{ex.how.map((line) => <li key={line}>{line}</li>)}</ol>
        <h2>Häufiger Fehler</h2>
        <p>{ex.mistake}</p>
      </section>
    </main>
  );
}
