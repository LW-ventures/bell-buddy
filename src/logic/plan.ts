import type { ExerciseId } from '../program/exercises';
import { CORE_UNITS, DELOAD_WEEK, UNITS, WEEKS, type UnitId } from '../program/program';
import type { Profile, Session } from './types';

export const coreDone = (sessions: Session[]) => sessions.filter((s) => s.counted && CORE_UNITS.includes(s.unit));

/** Programme week 1..9. A week is one round of A, B and C, not a calendar week: nothing expires. */
export const programWeek = (sessions: Session[]) => (Math.floor(coreDone(sessions).length / CORE_UNITS.length) % WEEKS) + 1;

export const setsPerExercise = (week: number) => (week === DELOAD_WEEK ? 2 : 3);

/** Without a pull-up bar, rowing takes the place of pull-ups. */
export const unitPairs = (unit: UnitId, profile: Profile): [ExerciseId, ExerciseId][] =>
  UNITS[unit].pairs.map((p) => p.map((id) => (id === 'pullup' && !profile.hasBar ? 'row' : id)) as [ExerciseId, ExerciseId]);

export interface Step { exercise: ExerciseId; set: number; of: number; /** pause after this set */ rest: number }

export function steps(unit: UnitId, week: number, profile: Profile): Step[] {
  const n = setsPerExercise(week);
  const list = unitPairs(unit, profile).flatMap((pair) =>
    Array.from({ length: n }, (_, i) => pair.map((exercise, k): Step => ({ exercise, set: i + 1, of: n, rest: k === 0 ? profile.restShort : profile.restLong }))).flat());
  list[list.length - 1].rest = 0;
  return list;
}
