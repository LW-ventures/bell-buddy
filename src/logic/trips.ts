// Holidays. A trip runs from one day to another, both included, and trips never overlap.
import { addDays, dayKey, noon, startOfWeek } from './dates';
import type { Session, Trip } from './types';

export const MAX_DAYS = 60;
/** A pause of this length is worth a gentle restart. */
const LONG_PAUSE = 14;

export const tripOn = (trips: Trip[], date: Date | string) => { const key = dayKey(date); return trips.find((t) => t.from <= key && key <= t.to); };

export const tripDays = (trip: { from: string; to: string }) => Math.round((noon(`${trip.to}T12:00:00`).getTime() - noon(`${trip.from}T12:00:00`).getTime()) / 86400000) + 1;

/** Why a trip cannot be saved, or null. `replaces` is the start of the trip being changed. */
export function tripError(trips: Trip[], trip: Trip, today: Date, replaces?: string): string | null {
  if (!trip.from || !trip.to) return 'Bitte beide Tage wählen.';
  if (trip.to < trip.from) return 'Das Ende liegt vor dem Anfang.';
  if (trip.to < dayKey(today)) return 'Diese Ferien sind schon vorbei.';
  if (tripDays(trip) > MAX_DAYS) return `Höchstens ${MAX_DAYS} Tage.`;
  if (trips.some((t) => t.from !== replaces && t.from <= trip.to && trip.from <= t.to)) return 'In dieser Zeit sind schon Ferien eingetragen.';
  if (trip.mode === 'short' && !trip.days.length) return 'Wähle mindestens einen Tag.';
  return null;
}

export const saveTrip = (trips: Trip[], trip: Trip, replaces?: string): Trip[] =>
  [...trips.filter((t) => t.from !== replaces), trip].sort((a, b) => a.from.localeCompare(b.from));

/** A running trip ends yesterday, one that has not begun is deleted. */
export function endTrip(trips: Trip[], from: string, today: Date): Trip[] {
  const yesterday = dayKey(addDays(today, -1));
  return trips.flatMap((t) => (t.from !== from ? [t] : t.from > yesterday ? [] : [{ ...t, to: yesterday }]));
}

/** After two weeks or more without training, until the first session since then. */
export function restartHint(trips: Trip[], sessions: Session[], today: Date): boolean {
  const last = [...trips].reverse().find((t) => t.to < dayKey(today));
  return !!last && last.mode === 'off' && tripDays(last) >= LONG_PAUSE && !sessions.some((s) => dayKey(s.startedAt) > last.to);
}

/** How the calendar week of `date` counts for the streak: how many sessions it needs, null = it does not count at all. */
export function weekNeed(trips: Trip[], date: Date, normal: number): number | null {
  const monday = startOfWeek(date);
  let off = 0, short = 0, days = normal;
  for (let i = 0; i < 7; i++) {
    const trip = tripOn(trips, addDays(monday, i));
    if (trip?.mode === 'off') off++;
    if (trip?.mode === 'short') { short++; days = Math.min(days, trip.days.length); }
  }
  return off >= 4 ? null : short >= 4 ? days : normal;
}
