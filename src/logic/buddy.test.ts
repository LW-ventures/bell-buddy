import { describe, expect, it } from 'vitest';
import { PROGRAMS, UNITS } from '../program/program';
import { buddyOn, doneLine, pauseLine } from './buddy';
import { steps } from './plan';
import type { Profile, SetLog } from './types';

const profile: Profile = { name: '', figure: 'male', program: 'aufbau', level: 'new', pushups: 20, pullups: 6, hasBar: true, kettlebells: [4, 6, 10], dumbbells: [], trainingDays: [1, 3], sportDays: [], restShort: 30, restLong: 45, sound: true };
const startedAt = '2026-03-02T18:00:00';
const after = (planned: ReturnType<typeof steps>, n: number) => ({ startedAt, sets: planned.slice(0, n).map(({ exercise }) => ({ exercise }) as SetLog) });

describe('Bell Buddy', () => {
  it('speaks once or twice per training, only in pauses', () => {
    for (const p of Object.values(PROGRAMS)) for (const unit of p.units) {
      const planned = steps(unit, 1, profile);
      const spoken = planned.map((_, i) => i + 1).filter((n) => pauseLine(planned, after(planned, n)));
      expect(spoken.length, unit).toBeGreaterThan(0);
      expect(spoken.length, unit).toBeLessThanOrEqual(2);
      for (const n of spoken) { expect(planned[n - 1].rest, unit).toBeGreaterThan(0); expect(n, unit).toBeGreaterThanOrEqual(planned.length / 2); }
    }
    expect(UNITS.L1.round).toBeDefined();
  });
  it('says nothing before the first set and after the last', () => {
    const planned = steps('A', 1, profile);
    expect(pauseLine(planned, after(planned, 0))).toBeNull();
    expect(pauseLine(planned, after(planned, planned.length))).toBeNull();
  });
  it('still finds the last pause when an exercise is left out', () => {
    const planned = steps('A', 1, profile), skipped = [planned[0].exercise], rest = planned.filter((s) => s.exercise !== skipped[0]);
    const spoken = rest.map((_, i) => i + 1).filter((n) => pauseLine(planned, { ...after(rest, n), skipped }));
    expect(spoken.length).toBeGreaterThan(0);
  });
  it('praises a best only after a full training', () => {
    const base = { startedAt, sets: 12, planned: 12, bests: 0, full: false };
    expect(doneLine({ ...base, sets: 5, bests: 2 })).toContain('Jeder Satz');
    expect(doneLine({ ...base, bests: 1 })).not.toBe(doneLine(base));
    expect(doneLine({ ...base, full: true })).toContain('Woche');
  });
  it('is on until he is switched off', () => {
    expect(buddyOn(profile)).toBe(true);
    expect(buddyOn({ buddy: false })).toBe(false);
  });
});
