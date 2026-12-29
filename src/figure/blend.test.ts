import { describe, expect, it } from 'vitest';
import { blend, canBlend } from './blend';

describe('pose blend', () => {
  const a = { hips: { p: [0, 1, 0], pitch: 10 }, spine: undefined, bell: { p: [0, 0, 0] } };
  const b = { hips: { p: [0, 0.5, 1] }, spine: { pitch: 20 }, bell: { p: [1, 1, 1] } };
  it('mixes positions and angles, a missing angle counts as zero', () => {
    expect(blend(a, b, 0.5)).toMatchObject({ hips: { p: [0, 0.75, 0.5], pitch: 5 }, spine: { pitch: 10 } });
  });
  it('changes equipment in the middle and ends on the target', () => {
    expect(blend(a, b, 0.4)).toMatchObject({ bell: { p: [0, 0, 0] } });
    expect(blend(a, b, 0.6)).toMatchObject({ bell: { p: [1, 1, 1] } });
    expect(blend(a, b, 1)).toBe(b);
  });
  it('does not mix standing and lying', () => {
    expect(canBlend({ hips: { pitch: 0 } }, { hips: { pitch: -90 } })).toBe(false);
    expect(canBlend({ hips: { pitch: 26 } }, {})).toBe(true);
  });
});
