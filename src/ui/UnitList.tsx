import { Link } from 'react-router-dom';
import { CaretRight } from '@phosphor-icons/react';
import { EXERCISES } from '../program/exercises';
import type { UnitId } from '../program/program';
import { setsPerExercise, unitPairs } from '../logic/plan';
import { useStore } from '../store/useStore';
import { rungLabel } from './format';

/** The exercises of a unit with what is suggested right now. Each one opens its explanation. */
export default function UnitList({ unit, week }: { unit: UnitId; week: number }) {
  const profile = useStore((s) => s.profile)!, states = useStore((s) => s.exercises);
  return (
    <ul className="rows">
      {unitPairs(unit, profile).flat().map((id) => {
        const ex = EXERCISES[id], state = states[id]!, v = ex.variants[state.variant];
        return (
          <li key={id}>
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
