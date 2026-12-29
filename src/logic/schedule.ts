import { HOLIDAY, PROGRAMS, UNITS, type Program, type UnitId } from '../program/program';
import { tripOn } from './trips';
import { addDays, dayKey, noon, weekday } from './dates';
import { coreDone } from './plan';
import type { Moves, Profile, Session, Trip } from './types';

/** Everything that decides which day has which unit. */
export interface Ctx { profile: Profile; sessions: Session[]; moves: Moves; trips: Trip[] }

/** Units of the running round that are still open, in order. */
export function openUnits(sessions: Session[], program: Program): UnitId[] {
  const done = coreDone(sessions, program);
  const inRound = done.slice(done.length - (done.length % program.units.length)).map((s) => s.unit);
  const open = program.units.filter((u) => !inRound.includes(u));
  return open.length ? open : [...program.units];
}

// Legs not on the day before other sport, as long as another unit of the round is left
const pick = (queue: UnitId[], profile: Profile, date: Date) =>
  UNITS[queue[0]].legs && queue.length > 1 && profile.sportDays.includes(weekday(addDays(date, 1))) ? 1 : 0;

export function nextUnit(ctx: Ctx, today: Date): UnitId {
  const queue = openUnits(ctx.sessions, programOn(today, ctx));
  return queue[pick(queue, ctx.profile, today)];
}

export const trainedOn = (sessions: Session[], date: Date) => sessions.some((s) => s.counted && dayKey(s.startedAt) === dayKey(date));

/** The one answer to "is there training on this day?". A move by hand beats the usual weekday. */
export function isTrainingDay(date: Date, { profile, moves, trips }: Ctx): boolean {
  const key = dayKey(date);
  if (Object.values(moves).includes(key)) return true;
  if (key in moves) return false;
  const trip = tripOn(trips, date);
  if (trip?.mode === 'off') return false;
  return (trip?.mode === 'short' ? trip.days : profile.trainingDays).includes(weekday(date));
}

/** Which programme a day belongs to. Training during a pause is always the short one. */
export function programOn(date: Date, { profile, trips }: Ctx): Program {
  const trip = tripOn(trips, date);
  const program = PROGRAMS[profile.program], same = trip?.mode === 'same';
  if (!trip) return program;
  return program.gentle ? HOLIDAY[same ? 'hipSame' : 'hipShort'] : HOLIDAY[same ? 'same' : 'short'];
}

// Nobody is planned further ahead than this, and the search always ends
const HORIZON = 120;

export function upcoming(ctx: Ctx, today: Date, count: number): { date: Date; unit: UnitId }[] {
  const { profile, sessions } = ctx;
  const out: { date: Date; unit: UnitId }[] = [];
  const queues = new Map<Program, UnitId[]>();
  let date = trainedOn(sessions, today) ? addDays(today, 1) : noon(today);
  for (let i = 0; i < HORIZON && out.length < count; i++) {
    if (isTrainingDay(date, ctx)) {
      // Holidays and the main programme each keep their own order
      const program = programOn(date, ctx);
      const queue = queues.get(program) ?? openUnits(sessions, program);
      const [unit] = queue.splice(pick(queue, profile, date), 1);
      out.push({ date, unit });
      queues.set(program, queue.length ? queue : [...program.units]);
    }
    date = addDays(date, 1);
  }
  return out;
}
