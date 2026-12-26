import type { ExerciseId } from './exercises';

export type UnitId = 'A' | 'B' | 'C' | 'D';

/** A unit is two pairs of exercises that are done alternately. */
export interface Unit { id: UnitId; name: string; pairs: [ExerciseId, ExerciseId][] }

export const UNITS: Record<UnitId, Unit> = {
  A: { id: 'A', name: 'Schultern und Zug', pairs: [['pullup', 'pushup'], ['press', 'lateral']] },
  B: { id: 'B', name: 'Beine und Rumpf', pairs: [['splitsquat', 'pullthrough'], ['deadlift', 'swing']] },
  C: { id: 'C', name: 'Rücken, Brust und Arme', pairs: [['row', 'pushup'], ['curl', 'triceps']] },
  D: { id: 'D', name: 'Oberkörper', pairs: [['pullup', 'press'], ['lateral', 'curl']] },
};

/** The units that make up one round, in order. D is a voluntary extra. */
export const CORE_UNITS: UnitId[] = ['A', 'B', 'C'];
export const PROGRAM_NAME = 'Aufbau';
export const WEEKS = 9;
export const DELOAD_WEEK = 9;
export const EXTRA_WEEKS = [5, 6, 7, 8];
