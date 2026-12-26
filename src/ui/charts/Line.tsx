import { useId, useState, type PointerEvent } from 'react';
import { ramp } from '../../figure/ramp';
import { dayLabel, num, shortDay } from '../format';

export interface LinePoint { date: string; value: number; /** shown in the readout */ detail: string; /** a change that starts here, drawn as a hairline */ mark?: string }

const W = 318, H = 156, LEFT = 30, RIGHT = 40, TOP = 18, BOTTOM = 24;

/** Round steps that give about three grid lines. */
function ticks(min: number, max: number) {
  const step = [0.5, 1, 2, 5, 10, 20, 50].find((s) => (max - min) / s <= 3) ?? 100;
  const out = [];
  for (let t = Math.ceil(min / step) * step; t <= max; t += step) out.push(t);
  return out;
}

export default function Line({ points, label, warm = false }: { points: LinePoint[]; label: string; warm?: boolean }) {
  const [picked, setPicked] = useState<number | null>(null);
  const gradient = useId();
  const values = points.map((p) => p.value), low = Math.min(...values), high = Math.max(...values);
  const pad = Math.max(1, (high - low) * 0.15), min = Math.max(0, low - pad), max = high + pad;
  const x = (i: number) => LEFT + (i / Math.max(1, points.length - 1)) * (W - LEFT - RIGHT);
  const y = (v: number) => H - BOTTOM - ((v - min) / (max - min)) * (H - BOTTOM - TOP);
  const last = points.length - 1, at = picked !== null && picked <= last ? picked : last;
  const stroke = warm ? `url(#${gradient})` : 'var(--ink)';
  // Every change gets its hairline, but labels that would run into each other are left out
  const labelled = new Set<number>();
  let labelAt = -Infinity;
  points.forEach((p, i) => { if (p.mark && x(i) - labelAt >= 56) { labelled.add(i); labelAt = x(i); } });

  const pick = (e: PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * W;
    setPicked(Math.max(0, Math.min(last, Math.round(((px - LEFT) / (W - LEFT - RIGHT)) * last))));
  };

  return (
    <>
      <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} onPointerDown={pick} onPointerMove={(e) => e.pointerType === 'mouse' && pick(e)}>
        {warm && (
          <linearGradient id={gradient} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={H - BOTTOM} y2={TOP}>
            {[0, 0.25, 0.5, 0.75, 1].map((t) => <stop key={t} offset={t} stopColor={ramp(0.5 + t * 0.5)} />)}
          </linearGradient>
        )}
        {ticks(min, max).map((t) => (
          <g key={t}>
            <line x1={LEFT} x2={W - RIGHT} y1={y(t)} y2={y(t)} className="grid" />
            <text x="0" y={y(t) + 4}>{num(t)}</text>
          </g>
        ))}
        {points.map((p, i) => p.mark && (
          <g key={i}>
            <line x1={x(i)} x2={x(i)} y1={TOP - 4} y2={H - BOTTOM} className="mark" />
            {labelled.has(i) && <text x={x(i)} y={TOP - 8} textAnchor="middle">{p.mark}</text>}
          </g>
        ))}
        <polyline points={points.map((p, i) => `${x(i)},${y(p.value)}`).join(' ')} fill="none" stroke={stroke} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={x(at)} cy={y(points[at].value)} r="6" fill={warm ? ramp(0.85) : 'var(--ink)'} stroke="#2a1250" strokeWidth="2" />
        <text className="end" x={x(last) + 10} y={y(points[last].value) + 6}>{num(points[last].value)}</text>
        <text x={LEFT} y={H - 4}>{shortDay(points[0].date)}</text>
        <text x={W - RIGHT} y={H - 4} textAnchor="end">{shortDay(points[last].date)}</text>
      </svg>
      <p className="readout" aria-live="polite">{dayLabel(points[at].date)}: {points[at].detail}</p>
    </>
  );
}
