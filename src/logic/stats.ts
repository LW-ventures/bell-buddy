import { EXERCISES, MUSCLES, type ExerciseId, type MuscleGroup } from '../program/exercises';
import { CORE_UNITS } from '../program/program';
import { addDays, startOfWeek, weekKey } from './dates';
import { programWeek, steps } from './plan';
import type { Profile, SetLog, Session } from './types';

export const GROUPS = Object.keys(MUSCLES) as MuscleGroup[];
const zero = () => Object.fromEntries(GROUPS.map((g) => [g, 0])) as Record<MuscleGroup, number>;

export const inWeek = (sessions: Session[], date: Date) => sessions.filter((s) => weekKey(s.startedAt) === weekKey(date));

/** Sets done and planned per muscle group in the calendar week of date. */
export function weekSets(sessions: Session[], profile: Profile, date: Date, running: SetLog[] = []) {
  const done = zero(), planned = zero();
  for (const s of [...inWeek(sessions, date).flatMap((x) => x.sets), ...running]) done[EXERCISES[s.exercise].muscle]++;
  const monday = startOfWeek(date);
  const week = programWeek(sessions.filter((s) => new Date(s.startedAt) < new Date(monday.getFullYear(), monday.getMonth(), monday.getDate())));
  for (const unit of CORE_UNITS) for (const step of steps(unit, week, profile)) planned[EXERCISES[step.exercise].muscle]++;
  return { done, planned };
}

/** 0..1 per group: how warm the body is this week. */
export function weekHeat(done: Record<MuscleGroup, number>, planned: Record<MuscleGroup, number>) {
  return Object.fromEntries(GROUPS.map((g) => [g, planned[g] ? Math.min(1, done[g] / planned[g]) : 0])) as Record<MuscleGroup, number>;
}

export const STREAK_MIN = 2;

/** Weeks in a row with at least two sessions. The running week only adds to it, it never breaks it. */
export function weekStreak(sessions: Session[], today: Date): number {
  const count = new Map<string, number>();
  for (const s of sessions) if (s.counted) count.set(weekKey(s.startedAt), (count.get(weekKey(s.startedAt)) ?? 0) + 1);
  const full = (d: Date) => (count.get(weekKey(d)) ?? 0) >= STREAK_MIN;
  let n = full(today) ? 1 : 0;
  for (let d = addDays(today, -7); full(d); d = addDays(d, -7)) n++;
  return n;
}

export const movedKg = (sets: SetLog[]) => sets.reduce((sum, s) => sum + (s.weight ?? 0) * s.reps * (EXERCISES[s.exercise].perSide ? 2 : 1), 0);

const LONGEST_GAP = 5 * 60000;

/** Time spent training. A long break (put aside, continued later) only counts as five minutes. */
export function trainingMinutes(startedAt: string, sets: SetLog[]): number {
  let last = new Date(startedAt).getTime(), total = 0;
  for (const s of sets) {
    const at = new Date(s.at).getTime();
    total += Math.min(LONGEST_GAP, Math.max(0, at - last));
    last = at;
  }
  return Math.max(1, Math.round(total / 60000));
}

// Weight counts first, then the harder variant, then repetitions
const better = (a: SetLog, b: SetLog) => (a.weight ?? 0) - (b.weight ?? 0) || a.variant - b.variant || a.reps - b.reps;
const best = (sets: SetLog[], id: ExerciseId) => sets.filter((s) => s.exercise === id).sort(better).pop();

/** Exercises where this session beat everything before it. The first time does not count. */
export function newBests(sets: SetLog[], earlier: Session[]): ExerciseId[] {
  const before = earlier.flatMap((s) => s.sets);
  return [...new Set(sets.map((s) => s.exercise))].filter((id) => {
    const old = best(before, id);
    return old !== undefined && better(best(sets, id)!, old) > 0;
  });
}
