import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { EXERCISES, WARMUP_COUNT, type ExerciseId } from '../program/exercises';
import { snapState, startState } from '../logic/progression';
import { nextRound, programWeek, ROUND_REST, roundReps, steps } from '../logic/plan';
import { finishSession, remaining, type States } from '../logic/session';
import type { Data } from '../logic/backup';
import type { ActiveSession, BodyWeight, Feeling, Moves, Profile, Rung, Session, Trip } from '../logic/types';
import { fillStates, upgrade, VERSION } from '../logic/upgrade';
import { moveDay, undoMove } from '../logic/moves';
import { endTrip, saveTrip } from '../logic/trips';
import { ALL_TIPS, type TipId, type TourId } from '../logic/tour';
import { dayKey } from '../logic/dates';
import { isHoliday, programOf, UNITS, type UnitId } from '../program/program';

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
  /** all exercises of the running round at once */
  logRound(): void;
  restFor(seconds: number | null): void;
  endEarly(): void;
  discard(): void;
  finish(feeling: Feeling): void;
  undoSet(): void;
  skip(exercise: ExerciseId): void;
  /** day of Bell Buddy's last entrance, YYYY-MM-DD */
  greeted: string;
  greet(day: string): void;
  /** where the guided tour stands, null when there is none */
  tour: TourId | null;
  /** tips of the first training that have not been shown yet */
  tips: TipId[];
  beginTour(): void;
  goTour(step: TourId | null): void;
  dropTip(tip: TipId): void;
  noTips(): void;
  bodyweight: BodyWeight[];
  moves: Moves;
  trips: Trip[];
  logWeight(date: string, kg: number): void;
  /** moves the training of a day, null drops it */
  move(day: string, to: string | null): void;
  unmove(day: string): void;
  saveTrip(trip: Trip, replaces?: string): void;
  endTrip(from: string): void;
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
  greeted: '',
  tour: null,
  tips: [],
  bodyweight: [],
  moves: {},
  trips: [],

  saveProfile: (profile) => set(({ exercises, sessions }) => ({
    profile,
    exercises: Object.fromEntries(Object.values(EXERCISES).map((ex) => {
      const old = exercises[ex.id];
      // Never trained: the starting values follow the new answers
      const trained = sessions.some((s) => s.sets.some((x) => x.exercise === ex.id));
      return [ex.id, old && trained ? snapState(old, ex, profile) : startState(ex, profile)];
    })),
  })),

  greet: (greeted) => set({ greeted }),
  // The entrance of the day would be one Bell Buddy too many
  beginTour: () => set({ tour: 'intro', tips: [...ALL_TIPS], greeted: dayKey(new Date()) }),
  goTour: (tour) => set({ tour }),
  dropTip: (tip) => set(({ tips }) => ({ tips: tips.filter((t) => t !== tip) })),
  noTips: () => set({ tips: [] }),

  // Whoever trains has no use for the tour any more
  start: (unit) => set(({ sessions }) => ({
    tour: null,
    active: { unit, week: isHoliday(unit) ? 1 : programWeek(sessions, programOf(unit)), startedAt: new Date().toISOString(), sets: [], warmup: 0, warmupUntil: null, restUntil: null, override: {}, ended: false },
  })),

  warm: (step) => set(running((active) => ({ warmup: step, warmupUntil: step < WARMUP_COUNT ? later(programOf(active.unit).warmup) : null }))),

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

  logRound: () => {
    const { active, profile, sessions } = get(), round = active && UNITS[active.unit].round;
    if (!active || !profile || !round) return;
    const left = remaining(steps(active.unit, active.week, profile), active.sets, active.skipped);
    if (!left.length) return;
    const { rung, extra } = nextRound(active.unit, sessions, profile), at = new Date().toISOString();
    const now = left.filter((s) => s.set === left[0].set).map(({ exercise }) => {
      const { weight, tool }: Rung = EXERCISES[exercise].load === 'body' ? { weight: null, tool: 'body' } : active.override[exercise] ?? rung;
      return { exercise, reps: roundReps(round.find(([id]) => id === exercise)![1], extra), weight, tool, variant: 0, at };
    });
    set({ active: { ...active, sets: [...active.sets, ...now], restUntil: left.length > now.length ? later(ROUND_REST) : null } });
  },

  // A round is logged with one tap and goes back with one tap
  undoSet: () => set(running((active) => ({ sets: active.sets.filter((s, i, all) => (UNITS[active.unit].round ? s.at !== all[all.length - 1].at : i < all.length - 1)), restUntil: null, ended: false }))),
  skip: (exercise) => set(running((active) => ({ skipped: [...(active.skipped ?? []), exercise], restUntil: null }))),

  restFor: (seconds) => set(running((active) => ({ restUntil: seconds === null ? null : Math.max(active.restUntil ?? 0, Date.now()) + seconds * 1000 }))),

  endEarly: () => set(running(() => ({ ended: true, restUntil: null }))),
  discard: () => set({ active: null }),

  finish: (feeling) => {
    const { active, profile, exercises, sessions } = get();
    if (!active || !profile) return;
    const result = finishSession(active, profile, exercises, feeling, new Date(), newId());
    // The tips belong to the first training only
    set({ active: null, exercises: result.states, sessions: [...sessions, result.session], tips: [] });
  },

  move: (day, to) => set(({ moves }) => ({ moves: moveDay(moves, day, to, new Date()) })),
  unmove: (day) => set(({ moves }) => ({ moves: undoMove(moves, day) })),

  saveTrip: (trip, replaces) => set(({ trips }) => ({ trips: saveTrip(trips, trip, replaces) })),
  endTrip: (from) => set(({ trips }) => ({ trips: endTrip(trips, from, new Date()) })),

  logWeight: (date, kg) => set(({ bodyweight }) => ({ bodyweight: [...bodyweight.filter((w) => w.date !== date), { date, kg }].sort((a, b) => a.date.localeCompare(b.date)) })),
  removeWeight: (date) => set(({ bodyweight }) => ({ bodyweight: bodyweight.filter((w) => w.date !== date) })),
  deleteSession: (id) => set(({ sessions }) => ({ sessions: sessions.filter((s) => s.id !== id) })),
  restore: (data) => set({ profile: data.profile, exercises: fillStates(data.exercises, data.profile), sessions: data.sessions, bodyweight: data.bodyweight, moves: data.moves, trips: data.trips, active: null, tour: null, tips: [] }),
  reset: () => set({ profile: null, greeted: '', tour: null, tips: [], exercises: {}, sessions: [], bodyweight: [], moves: {}, trips: [], active: null }),
}), {
  name: 'kettlebell-trainer',
  version: VERSION,
  migrate: (persisted, version) => upgrade(persisted as State, version),
  // Runs on every load: exercises added later get their starting values without a new version number
  merge: (persisted, current) => {
    const state = { ...current, ...(persisted as Partial<State>) };
    return state.profile ? { ...state, exercises: fillStates(state.exercises, state.profile) } : state;
  },
}));
