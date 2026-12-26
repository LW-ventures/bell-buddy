import type { Rung } from '../logic/types';

const number = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 2 });
export const num = (n: number) => number.format(n);
export const kg = (weight: number | null) => (weight === null ? 'ohne Gewicht' : `${num(weight)} kg`);
export const rungLabel = (r: Rung) => (r.weight === null ? 'ohne Gewicht' : `${num(r.weight)} kg${r.tool === 'dumbbell' ? ' Kurzhantel' : ''}`);
