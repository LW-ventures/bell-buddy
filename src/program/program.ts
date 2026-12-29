import type { ExerciseId } from './exercises';
import type { ProgramId } from '../logic/types';

export type UnitId = 'A' | 'B' | 'C' | 'D' | 'K1' | 'K2' | 'K3' | 'K4' | 'K5';

/** A unit is two pairs of exercises that are done alternately. */
export interface Unit { id: UnitId; name: string; /** per exercise */ sets: number; /** not on the day before other sport */ legs?: boolean; pairs: [ExerciseId, ExerciseId][] }

export const UNITS: Record<UnitId, Unit> = {
  A: { id: 'A', name: 'Schultern und Zug', sets: 3, pairs: [['pullup', 'pushup'], ['press', 'lateral']] },
  B: { id: 'B', name: 'Beine und Rumpf', sets: 3, legs: true, pairs: [['splitsquat', 'pullthrough'], ['deadlift', 'swing']] },
  C: { id: 'C', name: 'Rücken, Brust und Arme', sets: 3, pairs: [['row', 'pushup'], ['curl', 'triceps']] },
  D: { id: 'D', name: 'Oberkörper', sets: 3, pairs: [['pullup', 'press'], ['lateral', 'curl']] },
  K1: { id: 'K1', name: 'Zug und Schultern', sets: 2, pairs: [['pullup', 'press'], ['curl', 'lateral']] },
  K2: { id: 'K2', name: 'Beine und Rumpf', sets: 2, legs: true, pairs: [['goblet', 'pullthrough'], ['splitsquat', 'swing']] },
  K3: { id: 'K3', name: 'Brust und Rücken', sets: 2, pairs: [['pushup', 'row'], ['floorpress', 'rearfly']] },
  K4: { id: 'K4', name: 'Zug und Arme', sets: 2, pairs: [['pullup', 'press'], ['curl', 'triceps']] },
  K5: { id: 'K5', name: 'Ganzer Körper', sets: 2, pairs: [['deadlift', 'row'], ['pushup', 'lateral']] },
};

export interface Program {
  id: ProgramId;
  name: string;
  /** one round, in order */
  units: UnitId[];
  /** voluntary, in weeks 5 to 8 */
  extra?: UnitId;
  minutes: number;
  /** seconds per warm-up movement */
  warmup: number;
  /** how long one unit takes, how often, and the advice for choosing days */
  duration: string;
  days: string;
  advice: string;
}

export const PROGRAMS: Record<ProgramId, Program> = {
  aufbau: { id: 'aufbau', name: 'Aufbau', units: ['A', 'B', 'C'], extra: 'D', minutes: 20, warmup: 45, duration: 'gut 20 Minuten', days: '3 Tage', advice: 'Am besten drei, mit einem freien Tag dazwischen.' },
  kurz: { id: 'kurz', name: 'Kurz und oft', units: ['K1', 'K2', 'K3', 'K4', 'K5'], minutes: 15, warmup: 30, duration: 'rund 15 Minuten', days: '4 bis 5 Tage', advice: 'Am besten vier bis fünf.' },
};

/** The programme a unit belongs to. Saved sessions only need to know their unit. */
export const programOf = (unit: UnitId) => Object.values(PROGRAMS).find((p) => p.units.includes(unit) || p.extra === unit)!;

export const WEEKS = 9;
export const DELOAD_WEEK = 9;
export const EXTRA_WEEKS = [5, 6, 7, 8];
