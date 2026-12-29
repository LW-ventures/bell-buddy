import type { ExerciseId } from './exercises';
import type { ProgramId } from '../logic/types';

export type UnitId = 'A' | 'B' | 'C' | 'D' | 'K1' | 'K2' | 'K3' | 'K4' | 'K5' | 'L1' | 'L2' | 'H1' | 'H2' | 'G1' | 'G2' | 'G3' | 'R1' | 'R2' | 'S1' | 'S2' | 'HR' | 'HS';

/** A unit is pairs of exercises that are done alternately, or one round of exercises without putting the bell down. */
export interface Unit { id: UnitId; name: string; /** per exercise */ sets: number; /** not on the day before other sport */ legs?: boolean; pairs: [ExerciseId, ExerciseId][]; /** exercise and repetitions; sets then counts the rounds */ round?: [ExerciseId, number][] }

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
  // One bell, nine exercises, no pause within a round
  L1: { id: 'L1', name: 'King Leonidas', sets: 5, pairs: [], round: [['row', 5], ['clean', 5], ['swing', 5], ['goblet', 5], ['curl', 5], ['triceps', 5], ['pullover', 5], ['halo', 10], ['pushup', 10]] },
  // What the round leaves out: pulling and pressing overhead, single-leg work, the sides of the trunk
  L2: { id: 'L2', name: 'Phalanx', sets: 3, legs: true, pairs: [['pullup', 'splitsquat'], ['press', 'deadlift'], ['lateral', 'sideplank']] },
  // Hip stability with light weights
  H1: { id: 'H1', name: 'Sicher stehen', sets: 3, pairs: [['hiphike', 'sideplank'], ['deadlift', 'slbridge']] },
  H2: { id: 'H2', name: 'Stabil bewegen', sets: 3, pairs: [['stepup', 'sideraise'], ['march', 'birddog']] },
  // One pair for the hips, one for the rest of the body
  G1: { id: 'G1', name: 'Becken und Kniebeuge', sets: 3, pairs: [['hiphike', 'sideplank'], ['goblet', 'row']] },
  G2: { id: 'G2', name: 'Balance und Schultern', sets: 3, pairs: [['deadlift', 'sideraise'], ['press', 'slbridge']] },
  G3: { id: 'G3', name: 'Stufe und Brust', sets: 3, pairs: [['stepup', 'march'], ['floorpress', 'halo']] },
  // On holiday, without any equipment
  R1: { id: 'R1', name: 'Oberkörper unterwegs', sets: 3, pairs: [['pushup', 'prone'], ['pike', 'taps']] },
  R2: { id: 'R2', name: 'Beine und Arme unterwegs', sets: 3, legs: true, pairs: [['lunge', 'dips'], ['bridge', 'prone']] },
  S1: { id: 'S1', name: 'Oberkörper unterwegs', sets: 2, pairs: [['pushup', 'prone'], ['pike', 'taps']] },
  S2: { id: 'S2', name: 'Beine und Arme unterwegs', sets: 2, legs: true, pairs: [['lunge', 'dips'], ['bridge', 'prone']] },
  HR: { id: 'HR', name: 'Hüfte unterwegs', sets: 3, pairs: [['hiphike', 'sideplank'], ['slbridge', 'birddog']] },
  HS: { id: 'HS', name: 'Hüfte unterwegs', sets: 2, pairs: [['hiphike', 'sideplank'], ['slbridge', 'birddog']] },
};

type HolidayId = 'same' | 'short' | 'hipSame' | 'hipShort';

export interface Program<Id = ProgramId | HolidayId> {
  id: Id;
  name: string;
  /** what it is for, in one sentence */
  about: string;
  /** light weights, calm movements, a warm-up without push-ups */
  gentle?: boolean;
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

export const PROGRAMS: Record<ProgramId, Program<ProgramId>> = {
  aufbau: { id: 'aufbau', name: 'Aufbau', about: 'Muskeln und Kraft für den ganzen Körper.', units: ['A', 'B', 'C'], extra: 'D', minutes: 20, warmup: 45, duration: 'gut 20 Minuten', days: '3 Tage', advice: 'Am besten drei, mit einem freien Tag dazwischen.' },
  kurz: { id: 'kurz', name: 'Kurz und oft', about: 'Dasselbe Ziel in kleineren Portionen.', units: ['K1', 'K2', 'K3', 'K4', 'K5'], minutes: 15, warmup: 30, duration: 'rund 15 Minuten', days: '4 bis 5 Tage', advice: 'Am besten vier bis fünf.' },
  sparta: { id: 'sparta', name: 'Sparta', about: 'Fünf harte Runden mit einer Kettlebell, im Wechsel mit schweren Grundübungen.', units: ['L1', 'L2'], minutes: 30, warmup: 45, duration: 'rund 30 Minuten', days: '2 bis 3 Tage', advice: 'Zwei oder drei, mit mindestens einem freien Tag dazwischen.' },
  standfest: { id: 'standfest', name: 'Standfest', about: 'Nur Hüfte: hält das Becken bei jedem Schritt stabil.', gentle: true, units: ['H1', 'H2'], minutes: 20, warmup: 45, duration: 'gut 20 Minuten', days: '2 bis 3 Tage', advice: 'Zwei reichen, drei sind besser. Mit einem freien Tag dazwischen.' },
  rundum: { id: 'rundum', name: 'Rundum standfest', about: 'Hüfte zuerst, dazu der ganze Körper, um kräftig und beweglich zu bleiben.', gentle: true, units: ['G1', 'G2', 'G3'], minutes: 20, warmup: 45, duration: 'gut 20 Minuten', days: '2 bis 3 Tage', advice: 'Am besten drei, mit einem freien Tag dazwischen.' },
};

/** What runs during a holiday. It has its own order and never moves the main programme. */
export const HOLIDAY: Record<HolidayId, Program> = {
  same: { id: 'same', name: 'Ferien', about: '', units: ['R1', 'R2'], minutes: 20, warmup: 45, duration: 'rund 20 Minuten', days: 'wie gewohnt', advice: '' },
  short: { id: 'short', name: 'Ferien, kürzer', about: '', units: ['S1', 'S2'], minutes: 15, warmup: 30, duration: 'rund 15 Minuten', days: 'frei wählbar', advice: '' },
  hipSame: { id: 'hipSame', name: 'Ferien', about: '', gentle: true, units: ['HR'], minutes: 20, warmup: 45, duration: 'gut 20 Minuten', days: 'wie gewohnt', advice: '' },
  hipShort: { id: 'hipShort', name: 'Ferien, kürzer', about: '', gentle: true, units: ['HS'], minutes: 15, warmup: 30, duration: 'rund 15 Minuten', days: 'frei wählbar', advice: '' },
};

export const isHoliday = (unit: UnitId) => Object.values(HOLIDAY).some((p) => p.units.includes(unit));

/** The programme a unit belongs to. Saved sessions only need to know their unit. */
export const programOf = (unit: UnitId) => [...Object.values(PROGRAMS), ...Object.values(HOLIDAY)].find((p) => p.units.includes(unit) || p.extra === unit)!;

export const WEEKS = 9;
export const DELOAD_WEEK = 9;
export const EXTRA_WEEKS = [5, 6, 7, 8];
