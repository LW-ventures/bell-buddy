import { describe, expect, it } from 'vitest';
import { readBackup, writeBackup, type Data } from './backup';
import { dayKey } from './dates';
import { buildIcs } from './ics';
import { steps } from './plan';
import { remaining } from './session';
import { calendar, series, weeklyVolume } from './stats';
import type { Profile, Session, SetLog } from './types';

const profile: Profile = { name: '', figure: 'male', program: 'aufbau', level: 'new', pushups: 20, pullups: 6, hasBar: true, kettlebells: [6, 10], dumbbells: [], trainingDays: [1, 3], sportDays: [], restShort: 30, restLong: 45, sound: true };
const day = (s: string) => new Date(`${s}T18:00:00`);
const log = (exercise: SetLog['exercise'], reps: number, weight: number | null = 6): SetLog => ({ exercise, reps, weight, tool: 'kettlebell', variant: 0, at: '2026-03-03T18:00:00' });
const session = (date: string, sets: SetLog[]): Session => ({ id: date, unit: 'A', week: 1, startedAt: day(date).toISOString(), endedAt: day(date).toISOString(), sets, counted: true });

describe('remaining steps', () => {
  const planned = steps('A', 1, profile);
  it('continues where the sets end', () => {
    expect(remaining(planned, [log('pullup', 3), log('pushup', 10), log('pullup', 3)])[0]).toMatchObject({ exercise: 'pushup', set: 2 });
  });
  it('leaves out skipped exercises and keeps the rest', () => {
    const left = remaining(planned, [log('pullup', 3)], ['pushup']);
    expect(left.map((s) => s.exercise)).toEqual(['pullup', 'pullup', 'press', 'lateral', 'press', 'lateral', 'press', 'lateral']);
  });
  it('is empty when everything is done or skipped', () => {
    expect(remaining(planned, [], ['pullup', 'pushup', 'press', 'lateral'])).toEqual([]);
  });
});

describe('views on the history', () => {
  const history = [session('2026-03-03', [log('press', 9), log('press', 11)]), session('2026-03-17', [log('press', 12, 10)])];
  it('fills a calendar of whole weeks ending with this one', () => {
    const days = calendar(history, profile, day('2026-03-18'), 4);
    expect(days).toHaveLength(28);
    expect(dayKey(days[0].date)).toBe('2026-02-23');
    expect(days.filter((d) => d.sets > 0).map((d) => [dayKey(d.date), d.sets])).toEqual([['2026-03-03', 2], ['2026-03-17', 1]]);
    expect(days[27].future).toBe(true);
  });
  it('takes the best set per session', () => {
    expect(series(history, 'press').map((p) => [p.reps, p.weight])).toEqual([[11, 6], [12, 10]]);
    expect(series(history, 'swing')).toEqual([]);
  });
  it('adds up weight per week and keeps empty weeks in between', () => {
    expect(weeklyVolume(history, day('2026-03-18')).map((w) => w.kg)).toEqual([240, 0, 240]);
    expect(weeklyVolume([], day('2026-03-18'))).toEqual([]);
  });
});

describe('calendar file', () => {
  it('has one weekly appointment per training day, starting on the next such day', () => {
    const ics = buildIcs([1, 3], '18:30', day('2026-03-04'), 'Training');
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(2);
    expect(ics).toContain('DTSTART:20260310T183000');
    expect(ics).toContain('DTSTART:20260305T183000');
    expect(ics).toContain('RRULE:FREQ=WEEKLY;BYDAY=TU');
    expect(ics.split('\r\n').length).toBeGreaterThan(10);
  });
});

describe('backup', () => {
  const data: Data = { profile, exercises: { press: { weight: 6, tool: 'kettlebell', variant: 0, target: [8, 8, 8], misses: 0 } }, sessions: [session('2026-03-03', [log('press', 9)])], bodyweight: [{ date: '2026-03-03', kg: 72.5 }], moves: { '2026-03-05': null }, trips: [{ from: '2026-04-01', to: '2026-04-07', mode: 'off', days: [] }] };
  const text = writeBackup(data, day('2026-03-04'));
  it('comes back unchanged', () => {
    const result = readBackup(text);
    expect('backup' in result && result.backup).toMatchObject(data);
  });
  it('rejects foreign, newer and damaged files', () => {
    for (const bad of ['', 'no json', '{}', '[1]', text.replace('"version": 2', '"version": 3'), text.replace('"press"', '"hack"'), text.replace('"reps": 9', '"reps": "9"'), text.replace('"variant": 0', '"variant": 99')]) {
      expect(readBackup(bad)).toHaveProperty('error');
    }
  });
});
