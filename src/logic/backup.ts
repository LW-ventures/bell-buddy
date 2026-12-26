// Backup file: everything the app knows, as readable JSON. A file from elsewhere is checked before it replaces anything.
import { EXERCISES } from '../program/exercises';
import type { States } from './session';
import type { BodyWeight, Profile, Session } from './types';

export interface Data { profile: Profile; exercises: States; sessions: Session[]; bodyweight: BodyWeight[] }
export interface Backup extends Data { exportedAt: string }

const APP = 'kettlebell-trainer';

export const writeBackup = (data: Data, now: Date) => JSON.stringify({ app: APP, version: 1, exportedAt: now.toISOString(), ...data }, null, 1);

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const numbers = (v: unknown) => Array.isArray(v) && v.every(isNumber);
const isDate = (v: unknown) => typeof v === 'string' && !Number.isNaN(Date.parse(v));
const isWeight = (v: unknown) => v === null || isNumber(v);
const isExercise = (id: unknown) => typeof id === 'string' && Object.hasOwn(EXERCISES, id);

const isProfile = (p: unknown) =>
  isObject(p) && (p.level === 'new' || p.level === 'experienced') && isNumber(p.pushups) && isNumber(p.pullups) && typeof p.hasBar === 'boolean' &&
  numbers(p.kettlebells) && numbers(p.dumbbells) && numbers(p.trainingDays) && numbers(p.sportDays) && isNumber(p.restShort) && isNumber(p.restLong) && typeof p.sound === 'boolean';

const isState = ([id, s]: [string, unknown]) =>
  isExercise(id) && isObject(s) && isWeight(s.weight) && typeof s.tool === 'string' && numbers(s.target) && isNumber(s.misses) &&
  isNumber(s.variant) && Number.isInteger(s.variant) && s.variant >= 0 && s.variant < EXERCISES[id as keyof typeof EXERCISES].variants.length;

const isSet = (s: unknown) => isObject(s) && isExercise(s.exercise) && isNumber(s.reps) && isWeight(s.weight) && isNumber(s.variant) && typeof s.at === 'string';

const isSession = (s: unknown) =>
  isObject(s) && typeof s.id === 'string' && ['A', 'B', 'C', 'D'].includes(s.unit as string) && isNumber(s.week) && isDate(s.startedAt) && isDate(s.endedAt) &&
  typeof s.counted === 'boolean' && Array.isArray(s.sets) && s.sets.every(isSet);

const isBodyWeight = (w: unknown) => isObject(w) && isDate(w.date) && isNumber(w.kg);

export function readBackup(text: string): { backup: Backup } | { error: string } {
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { return { error: 'Die Datei ist keine Sicherung dieser App.' }; }
  if (!isObject(raw) || raw.app !== APP) return { error: 'Die Datei ist keine Sicherung dieser App.' };
  if (raw.version !== 1) return { error: 'Die Sicherung stammt aus einer neueren Version der App.' };
  const { exportedAt, profile, exercises, sessions, bodyweight } = raw;
  const ok = isDate(exportedAt) && isProfile(profile) && isObject(exercises) && Object.entries(exercises).every(isState) &&
    Array.isArray(sessions) && sessions.every(isSession) && Array.isArray(bodyweight) && bodyweight.every(isBodyWeight);
  if (!ok) return { error: 'Die Sicherung ist beschädigt. Es wurde nichts geändert.' };
  return { backup: { exportedAt, profile, exercises, sessions, bodyweight } as Backup };
}
