import type { ExerciseId } from '../program/exercises';
import { DELOAD_WEEK, isHoliday, UNITS, WEEKS, type Program, type UnitId } from '../program/program';
import type { Profile, Session } from './types';

/** Sessions that count towards this programme. Each programme keeps its own place. */
export const coreDone = (sessions: Session[], program: Program) => sessions.filter((s) => s.counted && program.units.includes(s.unit));

/** Programme week 1..9. A week is one round of its units, not a calendar week: nothing expires. */
export const programWeek = (sessions: Session[], program: Program) => (Math.floor(coreDone(sessions, program).length / program.units.length) % WEEKS) + 1;

/** The last week is lighter by one set. Holiday units are always done in full. */
export const setsPerExercise = (unit: UnitId, week: number) => UNITS[unit].sets - (week === DELOAD_WEEK && !isHoliday(unit) ? 1 : 0);

/** Without a pull-up bar, rowing takes the place of pull-ups. */
export const unitPairs = (unit: UnitId, profile: Profile): [ExerciseId, ExerciseId][] =>
  UNITS[unit].pairs.map((p) => p.map((id) => (id === 'pullup' && !profile.hasBar ? 'row' : id)) as [ExerciseId, ExerciseId]);

export interface Step { exercise: ExerciseId; set: number; of: number; /** pause after this set */ rest: number }

export function steps(unit: UnitId, week: number, profile: Profile): Step[] {
  const n = setsPerExercise(unit, week);
  const list = unitPairs(unit, profile).flatMap((pair) =>
    Array.from({ length: n }, (_, i) => pair.map((exercise, k): Step => ({ exercise, set: i + 1, of: n, rest: k === 0 ? profile.restShort : profile.restLong }))).flat());
  list[list.length - 1].rest = 0;
  return list;
}
