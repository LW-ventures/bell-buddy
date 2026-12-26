import { useState } from 'react';
import type { Week } from '../../logic/stats';
import { num, shortDay } from '../format';

const W = 318, H = 140, TOP = 20, BOTTOM = 22;

export default function Columns({ weeks }: { weeks: Week[] }) {
  const [picked, setPicked] = useState<number | null>(null);
  const last = weeks.length - 1, at = picked !== null && picked <= last ? picked : last;
  const max = Math.max(1, ...weeks.map((w) => w.kg));
  const slot = W / 8, width = Math.min(24, slot - 8);
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Bewegtes Gewicht je Woche, zuletzt ${num(weeks[last].kg)} Kilogramm`}>
      <line x1="0" x2={W} y1={H - BOTTOM} y2={H - BOTTOM} className="grid" />
      {weeks.map((w, i) => {
        const h = (w.kg / max) * (H - BOTTOM - TOP), x = i * slot + (slot - width) / 2, y = H - BOTTOM - h;
        const r = Math.min(4, h);
        return (
          <g key={i} onPointerDown={() => setPicked(i)} onPointerEnter={(e) => e.pointerType === 'mouse' && setPicked(i)}>
            <rect x={i * slot} y="0" width={slot} height={H} fill="transparent" />
            {h > 0 && <path className={i === at ? 'col on' : 'col'} d={`M${x},${H - BOTTOM}V${y + r}q0,${-r} ${r},${-r}h${width - 2 * r}q${r},0 ${r},${r}V${H - BOTTOM}Z`} />}
            {i === at && <text className="value" x={Math.min(W - 26, Math.max(26, x + width / 2))} y={y - 6} textAnchor="middle">{num(w.kg)} kg</text>}
            {(i === 0 || i === last || i === at) && <text x={x + width / 2} y={H - 6} textAnchor="middle">{shortDay(w.start)}</text>}
          </g>
        );
      })}
    </svg>
  );
}
