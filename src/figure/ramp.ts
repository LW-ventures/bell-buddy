// CSS side of the heat ramp in heat-material.js. t = sets done / sets planned.
const stops: [number, number[]][] = [[0, [30, 13, 74]], [0.2, [66, 22, 138]], [0.4, [143, 24, 153]], [0.6, [240, 62, 58]], [0.8, [255, 163, 38]], [1, [255, 246, 204]]];

export function ramp(t: number): string {
  const x = Math.min(1, Math.max(0, t));
  let i = 0;
  while (i < stops.length - 2 && x > stops[i + 1][0]) i++;
  const [a, ca] = stops[i], [b, cb] = stops[i + 1], f = (x - a) / (b - a);
  return `rgb(${ca.map((c, k) => Math.round(c + (cb[k] - c) * f)).join(' ')})`;
}
