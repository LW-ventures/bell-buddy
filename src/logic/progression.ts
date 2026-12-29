import type { Exercise } from '../program/exercises';
import { PROGRAMS } from '../program/program';
import type { ExerciseState, Feeling, Profile, Rung } from './types';

export const SETS = 3;
export type Change = 'up' | 'variant' | 'down' | 'same' | 'stuck';

/** The heaviest kettlebell and the starting weights of a gentle programme, in kg. */
const GENTLE_MAX = 10;
const GENTLE_START = { new: 4, experienced: 6 };
const isGentle = (profile: Profile) => !!PROGRAMS[profile.program].gentle;

/** The kettlebells this person trains with, lightest first. */
export function bells(profile: Profile): Rung[] {
  const all = [...profile.kettlebells].sort((a, b) => a - b), light = all.filter((w) => w <= GENTLE_MAX);
  return (isGentle(profile) ? (light.length ? light : all.slice(0, 1)) : all).map((weight): Rung => ({ weight, tool: 'kettlebell' }));
}

/** All weights an exercise can move through, lightest first. Dumbbells only continue above the heaviest kettlebell. */
export function ladder(ex: Exercise, profile: Profile): Rung[] {
  if (ex.load === 'body') return [{ weight: null, tool: 'body' }];
  const own = bells(profile), heaviest = own[own.length - 1]?.weight ?? 0;
  const dumbbells = ex.dumbbell && !isGentle(profile) ? [...profile.dumbbells].sort((a, b) => a - b).filter((w) => w > heaviest) : [];
  return [
    ...(ex.load === 'optional' ? [{ weight: null, tool: 'body' } as Rung] : []),
    ...own,
    ...dumbbells.map((weight): Rung => ({ weight, tool: 'dumbbell' })),
  ];
}

/** The rung with this weight, else the next lighter one, else the lightest real weight. */
function fit(rungs: Rung[], weight: number | null): number {
  if (weight === null) { const none = rungs.findIndex((r) => r.weight === null); return none < 0 ? 0 : none; }
  for (let i = rungs.length - 1; i >= 0; i--) { const w = rungs[i].weight; if (w !== null && w <= weight) return i; }
  const lightest = rungs.findIndex((r) => r.weight !== null);
  return lightest < 0 ? 0 : lightest;
}

const startVariant = (ex: Exercise, profile: Profile) =>
  ex.id === 'pushup' ? (profile.pushups >= 15 ? 1 : 0) : ex.id === 'pullup' ? (profile.pullups >= 5 ? 1 : 0) : 0;

const fresh = (ex: Exercise, variant: number) => Array<number>(SETS).fill(ex.variants[variant].lo);

export function startState(ex: Exercise, profile: Profile): ExerciseState {
  const rungs = ladder(ex, profile);
  const usual = ex.start ? ex.start[profile.level] : null;
  const wanted = usual !== null && isGentle(profile) ? Math.min(usual, GENTLE_START[profile.level]) : usual;
  const rung = rungs[fit(rungs, wanted)] ?? { weight: null, tool: 'body' as const };
  const variant = startVariant(ex, profile);
  return { ...rung, variant, target: fresh(ex, variant), misses: 0 };
}

/** Keeps the progress when the equipment changes, but never points to a weight that is gone. */
export function snapState(state: ExerciseState, ex: Exercise, profile: Profile): ExerciseState {
  const rungs = ladder(ex, profile);
  if (!rungs.length) return state;
  const rung = rungs[fit(rungs, state.weight)];
  return { ...state, ...rung };
}

/** The weight to get past when an exercise has nothing harder left to offer, else null. */
export function missingWeight(state: ExerciseState, ex: Exercise, profile: Profile): number | null {
  const rungs = ladder(ex, profile), top = rungs[rungs.length - 1];
  const maxed = state.variant === ex.variants.length - 1 && state.weight === top?.weight && state.target.every((t) => t === ex.variants[state.variant].hi);
  return maxed ? top.weight : null;
}

export function advance(state: ExerciseState, ex: Exercise, profile: Profile, reps: number[], planned: number, feeling: Feeling): { state: ExerciseState; change: Change } {
  if (!reps.length) return { state, change: 'same' };
  const { lo, hi } = ex.variants[state.variant];
  const complete = reps.length >= planned;
  const allTop = complete && reps.every((r) => r >= hi);
  const nearTop = complete && reps.every((r) => r >= hi - 2);
  const rungs = ladder(ex, profile);
  const at = fit(rungs, state.weight);

  if ((allTop && feeling !== 'hard') || (feeling === 'easy' && nearTop)) {
    if (at < rungs.length - 1) return { state: { ...state, ...rungs[at + 1], target: fresh(ex, state.variant), misses: 0 }, change: 'up' };
    if (state.variant < ex.variants.length - 1) return { state: { ...state, variant: state.variant + 1, target: fresh(ex, state.variant + 1), misses: 0 }, change: 'variant' };
    return { state: { ...state, target: Array<number>(SETS).fill(hi), misses: 0 }, change: 'stuck' };
  }

  const misses = reps.some((r) => r < lo) ? state.misses + 1 : 0;
  if (misses >= 2) {
    if (state.variant > 0) return { state: { ...state, variant: state.variant - 1, target: fresh(ex, state.variant - 1), misses: 0 }, change: 'down' };
    if (at > 0) return { state: { ...state, ...rungs[at - 1], target: fresh(ex, state.variant), misses: 0 }, change: 'down' };
  }
  const target = Array.from({ length: SETS }, (_, i) => Math.max(1, Math.min(hi, (reps[i] ?? state.target[i] - 1) + 1)));
  return { state: { ...state, target, misses }, change: 'same' };
}
