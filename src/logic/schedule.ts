import { PROGRAMS, UNITS, type Program, type UnitId } from '../program/program';
import { addDays, dayKey, noon, weekday } from './dates';
import { coreDone } from './plan';
import type { Profile, Session } from './types';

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

export function nextUnit(profile: Profile, sessions: Session[], today: Date): UnitId {
  const queue = openUnits(sessions, PROGRAMS[profile.program]);
  return queue[pick(queue, profile, today)];
}

export const trainedOn = (sessions: Session[], date: Date) => sessions.some((s) => s.counted && dayKey(s.startedAt) === dayKey(date));

export function upcoming(profile: Profile, sessions: Session[], today: Date, count: number): { date: Date; unit: UnitId }[] {
  const out: { date: Date; unit: UnitId }[] = [];
  if (!profile.trainingDays.length) return out;
  const program = PROGRAMS[profile.program];
  let queue = openUnits(sessions, program);
  let date = trainedOn(sessions, today) ? addDays(today, 1) : noon(today);
  while (out.length < count) {
    if (profile.trainingDays.includes(weekday(date))) {
      const [unit] = queue.splice(pick(queue, profile, date), 1);
      out.push({ date, unit });
      if (!queue.length) queue = [...program.units];
    }
    date = addDays(date, 1);
  }
  return out;
}
