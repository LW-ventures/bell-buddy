import { useState, type PointerEvent } from 'react';
import type { Day } from '../../logic/stats';
import { dayKey } from '../../logic/dates';
import { ramp } from '../../figure/ramp';
import { dayLabel } from '../format';

const heat = (share: number) => ramp(0.3 + 0.7 * share);

export default function Calendar({ days }: { days: Day[] }) {
  const [picked, setPicked] = useState<Day | null>(null);
  const today = dayKey(new Date());
  const trained = days.filter((d) => d.sets > 0).length;
  const pick = (e: PointerEvent) => {
    const i = (e.target as HTMLElement).dataset.i;
    if (i !== undefined) setPicked(days[Number(i)]);
  };
  return (
    <>
      <div className="cal" role="img" aria-label={`Kalender der letzten 16 Wochen mit ${trained} Trainingstagen`} onPointerDown={pick} onPointerMove={(e) => e.pointerType === 'mouse' && pick(e)}>
        {days.map((d, i) => (
          <i key={i} data-i={i} data-today={dayKey(d.date) === today || undefined} data-future={d.future || undefined} data-picked={picked === d || undefined}
            style={d.sets ? { background: heat(d.share) } : undefined} />
        ))}
      </div>
      <div className="key">
        <span className="readout" aria-live="polite">{picked && !picked.future ? `${dayLabel(picked.date)}: ${picked.sets ? `${picked.sets} Sätze` : 'kein Training'}` : ''}</span>
        <span>Wenig</span><i style={{ background: `linear-gradient(90deg,${[0, 0.25, 0.5, 0.75, 1].map(heat).join(',')})` }} /><span>Voll</span>
      </div>
    </>
  );
}
