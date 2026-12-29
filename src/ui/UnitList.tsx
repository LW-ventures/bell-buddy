import { Link } from 'react-router-dom';
import { CaretRight } from '@phosphor-icons/react';
import { EXERCISES } from '../program/exercises';
import { UNITS, type UnitId } from '../program/program';
import { nextRound, roundReps, setsPerExercise, unitPairs } from '../logic/plan';
import { useStore } from '../store/useStore';
import { kg, rungLabel } from './format';

/** The exercises of a unit with what is suggested right now. Each one opens its explanation. */
export default function UnitList({ unit, week }: { unit: UnitId; week: number }) {
  const profile = useStore((s) => s.profile)!, states = useStore((s) => s.exercises), sessions = useStore((s) => s.sessions);
  const round = UNITS[unit].round;
  if (round) {
    const { rung, extra } = nextRound(unit, sessions, profile);
    return (
      <>
        <p>{setsPerExercise(unit, week)} Runden mit {kg(rung.weight)}. Innerhalb einer Runde ohne Pause, danach etwa zweieinhalb Minuten.</p>
        <ul className="rows">
          {round.map(([id, reps], i) => (
            <li key={id} data-tour={i === 0 ? 'unit' : undefined}>
              <Link to={`/exercise/${id}`}>
                <span>{EXERCISES[id].name}</span>
                <b>{roundReps(reps, extra)}{EXERCISES[id].perSide && ' je Seite'}</b>
                <CaretRight aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </>
    );
  }
  return (
    <ul className="rows">
      {unitPairs(unit, profile).flat().map((id, i) => {
        const ex = EXERCISES[id], state = states[id]!, v = ex.variants[state.variant];
        return (
          <li key={id} data-tour={i === 0 ? 'unit' : undefined}>
            <Link to={`/exercise/${id}`}>
              <span>{ex.name}<small>{setsPerExercise(unit, week)} Sätze, {v.lo} bis {v.hi}{ex.perSide && ' je Seite'}</small></span>
              <b>{ex.load === 'body' ? 'Körpergewicht' : rungLabel(state)}</b>
              <CaretRight aria-hidden="true" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
