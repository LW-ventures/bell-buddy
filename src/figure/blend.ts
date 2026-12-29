// Mixing two poses for the change from one movement to the next.
const ANGLES = new Set(['pitch', 'yaw', 'roll', 'up', 'forward']);
/** Equipment and grips do not mix, they change in the middle. */
const SWITCH = new Set(['bell', 'props', 'palm', 'along']);

const onlyAngles = (v: unknown): boolean => typeof v === 'object' && v !== null && Object.entries(v).every(([k, x]) => ANGLES.has(k) || onlyAngles(x));

export function blend(a: unknown, b: unknown, t: number, key = ''): unknown {
  if (t >= 1) return b;
  if (SWITCH.has(key)) return t < 0.5 ? a : b;
  if (ANGLES.has(key)) {
    const x = typeof a === 'number' ? a : 0, y = typeof b === 'number' ? b : 0;
    return x + (y - x) * t;
  }
  // A joint that is not mentioned is at rest
  if (a === undefined && onlyAngles(b)) a = {};
  if (b === undefined && onlyAngles(a)) b = {};
  if (a === undefined || b === undefined) return t < 0.5 ? a : b;
  if (typeof a === 'number' && typeof b === 'number') return a + (b - a) * t;
  if (Array.isArray(a) && Array.isArray(b)) return a.map((v, i) => blend(v, b[i], t));
  if (typeof a === 'object' && typeof b === 'object' && a && b) {
    const x = a as Record<string, unknown>, y = b as Record<string, unknown>;
    return Object.fromEntries([...new Set([...Object.keys(x), ...Object.keys(y)])].map((k) => [k, blend(x[k], y[k], t, k)]));
  }
  return t < 0.5 ? a : b;
}

/** Standing and lying twist when mixed, those changes happen at once while the camera glides. */
export const canBlend = (a: Record<string, unknown>, b: Record<string, unknown>) => {
  const pitch = (p: Record<string, unknown>) => (p.hips as { pitch?: number } | undefined)?.pitch ?? 0;
  return Math.abs(pitch(a) - pitch(b)) <= 40;
};
