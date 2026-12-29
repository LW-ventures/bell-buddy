import { describe, expect, it } from 'vitest';
import { EXERCISES } from '../program/exercises';
import { PROGRAMS, UNITS } from '../program/program';
import * as moves from '../figure/exercises.js';
import { amount, nextRound, roundReps, ROUND_REST, steps, unitExercises } from './plan';
import { bells, ladder, startState } from './progression';
import { programOn, upcoming } from './schedule';
import { finishSession } from './session';
import { weekHeat, weekSets } from './stats';
import type { ActiveSession, Feeling, Profile, Session, SetLog } from './types';

const profile: Profile = { name: '', figure: 'male', program: 'sparta', level: 'experienced', pushups: 20, pullups: 6, hasBar: true, kettlebells: [4, 6, 10], dumbbells: [10], trainingDays: [0, 2], sportDays: [], restShort: 30, restLong: 45, sound: true };
const hip: Profile = { ...profile, program: 'standfest', level: 'new', kettlebells: [4, 6, 10, 16] };
const monday = new Date('2026-03-02T18:00:00');

/** A finished round unit: how many rounds, with which bell and how many extra repetitions. */
const rounds = (n: number, weight: number, extra: number, feeling: Feeling, week = 1): Session => ({
  id: `${n}${weight}${extra}`, unit: 'L1', week, startedAt: monday.toISOString(), endedAt: monday.toISOString(), counted: true, feeling,
  sets: Array.from({ length: n }, (_, i) => UNITS.L1.round!.map(([exercise, reps]): SetLog => {
    const body = EXERCISES[exercise].load === 'body';
    return { exercise, reps: roundReps(reps, extra), weight: body ? null : weight, tool: body ? 'body' : 'kettlebell', variant: 0, at: `${i}` };
  })).flat(),
});

describe('all programmes', () => {
  it('only use exercises whose movements exist', () => {
    for (const ex of Object.values(EXERCISES)) for (const v of ex.variants) {
      expect(moves.meta[v.move], v.move).toBeDefined();
      for (const t of [0, 0.2, 0.46, 0.8]) expect(JSON.stringify((moves as unknown as Record<string, (t: number) => unknown>)[v.move](t)), v.move).not.toContain('null');
    }
  });
  it('give every unit something to do', () => {
    for (const p of Object.values(PROGRAMS)) for (const u of p.units) expect(steps(u, 1, profile).length, u).toBeGreaterThan(0);
  });
});

describe('rounds', () => {
  it('rest only after a full round and never after the last', () => {
    const list = steps('L1', 1, profile);
    expect(list).toHaveLength(45);
    expect(list.filter((s) => s.rest).map((s) => [s.exercise, s.set, s.rest])).toEqual([1, 2, 3, 4].map((n) => ['pushup', n, ROUND_REST]));
    expect(list.slice(0, 3).map((s) => s.exercise)).toEqual(['row', 'clean', 'swing']);
    expect(amount('L1', 1, profile)).toBe('5 Runden mit 9 Übungen');
    expect(amount('L1', 9, profile)).toBe('4 Runden mit 9 Übungen');
    expect(unitExercises('L1', profile)).toHaveLength(9);
  });
  it('start with a bell that fits the level', () => {
    expect(nextRound('L1', [], profile)).toMatchObject({ rung: { weight: 10 }, extra: 0 });
    expect(nextRound('L1', [], { ...profile, level: 'new' }).rung.weight).toBe(6);
    expect(nextRound('L1', [], { ...profile, kettlebells: [12] }).rung.weight).toBe(12);
  });
  it('grow in repetitions, then in weight', () => {
    expect(nextRound('L1', [rounds(5, 6, 0, 'right')], profile)).toMatchObject({ rung: { weight: 6 }, extra: 1 });
    expect(nextRound('L1', [rounds(5, 6, 0, 'easy')], profile)).toMatchObject({ rung: { weight: 6 }, extra: 2 });
    expect(nextRound('L1', [rounds(5, 6, 3, 'right')], profile)).toMatchObject({ rung: { weight: 10 }, extra: 0 });
    expect(nextRound('L1', [rounds(5, 10, 3, 'easy')], profile)).toMatchObject({ rung: { weight: 10 }, extra: 3 });
  });
  it('stay or step back when it was too much, and in the light week', () => {
    expect(nextRound('L1', [rounds(5, 10, 1, 'hard')], profile)).toMatchObject({ rung: { weight: 10 }, extra: 1 });
    expect(nextRound('L1', [rounds(3, 10, 1, 'right')], profile)).toMatchObject({ rung: { weight: 10 }, extra: 1 });
    expect(nextRound('L1', [rounds(3, 10, 1, 'hard')], profile)).toMatchObject({ rung: { weight: 10 }, extra: 0 });
    expect(nextRound('L1', [rounds(3, 10, 0, 'hard')], profile)).toMatchObject({ rung: { weight: 6 }, extra: 0 });
    expect(nextRound('L1', [rounds(4, 10, 1, 'easy', 9)], profile)).toMatchObject({ rung: { weight: 10 }, extra: 1 });
  });
  it('do not touch the weights of the single exercises', () => {
    const states = { curl: startState(EXERCISES.curl, profile) };
    const active: ActiveSession = { unit: 'L1', week: 1, startedAt: monday.toISOString(), sets: rounds(5, 6, 0, 'hard').sets, warmup: 3, warmupUntil: null, restUntil: null, override: {}, ended: false };
    const result = finishSession(active, profile, states, 'hard', monday, 'x');
    expect(result.states).toEqual(states);
    expect(result.session.counted).toBe(true);
  });
});

describe('hip programmes', () => {
  it('start light and never go above 10 kg or to dumbbells', () => {
    expect(startState(EXERCISES.deadlift, hip).weight).toBe(4);
    expect(startState(EXERCISES.deadlift, { ...hip, level: 'experienced' }).weight).toBe(6);
    expect(startState(EXERCISES.stepup, hip).weight).toBeNull();
    expect(ladder(EXERCISES.deadlift, hip).map((r) => r.weight)).toEqual([4, 6, 10]);
    expect(bells({ ...hip, kettlebells: [12, 16] }).map((r) => r.weight)).toEqual([12]);
  });
  it('have hip work in every unit', () => {
    for (const id of ['standfest', 'rundum'] as const) for (const u of PROGRAMS[id].units)
      expect(unitExercises(u, hip).filter((e) => EXERCISES[e].warm.includes('hips')).length, u).toBeGreaterThanOrEqual(2);
  });
  it('count for the hips, which otherwise follow the legs', () => {
    const { done, planned } = weekSets({ profile: hip, sessions: [], moves: {}, trips: [] }, monday);
    expect(planned.hips).toBeGreaterThan(0);
    expect(weekHeat(done, planned).hips).toBe(0);
    expect(weekHeat({ ...done, legs: 3 }, { ...planned, hips: 0, legs: 6 }).hips).toBe(0.5);
  });
  it('stay hip programmes on holiday', () => {
    const trips = [{ from: '2026-03-02', to: '2026-03-08', mode: 'same' as const, days: [] }], ctx = { profile: hip, sessions: [], moves: {}, trips };
    expect(programOn(monday, ctx).id).toBe('hipSame');
    expect(upcoming(ctx, monday, 2).map((u) => u.unit)).toEqual(['HR', 'HR']);
    expect(programOn(monday, { ...ctx, profile }).id).toBe('same');
  });
});
