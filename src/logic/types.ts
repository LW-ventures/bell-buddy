import type { ExerciseId } from '../program/exercises';
import type { UnitId } from '../program/program';

/** 0 = Monday */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export type Level = 'new' | 'experienced';
export type Feeling = 'easy' | 'right' | 'hard';
export type Tool = 'kettlebell' | 'dumbbell' | 'body';

export type ProgramId = 'aufbau' | 'kurz' | 'sparta' | 'standfest' | 'rundum';
export type TripMode = 'same' | 'short' | 'off';
/** A holiday. Dates are YYYY-MM-DD, `to` counts. */
export interface Trip { from: string; to: string; mode: TripMode; days: Weekday[] }
/** original day -> new day, null = dropped */
export type Moves = Record<string, string | null>;

export interface Profile {
  name: string;
  figure: 'male' | 'female';
  program: ProgramId;
  level: Level;
  pushups: number;
  pullups: number;
  hasBar: boolean;
  kettlebells: number[];
  dumbbells: number[];
  trainingDays: Weekday[];
  sportDays: Weekday[];
  restShort: number;
  restLong: number;
  sound: boolean;
  /** Bell Buddy, on unless switched off */
  buddy?: boolean;
}

export interface Rung { weight: number | null; tool: Tool }

export interface ExerciseState extends Rung {
  variant: number;
  /** suggested repetitions per set */
  target: number[];
  /** sessions in a row with a set below the range */
  misses: number;
}

export interface SetLog extends Rung { exercise: ExerciseId; reps: number; variant: number; at: string }

export interface Session {
  id: string;
  unit: UnitId;
  week: number;
  startedAt: string;
  endedAt: string;
  sets: SetLog[];
  /** false when less than half of the planned sets were done: it does not advance the round or the streak */
  counted: boolean;
  feeling?: Feeling;
}

export interface BodyWeight { /** YYYY-MM-DD */ date: string; kg: number }

export interface ActiveSession {
  unit: UnitId;
  week: number;
  startedAt: string;
  sets: SetLog[];
  /** index into WARMUP, WARMUP.length once warm */
  warmup: number;
  warmupUntil: number | null;
  restUntil: number | null;
  /** exercises left out for today */
  skipped?: ExerciseId[];
  /** weight chosen by hand for this session */
  override: Partial<Record<ExerciseId, Rung>>;
  /** finished early, only the feeling question is left */
  ended: boolean;
}
