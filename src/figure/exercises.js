// Movements as functions of a phase 0..1 (one repetition). Coordinates in metres, angles in degrees.
const mix = (a, b, t) => a + (b - a) * t;
const deg = Math.PI / 180;
/** Smooth 0 -> 1 -> 0 over one repetition; up and down can take different shares, hold keeps the top. */
export function rep(t, up = 0.42, hold = 0.08) {
  const e = (x) => x * x * (3 - 2 * x);
  if (t < up) return e(t / up);
  if (t < up + hold) return 1;
  return 1 - e((t - up - hold) / (1 - up - hold));
}

export const stand = (t = 0) => {
  const b = Math.sin(t * Math.PI * 2);
  return {
    chest: { pitch: -1.2 * b }, head: { pitch: 1.2 * b },
    feet: { L: { p: [0.16, 0.085, 0.01], yaw: 14, knee: [0.25, 0, 1] }, R: { p: [-0.16, 0.085, -0.02], yaw: 14, knee: [0.25 * -1, 0, 1] } },
    hands: { L: { p: [0.345, 0.865 + 0.003 * b, 0.05], elbow: [0.55, 0, -1] }, R: { p: [-0.33, 0.845 + 0.003 * b, 0.045], elbow: [-0.5, 0, -1], palm: [0, 0, 1], along: [0, -1, 0] } },
    bell: { p: [-0.33, 0.845 + 0.003 * b, 0.045], dir: [0, -1, 0], axis: [0, 0, 1] },
  };
};

/** Two-handed swing: hinge at the hips, arms stay long, bell floats to chest height. */
export const swing = (t) => {
  const u = rep(t, 0.4, 0.05), hinge = 1 - u;
  const pitch = 58 * hinge - 3 * u, a = mix(-28, 88, Math.pow(u, 1.15)) * deg;
  const hips = [0, mix(0.955, 0.86, hinge), mix(0.02, -0.2, hinge)];
  // Shoulder centre after the hinge, the hands travel on an arc around it
  const th = pitch * deg, reach = 0.5, sh = [0, hips[1] + Math.cos(th) * reach, hips[2] + Math.sin(th) * reach];
  const L = mix(0.6, 0.585, u), dir = [0, -Math.cos(a), Math.sin(a)];
  const grip = [0, sh[1] + dir[1] * L, sh[2] + dir[2] * L];
  return {
    hips: { p: hips, pitch }, chest: { pitch: 2 }, neck: { pitch: -18 * hinge }, head: { pitch: -16 * hinge },
    clav: { L: { forward: 14 }, R: { forward: 14 } },
    feet: { L: { p: [0.23, 0.085, 0], yaw: 16, knee: [0.32, 0, 1] }, R: { p: [-0.23, 0.085, 0], yaw: 16, knee: [-0.32, 0, 1] } },
    hands: { L: { p: [0.042, grip[1], grip[2]], elbow: [1, -0.4, 0], palm: [-1, 0, 0], along: dir }, R: { p: [-0.042, grip[1], grip[2]], elbow: [-1, -0.4, 0], palm: [1, 0, 0], along: dir } },
    bell: { p: grip, dir, axis: [1, 0, 0] },
  };
};

/** One-arm press: from the rack beside the shoulder straight up, the free arm hangs. */
export const press = (t) => {
  const u = rep(t, 0.42, 0.1), y = mix(1.4, 2.13, u);
  const p = [mix(-0.235, -0.215, u), y, mix(0.12, -0.005, u)];
  return {
    chest: { roll: 2 * u }, clav: { R: { up: 20 * u }, L: {} },
    feet: { L: { p: [0.15, 0.085, 0], yaw: 12, knee: [0.2, 0, 1] }, R: { p: [-0.15, 0.085, 0], yaw: 12, knee: [-0.2, 0, 1] } },
    hands: { L: { p: [0.36, 0.875, 0.04], elbow: [0.6, 0, -1] }, R: { p, elbow: [mix(-0.35, -0.6, u), mix(-1, -0.2, u), mix(0.25, 0.8, u)], palm: [mix(-0.7, -1, u), 0, mix(0.7, 0.2, u)], along: [0, 1, 0] } },
    bell: { p, dir: [mix(-0.55, -0.15, u), -0.62, mix(-0.35, -0.8, u)], axis: [mix(-0.7, -1, u), 0, mix(0.7, 0.2, u)] },
  };
};

/** Push-up with raised feet. The body is one straight line from ankle to shoulder. t = 0 is the top. */
export const pushup = (t, box = 0.34) => {
  const u = rep(t, 0.45, 0.04), ankle = [box + 0.15, -1.36];
  const sy = mix(0.665, 0.27, u), phi = Math.asin((sy - ankle[0]) / 1.375);
  const hip = [0, ankle[0] + Math.sin(phi) * 0.875, ankle[1] + Math.cos(phi) * 0.875];
  const pitch = 90 - phi / deg;
  const foot = (m) => ({ p: [0.085 * m, ankle[0], ankle[1]], pitch: 76, yaw: 0, knee: [0.05 * m, -1, 0] });
  const hand = (m) => ({ p: [0.3 * m, 0.065, 0.015], elbow: [0.75 * m, 0.2, -0.75], palm: [0.35 * m, 0, 1], along: [0, -1, 0] });
  return {
    hips: { p: hip, pitch }, neck: { pitch: -10 }, head: { pitch: -8 }, clav: { L: { forward: 12 * (1 - u) }, R: { forward: 12 * (1 - u) } },
    feet: { L: foot(1), R: foot(-1) }, hands: { L: hand(1), R: hand(-1) },
    props: box ? [{ type: 'box', p: [0, box / 2, -1.38], size: [0.52, box, 0.4] }] : [],
  };
};

/** Pull-up from a long hang until the chin clears the bar. */
export const pullup = (t) => {
  const u = rep(t, 0.42, 0.08), bar = 2.28, sy = mix(1.62, 2.105, u), z = mix(0, -0.13, u);
  const foot = (m) => ({ p: [0.075 * m, sy - 1.34, z - 0.2 - 0.06 * u], pitch: 42, yaw: 4, knee: [0.1 * m, 0, 1] });
  const hand = (m) => ({ p: [0.31 * m, bar, 0], elbow: [0.8 * m, -0.6, mix(0.5, -0.15, u)], palm: [m, 0, 0], along: [0, 1, 0] });
  return {
    hips: { p: [0, sy - 0.5, z - 0.02], pitch: mix(2, -10, u) }, chest: { pitch: -4 * u }, neck: { pitch: 4 }, head: { pitch: -6 * u },
    clav: { L: { up: mix(26, 6, u) }, R: { up: mix(26, 6, u) } }, feet: { L: foot(1), R: foot(-1) }, hands: { L: hand(1), R: hand(-1) },
    props: [{ type: 'bar', p: [0, bar, 0], size: [1.2, 0.034, 0] }],
  };
};

/** One-arm row, the other hand rests on a chair. */
export const row = (t) => {
  const u = rep(t, 0.4, 0.1), bar = [mix(-0.2, -0.235, u), mix(0.45, 0.84, u), mix(0.28, 0.0, u)];
  return {
    hips: { p: [0, 0.87, -0.22], pitch: 66 }, chest: { yaw: -5 * u }, neck: { pitch: -16 }, head: { pitch: -10 }, clav: { L: {}, R: { forward: mix(12, -8, u) } },
    feet: { L: { p: [0.14, 0.085, 0.02], yaw: 6, knee: [0.15, 0, 1] }, R: { p: [-0.15, 0.085, -0.22], yaw: 10, knee: [-0.15, 0, 1] } },
    hands: { L: { p: [0.17, 0.545, 0.44], elbow: [1, 0, -0.5], palm: [0.3, 0, 1], along: [0, -1, 0] }, R: { p: bar, elbow: [-0.25, 0.6, -1], palm: [0, 0, 1], along: [0, -1, 0] } },
    bell: { p: bar, dir: [0, -1, 0], axis: [0, 0, 1] },
    props: [{ type: 'box', p: [0.18, 0.24, 0.5], size: [0.42, 0.48, 0.4] }],
  };
};

const base = (w = 0.14) => ({ L: { p: [w, 0.085, 0], yaw: 12, knee: [0.2, 0, 1] }, R: { p: [-w, 0.085, 0], yaw: 12, knee: [-0.2, 0, 1] } });
const hang = (m, y = 0.865) => ({ p: [0.34 * m, y, 0.05], elbow: [0.5 * m, 0, -1] });

/** Lateral raise, one side at a time (only one bell per weight). */
export const lateral = (t) => {
  const u = rep(t, 0.4, 0.06), a = mix(12, 84, u) * deg, p = [-0.2 - Math.sin(a) * 0.6, 1.46 - Math.cos(a) * 0.6, 0.06];
  return {
    chest: { roll: -2 * u }, clav: { L: {}, R: { up: 6 * u } }, feet: base(), hands: { L: hang(1), R: { p, elbow: [-0.1, 0.25, -1], palm: [0, 0, 1] } },
    bell: { p, dir: [0, -1, 0], axis: [0, 0, 1], size: 0.088 },
  };
};

/** Curl: the elbow stays beside the ribs. */
export const curl = (t) => {
  const u = rep(t, 0.42, 0.08), a = mix(6, 138, u) * deg, p = [-0.225, 1.182 - Math.cos(a) * 0.332, 0.015 + Math.sin(a) * 0.332];
  return {
    chest: { pitch: -2 * u }, feet: base(), hands: { L: hang(1), R: { p, elbow: [-0.15, -0.2, -1], palm: [1, 0, 0] } },
    bell: { p, dir: [0, -1, 0.05], axis: [1, 0, 0] },
  };
};

/** Overhead triceps extension with both hands on one bell. */
export const triceps = (t) => {
  const u = rep(t, 0.42, 0.08), a = mix(118, 10, u) * deg, y = 1.735 + Math.cos(a) * 0.33, z = 0.07 - Math.sin(a) * 0.33;
  const hand = (m) => ({ p: [0.042 * m, y, z], elbow: [0.45 * m, 0.3, 1], palm: [-m, 0, 0] });
  return {
    chest: { pitch: -3 }, neck: { pitch: 6 }, clav: { L: { up: 20 }, R: { up: 20 } }, feet: base(), hands: { L: hand(1), R: hand(-1) },
    bell: { p: [0, y, z], dir: [0, -1, mix(-0.1, -0.75, u)], axis: [1, 0, 0], size: 0.095 },
  };
};

/** Bulgarian split squat, rear foot on a chair, bell in the hand of the rear side. t = 0 is the top. */
export const splitsquat = (t) => {
  const u = rep(t, 0.48, 0.06), y = mix(0.85, 0.57, u), z = mix(-0.06, -0.1, u), pitch = mix(8, 18, u) * deg;
  const sh = [y + Math.cos(pitch) * 0.5, z + Math.sin(pitch) * 0.5], p = [-0.27, sh[0] - 0.6, sh[1] + 0.02];
  return {
    hips: { p: [0, y, z], pitch: pitch / deg }, neck: { pitch: -8 },
    feet: { L: { p: [0.1, 0.085, 0.27], yaw: 4, knee: [0.05, 0, 1] }, R: { p: [-0.1, 0.485, -0.6], yaw: 0, pitch: 138, knee: [0, -1, 0.5] } },
    hands: { L: { p: [0.3, sh[0] - 0.59, sh[1] + 0.03], elbow: [0.5, 0, -1] }, R: { p, elbow: [-0.4, 0, -1], palm: [0, 0, 1], along: [0, -1, 0] } },
    bell: { p, dir: [0, -1, 0], axis: [0, 0, 1] },
    props: [{ type: 'box', p: [0, 0.2, -0.76], size: [0.52, 0.4, 0.4] }],
  };
};

/** Single-leg deadlift: trunk and free leg tip as one line. t = 0 is standing. */
export const deadlift = (t) => {
  const u = rep(t, 0.48, 0.06), pitch = mix(2, 74, u), a = mix(6, 80, u) * deg, hips = [0.045, mix(0.95, 0.885, u), mix(0, -0.13, u)];
  const sh = [hips[1] + Math.cos(pitch * deg) * 0.5, hips[2] + Math.sin(pitch * deg) * 0.5], p = [-0.17, sh[0] - 0.6, sh[1] + 0.03];
  return {
    hips: { p: hips, pitch }, neck: { pitch: -14 * u }, head: { pitch: -10 * u },
    feet: { L: { p: [0.085, 0.085, 0], yaw: 4, knee: [0.05, 0, 1] }, R: { p: [-0.06, hips[1] - 0.02 - Math.cos(a) * 0.84, hips[2] - Math.sin(a) * 0.84], yaw: 0, pitch: a / deg, knee: [0, -Math.sin(a), Math.cos(a)] } },
    hands: { L: { p: [mix(0.3, 0.42, u), sh[0] - 0.55, sh[1]], elbow: [0.6, 0.3, -1] }, R: { p, elbow: [-0.6, 0, -0.6], palm: [0, 0, 1], along: [0, -1, 0] } },
    bell: { p, dir: [0, -1, 0], axis: [0, 0, 1] },
  };
};

/** High plank, one hand drags the bell under the body from one side to the other. */
export const pullthrough = (t) => {
  const u = rep(t, 0.45, 0.05), ankle = [0.14, -1.3], sy = 0.63, phi = Math.asin((sy - ankle[0]) / 1.375);
  const p = [mix(0.2, -0.4, u), 0.255, -0.2], foot = (m) => ({ p: [0.21 * m, ankle[0], ankle[1]], pitch: 62, yaw: 0, knee: [0.05 * m, -1, 0] });
  return {
    hips: { p: [0, ankle[0] + Math.sin(phi) * 0.875, ankle[1] + Math.cos(phi) * 0.875], pitch: 90 - phi / deg }, neck: { pitch: -8 }, clav: { L: { forward: 10 }, R: { forward: 12 * (1 - u) } },
    feet: { L: foot(1), R: foot(-1) },
    hands: { L: { p: [0.2, 0.065, 0.02], elbow: [0.6, 0.2, -0.8], palm: [0.3, 0, 1], along: [0, -1, 0] }, R: { p, elbow: [-0.7, 0.4, -0.5], palm: [0, 0, 1], along: [0, -1, 0] } },
    bell: { p, dir: [0, -1, 0], axis: [0, 0, 1], size: 0.096 },
  };
};

/** Warm-up: squat without weight, slow hinge without weight, push-up on the floor. */
export const squat = (t) => {
  const u = rep(t, 0.48, 0.06), y = mix(0.94, 0.53, u), z = mix(0, -0.2, u), pitch = mix(0, 34, u) * deg;
  const hand = (m) => ({ p: [0.17 * m, mix(0.98, y + 0.58, u), mix(0.35, z + 0.86, u)], elbow: [0.8 * m, -0.6, 0], palm: [0, 1, 0] });
  return { hips: { p: [0, y, z], pitch: pitch / deg }, neck: { pitch: -10 * u }, feet: { L: { p: [0.17, 0.085, 0], yaw: 20, knee: [0.4, 0, 1] }, R: { p: [-0.17, 0.085, 0], yaw: 20, knee: [-0.4, 0, 1] } }, hands: { L: hand(1), R: hand(-1) } };
};
export const hinge = (t) => ({ ...swing(t), bell: undefined });
export const floorpushup = (t) => pushup(t, 0);

/** Same movement for the other side. */
export function mirror(k) {
  const fx = (v) => v && [-v[0], v[1], v[2]], turn = (e) => e && { ...e, yaw: -(e.yaw ?? 0), roll: -(e.roll ?? 0) };
  const swap = (o, f) => o && { L: f(o.R), R: f(o.L) };
  return {
    ...k, hips: k.hips && { ...turn(k.hips), p: fx(k.hips.p) }, spine: turn(k.spine), chest: turn(k.chest), neck: turn(k.neck), head: turn(k.head),
    clav: swap(k.clav, (x) => x), feet: swap(k.feet, (x) => ({ ...x, p: fx(x.p), knee: fx(x.knee) })),
    hands: swap(k.hands, (x) => ({ ...x, p: fx(x.p), elbow: fx(x.elbow), palm: fx(x.palm), along: fx(x.along) })),
    bell: k.bell && { ...k.bell, p: fx(k.bell.p), dir: fx(k.bell.dir), axis: fx(k.bell.axis) }, props: k.props?.map((o) => ({ ...o, p: fx(o.p) })),
  };
}

/**
 * Framing per movement for fitCamera: at = centre of the movement [x, y, z], size = [width, height] in metres seen from yaw (degrees).
 * seconds = one repetition. For the other side negate at[0] and yaw.
 */
export const meta = {
  stand: { at: [0, 0.92, 0], size: [0.95, 1.9], yaw: 0, seconds: 5 },
  swing: { at: [0, 0.9, 0.3], size: [1.3, 1.85], yaw: 48, seconds: 1.9 },
  press: { at: [-0.05, 1.14, 0], size: [0.95, 2.35], yaw: -24, seconds: 3.4 },
  pushup: { at: [0, 0.45, -0.6], size: [1.55, 1], yaw: 42, seconds: 3 },
  pullup: { at: [0, 1.32, -0.05], size: [1.05, 2.2], yaw: 150, seconds: 3.4 },
  row: { at: [0, 0.68, 0.1], size: [1.45, 1.55], yaw: -78, seconds: 3 },
  lateral: { at: [-0.22, 0.92, 0], size: [1.35, 1.9], yaw: -12, seconds: 3.2 },
  curl: { at: [0, 0.92, 0.05], size: [0.95, 1.9], yaw: -42, seconds: 3.2 },
  triceps: { at: [0, 1.08, 0], size: [0.95, 2.25], yaw: -62, seconds: 3.2 },
  splitsquat: { at: [0, 0.83, -0.18], size: [1.3, 1.85], yaw: 48, seconds: 3.4 },
  deadlift: { at: [0, 0.92, -0.2], size: [1.6, 1.95], yaw: -58, seconds: 3.6 },
  pullthrough: { at: [0, 0.38, -0.55], size: [1.5, 0.95], yaw: -38, seconds: 3.6 },
  squat: { at: [0, 0.9, 0.1], size: [1.15, 1.85], yaw: 42, seconds: 3.2 },
  hinge: { at: [0, 0.9, 0.3], size: [1.2, 1.85], yaw: 48, seconds: 4 },
  floorpushup: { at: [0, 0.36, -0.6], size: [1.55, 0.9], yaw: 42, seconds: 3 },
};
