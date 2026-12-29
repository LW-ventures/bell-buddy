import { describe, expect, it } from 'vitest';
import { EXERCISES } from '../program/exercises';
import { addDays, dayKey, startOfWeek, weekKey, weekday } from './dates';
import { programWeek, setsPerExercise, steps, unitPairs } from './plan';
import { PROGRAMS, UNITS, type UnitId } from '../program/program';
import { allWarm } from './stats';
import { advance, ladder, missingWeight, snapState, startState } from './progression';
import { isTrainingDay, nextUnit, openUnits, upcoming, type Ctx } from './schedule';
import { freeDays, moveDay, undoMove } from './moves';
import { endTrip, restartHint, tripError } from './trips';
import { finishSession } from './session';
import { movedKg, newBests, trainingMinutes, weekHeat, weekSets, weekStreak } from './stats';
import type { ActiveSession, ExerciseState, Profile, Session, SetLog, Trip } from './types';

const profile: Profile = { name: '', figure: 'male', program: 'aufbau', level: 'new', pushups: 20, pullups: 6, hasBar: true, kettlebells: [4, 6, 10], dumbbells: [], trainingDays: [1, 3, 5], sportDays: [], restShort: 30, restLong: 45, sound: true };
const day = (s: string) => new Date(`${s}T18:00:00`);
const session = (unit: Session['unit'], date: string, extra: Partial<Session> = {}): Session =>
  ({ id: date + unit, unit, week: 1, startedAt: day(date).toISOString(), endedAt: day(date).toISOString(), sets: [], counted: true, ...extra });
const log = (exercise: SetLog['exercise'], reps: number, weight: number | null = 10): SetLog =>
  ({ exercise, reps, weight, tool: weight === null ? 'body' : 'kettlebell', variant: 0, at: '' });
const state = (extra: Partial<ExerciseState> = {}): ExerciseState => ({ weight: 6, tool: 'kettlebell', variant: 0, target: [8, 8, 8], misses: 0, ...extra });
const press = EXERCISES.press;
const ctx = (sessions: Session[] = [], p: Profile = profile, moves: Ctx['moves'] = {}): Ctx => ({ profile: p, sessions, moves, trips: [] });

describe('start values', () => {
  it('follows the level and the equipment', () => {
    expect(startState(press, profile).weight).toBe(6);
    expect(startState(press, { ...profile, level: 'experienced' }).weight).toBe(10);
    expect(startState(press, { ...profile, kettlebells: [4, 8] }).weight).toBe(4);
    expect(startState(press, { ...profile, kettlebells: [12] }).weight).toBe(12);
  });
  it('picks the variant from push-ups and pull-ups', () => {
    expect(startState(EXERCISES.pushup, profile).variant).toBe(1);
    expect(startState(EXERCISES.pushup, { ...profile, pushups: 8 }).variant).toBe(0);
    expect(startState(EXERCISES.pullup, { ...profile, pullups: 2 }).variant).toBe(0);
  });
  it('starts the split squat without weight for beginners', () => {
    expect(startState(EXERCISES.splitsquat, profile)).toMatchObject({ weight: null, tool: 'body' });
  });
});

describe('progression', () => {
  it('rule 1: all sets at the top gives the next weight and resets to the bottom', () => {
    const r = advance(state(), press, profile, [15, 15, 15], 3, 'right');
    expect(r.change).toBe('up');
    expect(r.state).toMatchObject({ weight: 10, target: [8, 8, 8] });
  });
  it('rule 1: not when it felt hard', () => {
    expect(advance(state(), press, profile, [15, 15, 15], 3, 'hard').change).toBe('same');
  });
  it('rule 2: easy and nearly at the top is enough', () => {
    expect(advance(state(), press, profile, [13, 14, 13], 3, 'easy').change).toBe('up');
    expect(advance(state(), press, profile, [12, 14, 14], 3, 'easy').change).toBe('same');
  });
  it('rule 3: without a heavier weight the variant gets harder, then stays', () => {
    const top = state({ weight: 10 });
    const r = advance(top, press, profile, [15, 15, 15], 3, 'right');
    expect(r.change).toBe('variant');
    expect(r.state).toMatchObject({ weight: 10, variant: 1 });
    expect(advance(r.state, press, profile, [15, 15, 15], 3, 'right').change).toBe('stuck');
  });
  it('rule 3: names the weight to get past once nothing harder is left', () => {
    const top = advance(state({ weight: 10, variant: 1 }), press, profile, [15, 15, 15], 3, 'right').state;
    expect(missingWeight(top, press, profile)).toBe(10);
    expect(missingWeight(state({ weight: 10, variant: 1 }), press, profile)).toBeNull();
    expect(missingWeight(top, press, { ...profile, kettlebells: [4, 6, 10, 12] })).toBeNull();
  });
  it('rule 4: two weak sessions in a row go one step back, one does not', () => {
    const first = advance(state(), press, profile, [8, 7, 6], 3, 'hard');
    expect(first).toMatchObject({ change: 'same', state: { weight: 6, misses: 1 } });
    const second = advance(first.state, press, profile, [8, 6, 6], 3, 'hard');
    expect(second).toMatchObject({ change: 'down', state: { weight: 4, misses: 0 } });
  });
  it('rule 4: a good session in between resets the count', () => {
    const weak = advance(state(), press, profile, [7, 7, 7], 3, 'hard').state;
    expect(advance(weak, press, profile, [9, 9, 9], 3, 'right').state.misses).toBe(0);
  });
  it('rule 5: suggests one more than last time, never above the range', () => {
    expect(advance(state(), press, profile, [11, 10, 15], 3, 'right').state.target).toEqual([12, 11, 15]);
  });
  it('does not step up on an unfinished exercise', () => {
    expect(advance(state(), press, profile, [15, 15], 3, 'right').change).toBe('same');
  });
  it('offers dumbbells only above the heaviest kettlebell and only where they fit', () => {
    const p = { ...profile, dumbbells: [8, 12.5] };
    expect(ladder(press, p).map((r) => r.weight)).toEqual([4, 6, 10, 12.5]);
    expect(ladder(EXERCISES.swing, p).map((r) => r.weight)).toEqual([4, 6, 10]);
    expect(advance(state({ weight: 10 }), press, p, [15, 15, 15], 3, 'right').state).toMatchObject({ weight: 12.5, tool: 'dumbbell' });
  });
  it('keeps progress but drops a weight that no longer exists', () => {
    expect(snapState(state({ weight: 10, variant: 1 }), press, { ...profile, kettlebells: [4, 8] })).toMatchObject({ weight: 8, variant: 1 });
  });
});

describe('programme and schedule', () => {
  it('lays a unit out in alternating pairs with no rest after the last set', () => {
    const s = steps('A', 1, profile);
    expect(s.slice(0, 4).map((x) => x.exercise)).toEqual(['pullup', 'pushup', 'pullup', 'pushup']);
    expect(s).toHaveLength(12);
    expect(s[0].rest).toBe(30);
    expect(s[1].rest).toBe(45);
    expect(s[11].rest).toBe(0);
  });
  it('replaces pull-ups by rowing without a bar', () => {
    expect(steps('A', 1, { ...profile, hasBar: false })[0].exercise).toBe('row');
  });
  it('has two sets in week 9 and starts over afterwards', () => {
    expect(setsPerExercise('B', 9)).toBe(2);
    expect(steps('B', 9, profile)).toHaveLength(8);
    const rounds = (n: number) => Array.from({ length: n * 3 }, (_, i) => session((['A', 'B', 'C'] as const)[i % 3], '2026-01-05'));
    expect(programWeek(rounds(8), PROGRAMS.aufbau)).toBe(9);
    expect(programWeek(rounds(9), PROGRAMS.aufbau)).toBe(1);
  });
  it('keeps the order and ignores uncounted and extra sessions', () => {
    expect(openUnits([session('A', '2026-03-03')], PROGRAMS.aufbau)).toEqual(['B', 'C']);
    expect(openUnits([session('A', '2026-03-03', { counted: false }), session('D', '2026-03-04')], PROGRAMS.aufbau)).toEqual(['A', 'B', 'C']);
  });
  it('swaps legs away from the day before other sport', () => {
    const p = { ...profile, sportDays: [4] as Profile['sportDays'] };
    const done = [session('A', '2026-03-03')];
    expect(nextUnit(ctx(done, p), day('2026-03-05'))).toBe('C');
    expect(upcoming(ctx(done, p), day('2026-03-05'), 2).map((u) => u.unit)).toEqual(['C', 'B']);
  });
  it('does not swap when legs are the only unit left', () => {
    const p = { ...profile, sportDays: [4] as Profile['sportDays'] };
    expect(nextUnit(ctx([session('A', '2026-03-03'), session('C', '2026-03-04')], p), day('2026-03-05'))).toBe('B');
  });
  it('plans from tomorrow once today is done', () => {
    const next = upcoming(ctx([session('A', '2026-03-03')]), day('2026-03-03'), 1)[0];
    expect(dayKey(next.date)).toBe('2026-03-05');
  });
});

describe('dates', () => {
  it('keeps one week across New Year', () => {
    expect(weekKey(day('2026-12-31'))).toBe('2026-12-28');
    expect(weekKey(day('2027-01-02'))).toBe('2026-12-28');
  });
  it('survives both daylight saving changes', () => {
    for (const d of ['2026-03-28', '2026-10-24']) {
      expect(weekday(addDays(day(d), 1))).toBe(6);
      expect(weekday(addDays(day(d), 2))).toBe(0);
    }
    expect(dayKey(startOfWeek(day('2026-03-29')))).toBe('2026-03-23');
    expect(dayKey(startOfWeek(day('2026-10-25')))).toBe('2026-10-19');
  });
});

describe('statistics', () => {
  it('counts sets per muscle against the plan of the week', () => {
    const sets = [log('press', 10, 6), log('lateral', 12, 4), log('row', 12)];
    const { done, planned } = weekSets(ctx([session('A', '2026-03-03', { sets })]), day('2026-03-05'));
    expect(planned).toEqual({ shoulders: 6, chest: 6, back: 6, arms: 6, core: 3, hips: 0, legs: 9 });
    expect(done).toMatchObject({ shoulders: 2, back: 1 });
    expect(weekHeat(done, planned).shoulders).toBeCloseTo(1 / 3);
  });
  it('counts weeks with two sessions and lets the running week stay open', () => {
    const past = ['2026-12-15', '2026-12-17', '2026-12-22', '2026-12-24'].map((d) => session('A', d));
    expect(weekStreak(past, day('2026-12-29'))).toBe(2);
    expect(weekStreak([...past, session('A', '2026-12-29'), session('B', '2026-12-31')], day('2027-01-01'))).toBe(3);
    expect(weekStreak(past, day('2027-01-06'))).toBe(0);
  });
  it('doubles one-sided work when adding up the weight', () => {
    expect(movedKg([log('press', 10, 6), log('swing', 20, 10), log('pushup', 15, null)])).toBe(120 + 200);
  });
  it('does not count a long break as training time', () => {
    const at = (time: string) => ({ ...log('press', 8), at: `2026-03-03T${time}:00` });
    expect(trainingMinutes('2026-03-03T18:00:00', [at('18:02'), at('18:04')])).toBe(4);
    expect(trainingMinutes('2026-03-03T18:00:00', [at('18:02'), at('21:30')])).toBe(7);
  });
  it('finds new bests but not on the first try', () => {
    const before = [session('A', '2026-03-03', { sets: [log('press', 10, 6)] })];
    expect(newBests([log('press', 11, 6), log('row', 12)], before)).toEqual(['press']);
    expect(newBests([log('press', 10, 6)], before)).toEqual([]);
  });
});

describe('finishing a session', () => {
  const active = (sets: SetLog[], week = 1): ActiveSession => ({ unit: 'A', week, startedAt: day('2026-03-03').toISOString(), sets, warmup: 3, warmupUntil: null, restUntil: null, override: {}, ended: false });
  it('counts only with at least half of the sets', () => {
    const run = (n: number) => finishSession(active(Array.from({ length: n }, () => log('press', 9, 6))), profile, { press: state() }, 'right', day('2026-03-03'), 'x').session.counted;
    expect(run(6)).toBe(true);
    expect(run(5)).toBe(false);
  });
  it('builds on the weight that was actually lifted', () => {
    const sets = [log('press', 15, 4), log('press', 15, 4), log('press', 15, 4)];
    expect(finishSession(active(sets), profile, { press: state() }, 'right', day('2026-03-03'), 'x').states.press?.weight).toBe(6);
  });
  it('does not raise weights in the light week', () => {
    const sets = [log('press', 15, 6), log('press', 15, 6)];
    expect(finishSession(active(sets, 9), profile, { press: state() }, 'right', day('2026-03-03'), 'x').changes.press).toBe('same');
  });
});

describe('short and often', () => {
  const short: Profile = { ...profile, program: 'kurz', trainingDays: [0, 1, 2, 3, 4] };
  const k = PROGRAMS.kurz;
  it('is a round of five units with eight sets each', () => {
    expect(k.units).toHaveLength(5);
    for (const u of k.units) expect(steps(u, 1, short)).toHaveLength(8);
    expect(steps('K1', 9, short)).toHaveLength(4);
    const done = k.units.map((u) => session(u, '2026-03-02'));
    expect(openUnits(done.slice(0, 4), k)).toEqual(['K5']);
    expect(openUnits(done, k)).toEqual(k.units);
    expect(programWeek(done, k)).toBe(2);
  });
  it('raises the weight after two sets, but not in the light week', () => {
    const sets = [log('press', 15, 6), log('press', 15, 6)];
    const active = (week: number): ActiveSession => ({ unit: 'K1', week, startedAt: day('2026-03-03').toISOString(), sets, warmup: 3, warmupUntil: null, restUntil: null, override: {}, ended: false });
    expect(finishSession(active(1), short, { press: state() }, 'right', day('2026-03-03'), 'x').changes.press).toBe('up');
    expect(finishSession({ ...active(9), sets: sets.slice(0, 1) }, short, { press: state() }, 'right', day('2026-03-03'), 'x').changes.press).toBe('same');
  });
  it('keeps the place of both programmes when switching back and forth', () => {
    const done = [session('A', '2026-03-02'), session('K1', '2026-03-03'), session('K2', '2026-03-04')];
    expect(openUnits(done, PROGRAMS.aufbau)).toEqual(['B', 'C']);
    expect(openUnits(done, k)).toEqual(['K3', 'K4', 'K5']);
    expect(nextUnit(ctx(done, short), day('2026-03-05'))).toBe('K3');
    expect(nextUnit(ctx(done), day('2026-03-05'))).toBe('B');
  });
  it('plans one unit per training day of the week, at most one round', () => {
    const total = (days: Profile['trainingDays']) => Object.values(weekSets(ctx([], { ...short, trainingDays: days }), day('2026-03-05')).planned).reduce((a, b) => a + b, 0);
    expect([total([0, 2]), total([0, 2, 4]), total([0, 1, 3, 4]), total([0, 1, 2, 3, 4]), total([0, 1, 2, 3, 4, 5])]).toEqual([16, 24, 32, 40, 40]);
  });
  it('leaves a group without plan out of "all warm"', () => {
    const zero = { shoulders: 0, chest: 0, back: 0, arms: 0, core: 0, hips: 0, legs: 0 };
    expect(allWarm(zero, zero)).toBe(false);
    expect(allWarm({ ...zero, legs: 4 }, { ...zero, legs: 4 })).toBe(true);
  });
  it('never has an exercise twice without a bar', () => {
    for (const id of Object.keys(UNITS) as UnitId[]) {
      const list = unitPairs(id, { ...short, hasBar: false }).flat();
      expect(new Set(list).size, id).toBe(list.length);
    }
  });
});

describe('moving a training day', () => {
  // Training on Tuesday, Thursday and Saturday; 3 March 2026 is a Tuesday
  const today = day('2026-03-02');
  const days = (moves: Ctx['moves'], from = today, n = 3, p = profile) => upcoming(ctx([], p, moves), from, n).map((u) => dayKey(u.date));
  const move = (moves: Ctx['moves'], from: string, to: string | null) => moveDay(moves, from, to, today);
  it('pulls a day forward or pushes it back, the order of the units stays', () => {
    expect(days(move({}, '2026-03-05', '2026-03-04'))).toEqual(['2026-03-03', '2026-03-04', '2026-03-07']);
    const later = move({}, '2026-03-05', '2026-03-06');
    expect(days(later)).toEqual(['2026-03-03', '2026-03-06', '2026-03-07']);
    expect(upcoming(ctx([], profile, later), today, 3).map((u) => u.unit)).toEqual(['A', 'B', 'C']);
  });
  it('can move past Sunday and counts the set for the new week', () => {
    const moves = move({}, '2026-03-07', '2026-03-09');
    expect(days(moves, today, 4)).toEqual(['2026-03-03', '2026-03-05', '2026-03-09', '2026-03-10']);
    const sum = (m: Ctx['moves']) => Object.values(weekSets(ctx([], profile, m), today).planned).reduce((a, b) => a + b, 0);
    expect(sum(moves)).toBe(sum({}) - 12);
  });
  it('drops a day and brings it back', () => {
    const moves = move({}, '2026-03-05', null);
    expect(days(moves)).toEqual(['2026-03-03', '2026-03-07', '2026-03-10']);
    expect(isTrainingDay(day('2026-03-05'), ctx([], profile, moves))).toBe(false);
    expect(undoMove(moves, '2026-03-05')).toEqual({});
  });
  it('keeps the first day when moved twice, and moving home undoes it', () => {
    const once = move({}, '2026-03-05', '2026-03-06');
    expect(move(once, '2026-03-06', '2026-03-08')).toEqual({ '2026-03-05': '2026-03-08' });
    expect(move(once, '2026-03-06', '2026-03-05')).toEqual({});
    expect(undoMove(once, '2026-03-06')).toEqual({});
  });
  it('offers only free days from today until a week later', () => {
    const free = freeDays(day('2026-03-05'), ctx(), today).map(dayKey);
    expect(free).toEqual(['2026-03-02', '2026-03-04', '2026-03-06', '2026-03-08', '2026-03-09', '2026-03-11']);
  });
  it('forgets moves of past weeks', () => {
    const old = { '2026-02-24': '2026-02-25', '2026-02-26': null };
    expect(moveDay(old, '2026-03-05', null, today)).toEqual({ '2026-03-05': null });
  });
  it('swaps legs for other sport on the new day too', () => {
    const p = { ...profile, sportDays: [5] as Profile['sportDays'] };
    const moves = move({}, '2026-03-05', '2026-03-06');
    expect(upcoming(ctx([session('A', '2026-03-02')], p, moves), day('2026-03-06'), 1)[0].unit).toBe('C');
  });
  it('works across the change to summer time', () => {
    const t = day('2026-03-27'), moves = moveDay({}, '2026-03-28', '2026-03-29', t);
    expect(days(moves, t, 2)).toEqual(['2026-03-29', '2026-03-31']);
  });
});

describe('holidays', () => {
  // Training on Tuesday, Thursday and Saturday; 9 to 15 March 2026 is a full week
  const trip = (from: string, to: string, mode: Trip['mode'] = 'same', days: Trip['days'] = []): Trip => ({ from, to, mode, days });
  const away = (trips: Trip[], sessions: Session[] = []): Ctx => ({ ...ctx(sessions), trips });
  it('trains without equipment on the usual days and returns to the same place', () => {
    const trips = [trip('2026-03-09', '2026-03-15')];
    const done = [session('A', '2026-03-03'), session('R1', '2026-03-10')];
    expect(upcoming(away(trips, done), day('2026-03-11'), 4).map((u) => u.unit)).toEqual(['R2', 'R1', 'B', 'C']);
    expect(nextUnit(away(trips, done), day('2026-03-17'))).toBe('B');
    expect(programWeek(done, PROGRAMS.aufbau)).toBe(1);
  });
  it('uses the chosen days when short, and none when off', () => {
    const short = [trip('2026-03-09', '2026-03-15', 'short', [0, 2])];
    expect(upcoming(away(short), day('2026-03-09'), 3).map((u) => [dayKey(u.date), u.unit])).toEqual([['2026-03-09', 'S1'], ['2026-03-11', 'S2'], ['2026-03-17', 'A']]);
    const off = away([trip('2026-03-09', '2026-03-15', 'off')]);
    expect(dayKey(upcoming(off, day('2026-03-09'), 1)[0].date)).toBe('2026-03-17');
    expect(nextUnit(off, day('2026-03-10'))).toBe('S1');
  });
  it('lets an explicit move win and ends the search during a long pause', () => {
    const off = { ...away([trip('2026-03-09', '2026-04-30', 'off')]), moves: { '2026-03-07': '2026-03-10' } };
    expect(isTrainingDay(day('2026-03-10'), off)).toBe(true);
    expect(upcoming({ ...off, profile: { ...profile, trainingDays: [] } }, day('2026-03-01'), 5)).toHaveLength(1);
  });
  it('keeps full sets in the light week', () => {
    expect(steps('R1', 9, profile)).toHaveLength(12);
    expect(steps('S2', 9, profile)).toHaveLength(8);
  });
  it('steps over weeks of pause in the streak, but not over half ones', () => {
    const weeks = ['2026-03-03', '2026-03-05', '2026-03-31', '2026-04-02'].map((d) => session('A', d));
    const at = day('2026-04-03');
    expect(weekStreak(weeks, at)).toBe(1);
    expect(weekStreak(weeks, at, [trip('2026-03-09', '2026-03-29', 'off')])).toBe(2);
    expect(weekStreak(weeks, at, [trip('2026-03-09', '2026-03-24', 'off')])).toBe(1);
    // A running pause week does not break anything either
    expect(weekStreak(weeks, day('2026-04-09'), [trip('2026-03-09', '2026-03-29', 'off'), trip('2026-04-06', '2026-04-12', 'off')])).toBe(2);
  });
  it('asks for fewer sessions when the short plan has one day', () => {
    const done = [session('A', '2026-03-03'), session('B', '2026-03-05'), session('S1', '2026-03-09')];
    expect(weekStreak(done, day('2026-03-13'), [trip('2026-03-09', '2026-03-15', 'short', [0])])).toBe(2);
  });
  it('refuses overlaps, long and past trips', () => {
    const trips = [trip('2026-03-09', '2026-03-15')];
    const t = day('2026-03-01');
    expect(tripError(trips, trip('2026-03-15', '2026-03-20'), t)).not.toBeNull();
    expect(tripError(trips, trip('2026-03-10', '2026-03-20'), t, '2026-03-09')).toBeNull();
    expect(tripError([], trip('2026-03-01', '2026-04-30'), t)).toBe('Höchstens 60 Tage.');
    expect(tripError([], trip('2026-02-01', '2026-02-10'), t)).not.toBeNull();
    expect(tripError([], trip('2026-03-02', '2026-03-03', 'short'), t)).not.toBeNull();
  });
  it('ends early or deletes a trip that has not begun', () => {
    const trips = [trip('2026-03-09', '2026-03-20'), trip('2026-05-01', '2026-05-07')];
    expect(endTrip(trips, '2026-03-09', day('2026-03-12'))[0].to).toBe('2026-03-11');
    expect(endTrip(trips, '2026-03-09', day('2026-03-09'))).toHaveLength(1);
    expect(endTrip(trips, '2026-05-01', day('2026-03-12'))).toHaveLength(1);
  });
  it('works over New Year', () => {
    const c = away([trip('2026-12-28', '2027-01-03', 'off')]);
    expect(dayKey(upcoming(c, day('2026-12-28'), 1)[0].date)).toBe('2027-01-05');
  });
  it('suggests a gentle restart once after two weeks off', () => {
    const trips = [trip('2026-03-01', '2026-03-14', 'off')];
    expect(restartHint(trips, [], day('2026-03-16'))).toBe(true);
    expect(restartHint(trips, [session('A', '2026-03-16')], day('2026-03-17'))).toBe(false);
    expect(restartHint([trip('2026-03-09', '2026-03-14', 'off')], [], day('2026-03-16'))).toBe(false);
  });
});
