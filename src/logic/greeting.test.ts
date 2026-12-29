import { describe, expect, it } from 'vitest';
import { greeting } from './greeting';

const at = (day: number, hour: number) => new Date(2026, 2, day, hour);

describe('greeting', () => {
  it('follows the time of day and takes the name along', () => {
    expect(['Guten Morgen, Kim.', 'Moin, Kim.', 'Morgen, Kim.']).toContain(greeting('training', 'Kim', at(3, 8)).hello);
    expect(['Guten Abend.', 'N’Abend.', 'Hey.']).toContain(greeting('rest', '', at(3, 21)).hello);
    expect(greeting('rest', 'Kim', at(3, 2)).hello).toMatch(/Kim\?$|Nachteule, Kim\.$/);
  });
  it('stays the same all day and changes from day to day', () => {
    expect(greeting('rest', 'Kim', at(3, 12))).toEqual(greeting('rest', 'Kim', at(3, 17)));
    expect(new Set([3, 4, 5].map((d) => greeting('rest', '', at(d, 12)).line)).size).toBe(3);
  });
  it('can use a line about the coldest muscle', () => {
    const lines = [3, 4, 5, 6].map((d) => greeting('training', '', at(d, 12), 'Deine Arme sind noch kalt.').line);
    expect(lines).toContain('Deine Arme sind noch kalt.');
  });
});
