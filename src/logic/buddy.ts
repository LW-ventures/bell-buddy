// When Bell Buddy speaks and what he says. The greeting itself comes from greeting.ts.
import type { Step } from './plan';
import type { ActiveSession, Profile } from './types';

const HALF = ['Halbzeit. Ab hier wird es weniger.', 'Die Hälfte ist im Kasten.', 'Halb geschafft. Trink einen Schluck.'];
const LAST = ['Gleich geschafft. Sauber bis zum Ende.', 'Einmal sammeln, dann das Finale.', 'Fast durch. Ich bin bei dir.'];
const DONE = ['Das war stark.', 'Hat Spaß gemacht mit dir.', 'Jetzt bin ich auch warm.'];
const BEST = ['Neuer Bestwert. Ich hab es gespürt.', 'So viel hast du noch nie geschafft.'];

export const buddyOn = (profile: Pick<Profile, 'buddy'>) => profile.buddy !== false;

/** The day of the session picks the line, so it does not change while the pause runs. */
const pick = (lines: string[], startedAt: string) => lines[new Date(startedAt).getDate() % lines.length];

/** At most twice per training: in the first pause of the second half and in the last pause. */
export function pauseLine(planned: Step[], active: Pick<ActiveSession, 'sets' | 'skipped' | 'startedAt'>): string | null {
  const todo = planned.filter((s) => !active.skipped?.includes(s.exercise) || active.sets.some((x) => x.exercise === s.exercise));
  const pauses = todo.flatMap((s, i) => (s.rest ? [i + 1] : [])), done = active.sets.length;
  if (!done || !pauses.includes(done)) return null;
  if (done === pauses[pauses.length - 1]) return pick(LAST, active.startedAt);
  return done === pauses.find((n) => n >= todo.length / 2) ? pick(HALF, active.startedAt) : null;
}

export function doneLine({ startedAt, sets, planned, bests, full }: { startedAt: string; sets: number; planned: number; bests: number; full: boolean }): string {
  if (sets < planned) return 'Jeder Satz zählt. Bis zum nächsten Mal.';
  if (bests) return pick(BEST, startedAt);
  return full ? 'Die ganze Woche geschafft. Ich bin stolz auf dich.' : pick(DONE, startedAt);
}
