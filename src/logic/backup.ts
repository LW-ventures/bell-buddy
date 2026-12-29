// Backup file: everything the app knows, as readable JSON. A file from elsewhere is checked before it replaces anything.
import { PROGRAMS, UNITS } from '../program/program';
import { EXERCISES } from '../program/exercises';
import type { States } from './session';
import type { BodyWeight, Moves, Profile, Session, Trip } from './types';
import { upgrade, VERSION } from './upgrade';

export interface Data { profile: Profile; exercises: States; sessions: Session[]; bodyweight: BodyWeight[]; moves: Moves; trips: Trip[] }
export interface Backup extends Data { exportedAt: string }

const APP = 'kettlebell-trainer';

export const writeBackup = (data: Data, now: Date) => JSON.stringify({ app: APP, version: VERSION, exportedAt: now.toISOString(), ...data }, null, 1);

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const numbers = (v: unknown) => Array.isArray(v) && v.every(isNumber);
const isDate = (v: unknown) => typeof v === 'string' && !Number.isNaN(Date.parse(v));
const isWeight = (v: unknown) => v === null || isNumber(v);
const isExercise = (id: unknown) => typeof id === 'string' && Object.hasOwn(EXERCISES, id);

const isDay = (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
const isWeekdays = (v: unknown) => Array.isArray(v) && v.every((d) => Number.isInteger(d) && d >= 0 && d <= 6);
const isMoves = (m: unknown) => isObject(m) && Object.entries(m).every(([from, to]) => isDay(from) && (to === null || isDay(to)));
const isTrip = (t: unknown) => isObject(t) && isDay(t.from) && isDay(t.to) && (t.mode === 'same' || t.mode === 'short' || t.mode === 'off') && isWeekdays(t.days);

const isProfile = (p: unknown) =>
  isObject(p) && typeof p.name === 'string' && (p.figure === 'male' || p.figure === 'female') && Object.hasOwn(PROGRAMS, p.program as string) && (p.level === 'new' || p.level === 'experienced') && isNumber(p.pushups) && isNumber(p.pullups) && typeof p.hasBar === 'boolean' &&
  numbers(p.kettlebells) && numbers(p.dumbbells) && numbers(p.trainingDays) && numbers(p.sportDays) && isNumber(p.restShort) && isNumber(p.restLong) && typeof p.sound === 'boolean' && (p.buddy === undefined || typeof p.buddy === 'boolean');

const isState = ([id, s]: [string, unknown]) =>
  isExercise(id) && isObject(s) && isWeight(s.weight) && typeof s.tool === 'string' && numbers(s.target) && isNumber(s.misses) &&
  isNumber(s.variant) && Number.isInteger(s.variant) && s.variant >= 0 && s.variant < EXERCISES[id as keyof typeof EXERCISES].variants.length;

const isSet = (s: unknown) => isObject(s) && isExercise(s.exercise) && isNumber(s.reps) && isWeight(s.weight) && isNumber(s.variant) && typeof s.at === 'string';

const isSession = (s: unknown) =>
  isObject(s) && typeof s.id === 'string' && Object.hasOwn(UNITS, s.unit as string) && isNumber(s.week) && isDate(s.startedAt) && isDate(s.endedAt) &&
  typeof s.counted === 'boolean' && Array.isArray(s.sets) && s.sets.every(isSet);

const isBodyWeight = (w: unknown) => isObject(w) && isDate(w.date) && isNumber(w.kg);

export function readBackup(text: string): { backup: Backup } | { error: string } {
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { return { error: 'Die Datei ist keine Sicherung dieser App.' }; }
  if (!isObject(raw) || raw.app !== APP) return { error: 'Die Datei ist keine Sicherung dieser App.' };
  if (!isNumber(raw.version) || raw.version < 1) return { error: 'Die Datei ist keine Sicherung dieser App.' };
  if (raw.version > VERSION) return { error: 'Die Sicherung stammt aus einer neueren Version der App.' };
  const { exportedAt, profile, exercises, sessions, bodyweight, moves, trips } = upgrade<Record<string, unknown>>(raw, raw.version);
  const ok = isDate(exportedAt) && isProfile(profile) && isObject(exercises) && Object.entries(exercises).every(isState) &&
    Array.isArray(sessions) && sessions.every(isSession) && Array.isArray(bodyweight) && bodyweight.every(isBodyWeight) &&
    isMoves(moves) && Array.isArray(trips) && trips.every(isTrip);
  if (!ok) return { error: 'Die Sicherung ist beschädigt. Es wurde nichts geändert.' };
  return { backup: { exportedAt, profile, exercises, sessions, bodyweight, moves, trips } as Backup };
}
