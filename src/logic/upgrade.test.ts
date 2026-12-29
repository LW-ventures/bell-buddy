import { describe, expect, it } from 'vitest';
import { readBackup } from './backup';
import { fillStates, upgrade } from './upgrade';
import { EXERCISES } from '../program/exercises';
import type { Profile } from './types';

// What version 1 of the app wrote, with invented values
const oldProfile = { level: 'new', pushups: 12, pullups: 1, hasBar: true, kettlebells: [6, 10], dumbbells: [], trainingDays: [0, 2], sportDays: [], restShort: 30, restLong: 45, sound: true };
const oldBackup = JSON.stringify({
  app: 'kettlebell-trainer', version: 1, exportedAt: '2026-03-04T17:00:00.000Z', profile: oldProfile,
  exercises: { press: { weight: 6, tool: 'kettlebell', variant: 0, target: [9, 8, 8], misses: 0 } },
  sessions: [{ id: 'a', unit: 'A', week: 1, startedAt: '2026-03-03T17:00:00.000Z', endedAt: '2026-03-03T17:20:00.000Z', sets: [], counted: true }],
  bodyweight: [{ date: '2026-03-03', kg: 70 }],
});

describe('version 1 data', () => {
  it('loads a backup and gets the new fields', () => {
    const result = readBackup(oldBackup);
    expect('backup' in result && result.backup.profile).toMatchObject({ name: '', figure: 'male', program: 'aufbau' });
    expect('backup' in result && result.backup).toMatchObject({ moves: {}, trips: [], bodyweight: [{ kg: 70 }] });
  });
  it('upgrades a stored state and leaves a current one alone', () => {
    const next = upgrade({ profile: oldProfile as unknown, sessions: [] }, 1);
    expect(next).toMatchObject({ profile: { name: '', figure: 'male' }, moves: {}, trips: [] });
    const current = { profile: { name: 'Alex' } };
    expect(upgrade(current, 2)).toBe(current);
    expect(upgrade({ profile: null }, 1).profile).toBeNull();
  });
  it('gives every exercise without a state its starting one and keeps the others', () => {
    const profile = { ...oldProfile, name: '', figure: 'male', program: 'aufbau' } as Profile;
    const press = { weight: 10, tool: 'kettlebell' as const, variant: 1, target: [12, 12, 12], misses: 0 };
    const states = fillStates({ press }, profile);
    expect(Object.keys(states).sort()).toEqual(Object.keys(EXERCISES).sort());
    expect(states.press).toBe(press);
    expect(fillStates(states, profile)).toBe(states);
  });
});
