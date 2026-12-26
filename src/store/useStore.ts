import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { EXERCISES, WARMUP, WARMUP_COUNT, type ExerciseId } from '../program/exercises';
import { snapState, startState } from '../logic/progression';
import { programWeek, steps } from '../logic/plan';
import { finishSession, remaining, type States } from '../logic/session';
import type { Data } from '../logic/backup';
import type { ActiveSession, BodyWeight, Feeling, Profile, Rung, Session } from '../logic/types';
import type { UnitId } from '../program/program';

interface State {
  profile: Profile | null;
  exercises: States;
  sessions: Session[];
  active: ActiveSession | null;
  saveProfile(profile: Profile): void;
  start(unit: UnitId): void;
  warm(step: number): void;
  chooseWeight(exercise: ExerciseId, rung: Rung): void;
  logSet(reps: number): void;
  restFor(seconds: number | null): void;
  endEarly(): void;
  discard(): void;
  finish(feeling: Feeling): void;
  undoSet(): void;
  skip(exercise: ExerciseId): void;
  bodyweight: BodyWeight[];
  logWeight(date: string, kg: number): void;
  removeWeight(date: string): void;
  deleteSession(id: string): void;
  restore(data: Data): void;
  reset(): void;
}

const later = (seconds: number) => Date.now() + seconds * 1000;
// crypto.randomUUID only exists on https, the app is also opened over the home network
const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
// Changes the running session, does nothing without one
const running = (change: (active: ActiveSession) => Partial<ActiveSession>) => ({ active }: State) => (active ? { active: { ...active, ...change(active) } } : {});

export const useStore = create<State>()(persist((set, get) => ({
  profile: null,
  exercises: {},
  sessions: [],
  active: null,
  bodyweight: [],

  saveProfile: (profile) => set(({ exercises }) => ({
    profile,
    exercises: Object.fromEntries(Object.values(EXERCISES).map((ex) => {
      const old = exercises[ex.id];
      return [ex.id, old ? snapState(old, ex, profile) : startState(ex, profile)];
    })),
  })),

  start: (unit) => set(({ sessions }) => ({
    active: { unit, week: programWeek(sessions), startedAt: new Date().toISOString(), sets: [], warmup: 0, warmupUntil: null, restUntil: null, override: {}, ended: false },
  })),

  warm: (step) => set(running(() => ({ warmup: step, warmupUntil: step < WARMUP_COUNT ? later(WARMUP[step].seconds) : null }))),

  chooseWeight: (exercise, rung) => set(running((active) => ({ override: { ...active.override, [exercise]: rung } }))),

  logSet: (reps) => {
    const { active, profile, exercises } = get();
    if (!active || !profile) return;
    const left = remaining(steps(active.unit, active.week, profile), active.sets, active.skipped), step = left[0];
    if (!step) return;
    const state = exercises[step.exercise]!, rung = active.override[step.exercise] ?? state;
    const sets = [...active.sets, { exercise: step.exercise, reps, weight: rung.weight, tool: rung.tool, variant: state.variant, at: new Date().toISOString() }];
    set({ active: { ...active, sets, restUntil: step.rest && left.length > 1 ? later(step.rest) : null } });
  },

  undoSet: () => set(running((active) => ({ sets: active.sets.slice(0, -1), restUntil: null, ended: false }))),
  skip: (exercise) => set(running((active) => ({ skipped: [...(active.skipped ?? []), exercise], restUntil: null }))),

  restFor: (seconds) => set(running((active) => ({ restUntil: seconds === null ? null : Math.max(active.restUntil ?? 0, Date.now()) + seconds * 1000 }))),

  endEarly: () => set(running(() => ({ ended: true, restUntil: null }))),
  discard: () => set({ active: null }),

  finish: (feeling) => {
    const { active, profile, exercises, sessions } = get();
    if (!active || !profile) return;
    const result = finishSession(active, profile, exercises, feeling, new Date(), newId());
    set({ active: null, exercises: result.states, sessions: [...sessions, result.session] });
  },

  logWeight: (date, kg) => set(({ bodyweight }) => ({ bodyweight: [...bodyweight.filter((w) => w.date !== date), { date, kg }].sort((a, b) => a.date.localeCompare(b.date)) })),
  removeWeight: (date) => set(({ bodyweight }) => ({ bodyweight: bodyweight.filter((w) => w.date !== date) })),
  deleteSession: (id) => set(({ sessions }) => ({ sessions: sessions.filter((s) => s.id !== id) })),
  restore: (data) => set({ profile: data.profile, exercises: data.exercises, sessions: data.sessions, bodyweight: data.bodyweight, active: null }),
  reset: () => set({ profile: null, exercises: {}, sessions: [], bodyweight: [], active: null }),
}), { name: 'kettlebell-trainer', version: 1, migrate: (persisted) => persisted as State }));
