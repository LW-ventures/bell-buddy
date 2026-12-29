// Moving or dropping a single training day. The day moves, not the unit: the order stays.
import { addDays, dayKey, noon, startOfWeek } from './dates';
import { isTrainingDay, trainedOn, type Ctx } from './schedule';
import type { Moves } from './types';

/** The day this one was moved from, or the day itself. */
export const originalDay = (moves: Moves, key: string) => Object.keys(moves).find((from) => moves[from] === key) ?? key;

/** Days a training may move to: today until a week after it, without training and not yet trained on. */
export function freeDays(date: Date, ctx: Ctx, today: Date): Date[] {
  const last = dayKey(addDays(date, 7)), out: Date[] = [];
  for (let d = noon(today); dayKey(d) <= last; d = addDays(d, 1)) {
    if (!isTrainingDay(d, ctx) && !trainedOn(ctx.sessions, d)) out.push(d);
  }
  return out;
}

/** Moves the training of a day to another one, or drops it with null. Moves of past weeks fall away. */
export function moveDay(moves: Moves, key: string, to: string | null, today: Date): Moves {
  const from = originalDay(moves, key), monday = dayKey(startOfWeek(today));
  const next = { ...moves, [from]: to };
  if (to === from) delete next[from];
  return Object.fromEntries(Object.entries(next).filter(([a, b]) => a >= monday || (b !== null && b >= monday)));
}

export function undoMove(moves: Moves, key: string): Moves {
  const next = { ...moves };
  delete next[originalDay(moves, key)];
  return next;
}
