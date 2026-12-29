import type { ExerciseId } from '../program/exercises';
import { DELOAD_WEEK, isHoliday, UNITS, WEEKS, type Program, type UnitId } from '../program/program';
import type { Profile, Rung, Session } from './types';
import { bells } from './progression';

/** Sessions that count towards this programme. Each programme keeps its own place. */
export const coreDone = (sessions: Session[], program: Program) => sessions.filter((s) => s.counted && program.units.includes(s.unit));

/** Programme week 1..9. A week is one round of its units, not a calendar week: nothing expires. */
export const programWeek = (sessions: Session[], program: Program) => (Math.floor(coreDone(sessions, program).length / program.units.length) % WEEKS) + 1;

/** The last week is lighter by one set. Holiday units are always done in full. */
export const setsPerExercise = (unit: UnitId, week: number) => UNITS[unit].sets - (week === DELOAD_WEEK && !isHoliday(unit) ? 1 : 0);

/** Without a pull-up bar, rowing takes the place of pull-ups. */
export const unitPairs = (unit: UnitId, profile: Profile): [ExerciseId, ExerciseId][] =>
  UNITS[unit].pairs.map((p) => p.map((id) => (id === 'pullup' && !profile.hasBar ? 'row' : id)) as [ExerciseId, ExerciseId]);

/** Every exercise of a unit once, in order. */
export const unitExercises = (unit: UnitId, profile: Profile): ExerciseId[] => UNITS[unit].round?.map(([id]) => id) ?? unitPairs(unit, profile).flat();

/** Pause between two rounds, in seconds. */
export const ROUND_REST = 150;

export interface Step { exercise: ExerciseId; set: number; of: number; /** pause after this set */ rest: number }

export function steps(unit: UnitId, week: number, profile: Profile): Step[] {
  const n = setsPerExercise(unit, week), round = UNITS[unit].round;
  if (round) return Array.from({ length: n }, (_, i) => round.map(([exercise], k): Step => ({ exercise, set: i + 1, of: n, rest: k === round.length - 1 && i < n - 1 ? ROUND_REST : 0 }))).flat();
  const list = unitPairs(unit, profile).flatMap((pair) =>
    Array.from({ length: n }, (_, i) => pair.map((exercise, k): Step => ({ exercise, set: i + 1, of: n, rest: k === 0 ? profile.restShort : profile.restLong }))).flat());
  list[list.length - 1].rest = 0;
  return list;
}

/** How much a unit is, in words. */
export function amount(unit: UnitId, week: number, profile: Profile): string {
  const round = UNITS[unit].round;
  return round ? `${setsPerExercise(unit, week)} Runden mit ${round.length} Übungen` : `${steps(unit, week, profile).length} Sätze`;
}

export interface Round { rung: Rung; /** on top of the written repetitions */ extra: number }
const MAX_EXTRA = 3;

/** Repetitions of one exercise in a round. Long sets grow twice as fast. */
export const roundReps = (base: number, extra: number) => base + extra * (base >= 10 ? 2 : 1);

/** One bell for the whole round. More repetitions first, then the next bell, judged by the last time. */
export function nextRound(unit: UnitId, sessions: Session[], profile: Profile): Round {
  const rungs = bells(profile), round = UNITS[unit].round ?? [];
  const at = (weight: number) => Math.max(0, rungs.filter((r) => r.weight! <= weight).length - 1);
  const last = sessions.filter((s) => s.unit === unit && s.sets.some((x) => x.weight !== null)).pop();
  const lifted = last?.sets.filter((s) => s.weight !== null) ?? [], final = lifted[lifted.length - 1];
  if (!last || !final) return { rung: rungs[at(profile.level === 'new' ? 6 : 10)], extra: 0 };
  const [id, base] = round.find(([exercise]) => exercise === final.exercise)!;
  const i = at(final.weight!), extra = Math.max(0, Math.round((final.reps - base) / (roundReps(base, 1) - base)));
  const rounds = last.sets.filter((s) => s.exercise === id).length;
  if (rounds < setsPerExercise(unit, last.week)) {
    if (last.feeling !== 'hard') return { rung: rungs[i], extra };
    return extra ? { rung: rungs[i], extra: extra - 1 } : { rung: rungs[Math.max(0, i - 1)], extra: 0 };
  }
  // A light week must not push the weight up
  const next = extra + (last.week === DELOAD_WEEK || last.feeling === 'hard' ? 0 : last.feeling === 'easy' ? 2 : 1);
  if (next <= MAX_EXTRA) return { rung: rungs[i], extra: next };
  return i < rungs.length - 1 ? { rung: rungs[i + 1], extra: 0 } : { rung: rungs[i], extra: MAX_EXTRA };
}
