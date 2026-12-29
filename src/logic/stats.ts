import { EXERCISES, MUSCLES, type ExerciseId, type MuscleGroup } from '../program/exercises';
import { isHoliday, PROGRAMS } from '../program/program';
import { weekNeed } from './trips';
import { addDays, dayKey, startOfWeek, weekKey } from './dates';
import { programWeek, steps } from './plan';
import { upcoming, type Ctx } from './schedule';
import type { Profile, SetLog, Session, Trip } from './types';

export const GROUPS = Object.keys(MUSCLES) as MuscleGroup[];
const zero = () => Object.fromEntries(GROUPS.map((g) => [g, 0])) as Record<MuscleGroup, number>;

export const inWeek = (sessions: Session[], date: Date) => sessions.filter((s) => weekKey(s.startedAt) === weekKey(date));

/** Sets done and planned per muscle group in the calendar week of date. */
export function weekSets(ctx: Ctx, date: Date, running: SetLog[] = []) {
  const { sessions, profile } = ctx;
  const done = zero(), planned = zero();
  for (const s of [...inWeek(sessions, date).flatMap((x) => x.sets), ...running]) done[EXERCISES[s.exercise].muscle]++;
  // The plan of the week as it looked on Monday: one unit per training day, of the main
  // programme at most one round. Missed days do not change the number.
  const monday = startOfWeek(date), sunday = dayKey(addDays(monday, 6)), program = PROGRAMS[profile.program];
  const before = sessions.filter((s) => dayKey(s.startedAt) < dayKey(monday));
  const week = programWeek(before, program);
  let main = 0;
  for (const { date: d, unit } of upcoming({ ...ctx, sessions: before }, monday, 7)) {
    if (dayKey(d) > sunday || (!isHoliday(unit) && main++ >= program.units.length)) continue;
    for (const step of steps(unit, week, profile)) planned[EXERCISES[step.exercise].muscle]++;
  }
  return { done, planned };
}

/** 0..1 per group: how warm the body is this week. */
export function weekHeat(done: Record<MuscleGroup, number>, planned: Record<MuscleGroup, number>) {
  const heat = Object.fromEntries(GROUPS.map((g) => [g, planned[g] ? Math.min(1, done[g] / planned[g]) : done[g] ? 1 : 0])) as Record<MuscleGroup, number>;
  // Without hip exercises the hips belong to the legs
  return planned.hips || done.hips ? heat : { ...heat, hips: heat.legs };
}

/** Groups with something planned or done: only these are shown. */
export const shownGroups = (done: Record<MuscleGroup, number>, planned: Record<MuscleGroup, number>) => GROUPS.filter((g) => planned[g] > 0 || done[g] > 0);

/** Everything the week asks for is done. */
export const allWarm = (done: Record<MuscleGroup, number>, planned: Record<MuscleGroup, number>) =>
  GROUPS.some((g) => planned[g] > 0) && GROUPS.every((g) => done[g] >= planned[g]);

export const STREAK_MIN = 2;

/** Weeks in a row with at least two sessions. The running week only adds to it, it never breaks it. */
export function weekStreak(sessions: Session[], today: Date, trips: Trip[] = []): number {
  const count = new Map<string, number>();
  for (const s of sessions) if (s.counted) count.set(weekKey(s.startedAt), (count.get(weekKey(s.startedAt)) ?? 0) + 1);
  // Weeks mostly on pause are stepped over, they neither count nor break the row
  const full = (d: Date) => { const need = weekNeed(trips, d, STREAK_MIN); return need === null ? null : (count.get(weekKey(d)) ?? 0) >= need; };
  const first = [...count.keys()].sort()[0];
  let n = full(today) ? 1 : 0;
  for (let d = addDays(today, -7); first && weekKey(d) >= first; d = addDays(d, -7)) {
    const ok = full(d);
    if (ok === false) break;
    if (ok) n++;
  }
  return n;
}

export const movedKg = (sets: SetLog[]) => sets.reduce((sum, s) => sum + (s.weight ?? 0) * s.reps * (EXERCISES[s.exercise].perSide ? 2 : 1), 0);

// A round of nine exercises and the pause before it take longer than five minutes
const LONGEST_GAP = 5 * 60000, LONGEST_ROUND = 8 * 60000;

/** Time spent training. A long break (put aside, continued later) only counts as five minutes. */
export function trainingMinutes(startedAt: string, sets: SetLog[], rounds = false): number {
  let last = new Date(startedAt).getTime(), total = 0;
  for (const s of sets) {
    const at = new Date(s.at).getTime();
    total += Math.min(rounds ? LONGEST_ROUND : LONGEST_GAP, Math.max(0, at - last));
    last = at;
  }
  return Math.max(1, Math.round(total / 60000));
}

// Weight counts first, then the harder variant, then repetitions
const better = (a: SetLog, b: SetLog) => (a.weight ?? 0) - (b.weight ?? 0) || a.variant - b.variant || a.reps - b.reps;
export const best = (sets: SetLog[], id: ExerciseId) => sets.filter((s) => s.exercise === id).sort(better).pop();

/** Exercises where this session beat everything before it. The first time does not count. */
export function newBests(sets: SetLog[], earlier: Session[]): ExerciseId[] {
  const before = earlier.flatMap((s) => s.sets);
  return [...new Set(sets.map((s) => s.exercise))].filter((id) => {
    const old = best(before, id);
    return old !== undefined && better(best(sets, id)!, old) > 0;
  });
}

export interface Day { date: Date; sets: number; /** 0..1 of the sets planned for that day */ share: number; future: boolean }

/** Whole weeks, Monday first, ending with the running week. */
export function calendar(sessions: Session[], profile: Profile, today: Date, weeks = 16): Day[] {
  const days = new Map<string, { sets: number; planned: number }>();
  for (const s of sessions) {
    const d = days.get(dayKey(s.startedAt)) ?? { sets: 0, planned: 0 };
    d.sets += s.sets.length;
    d.planned = Math.max(d.planned, steps(s.unit, s.week, profile).length);
    days.set(dayKey(s.startedAt), d);
  }
  const first = addDays(startOfWeek(today), -7 * (weeks - 1));
  return Array.from({ length: weeks * 7 }, (_, i) => {
    const date = addDays(first, i), d = days.get(dayKey(date));
    return { date, sets: d?.sets ?? 0, share: d ? Math.min(1, d.sets / d.planned) : 0, future: dayKey(date) > dayKey(today) };
  });
}

export interface Point { date: string; reps: number; weight: number | null; variant: number }

/** The best set of every session that had this exercise, oldest first. */
export function series(sessions: Session[], id: ExerciseId): Point[] {
  return sessions.flatMap((s) => {
    const top = best(s.sets, id);
    return top ? [{ date: s.startedAt, reps: top.reps, weight: top.weight, variant: top.variant }] : [];
  });
}

export interface Week { start: Date; kg: number; sessions: number }

/** Moved weight per week, from the first week with a session, at most the last `weeks`. */
export function weeklyVolume(sessions: Session[], today: Date, weeks = 8): Week[] {
  if (!sessions.length) return [];
  const all = Array.from({ length: weeks }, (_, i): Week => {
    const start = addDays(startOfWeek(today), -7 * (weeks - 1 - i)), list = inWeek(sessions, start);
    return { start, kg: movedKg(list.flatMap((s) => s.sets)), sessions: list.length };
  });
  const from = all.findIndex((w) => w.sessions > 0);
  return from < 0 ? [] : all.slice(from);
}
