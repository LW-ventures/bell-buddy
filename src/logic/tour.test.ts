import { describe, expect, it } from 'vitest';
import { ALL_TIPS, counter, following, stepOf, STEPS, TIPS, tipFor, tourText, type Situation, type TourId, type TourStep } from './tour';

const tabs: Record<string, string> = { 'tab-plan': '/plan', 'tab-progress': '/progress', 'tab-home': '/' };

describe('tour', () => {
  it('keeps the order and ends on the screen it says', () => {
    expect(STEPS.map((s) => s.id)).toEqual(['intro', 'turn', 'sets', 'toPlan', 'next', 'unit', 'move', 'toProgress', 'progress', 'toHome', 'settings', 'finale']);
    for (const [i, step] of STEPS.entries()) {
      const after = STEPS[i + 1];
      if (after) expect(after.route, step.id).toBe(tabs[step.target ?? ''] ?? step.route);
    }
    expect(counter('turn')).toBe('1 von 10');
    expect(counter('settings')).toBe('10 von 10');
    expect(following('finale')).toBeNull();
  });
  it('cannot go round in circles when targets are missing', () => {
    for (const step of STEPS) {
      const seen = new Set<string>();
      let at: TourStep | null = step;
      while (at) {
        expect(seen.has(at.id), step.id).toBe(false);
        seen.add(at.id);
        const id: TourId | null = at.missing ?? following(at.id);
        // A sheet step falls back to the row that opens it, which itself moves on
        if (id === 'next' && seen.has('unit')) break;
        at = id ? stepOf(id) : null;
      }
    }
  });
  it('speaks briefly, without shouting or dashes', () => {
    const variants = STEPS.flatMap((s) => [true, false].flatMap((a) => [true, false].map((b) => tourText(s, { hasSessions: a, round: b }))));
    for (const text of [...variants, ...Object.values(TIPS).map((t) => t.text)]) {
      expect(text.length, text).toBeLessThanOrEqual(150);
      expect(text).not.toMatch(/[!–—]/);
    }
  });
});

describe('tips', () => {
  const base: Situation = { warmup: null, resting: false, sets: 0, round: false, choices: true };
  it('walks through a training with sets', () => {
    expect(tipFor({ ...base, warmup: 0 }, ALL_TIPS)).toBe('warmup');
    expect(tipFor({ ...base, warmup: 1 }, ALL_TIPS)).toBeNull();
    expect(tipFor(base, ALL_TIPS)).toBe('info');
    expect(tipFor(base, ALL_TIPS.filter((t) => t !== 'info'))).toBe('reps');
    expect(tipFor({ ...base, resting: true, sets: 1 }, ALL_TIPS)).toBe('rest');
    expect(tipFor({ ...base, sets: 1 }, ALL_TIPS)).toBe('weight');
    // the next set with a choice, when the second one had none
    expect(tipFor({ ...base, sets: 2 }, ALL_TIPS)).toBe('weight');
    expect(tipFor({ ...base, sets: 2 }, ['warmup'])).toBeNull();
  });
  it('shows the list for a round instead of dial and weight', () => {
    const round = { ...base, round: true };
    expect(tipFor(round, ['reps', 'round'])).toBe('round');
    expect(tipFor({ ...round, sets: 1 }, ALL_TIPS)).toBeNull();
  });
  it('leaves the weight alone when there is only one, and does not catch up', () => {
    expect(tipFor({ ...base, sets: 1, choices: false }, ALL_TIPS)).toBeNull();
    // warm-up skipped: its moment is gone
    expect(tipFor(base, ['warmup'])).toBeNull();
    expect(tipFor(base, [])).toBeNull();
  });
});
