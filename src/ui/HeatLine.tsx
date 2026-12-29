import { useEffect, useRef, type CSSProperties } from 'react';

/** Progress through the session: the head glows, the trail behind it cools down. */
export default function HeatLine({ done, total }: { done: number; total: number }) {
  const tip = useRef<HTMLDivElement>(null), before = useRef(done);
  // Flares only going forward, taking a set back stays quiet
  useEffect(() => {
    const el = tip.current!;
    el.classList.remove('flare');
    if (done > before.current) { void el.offsetWidth; el.classList.add('flare'); }
    before.current = done;
  }, [done]);
  return (
    <div className="heat" style={{ '--p': total ? done / total : 0 } as CSSProperties} role="progressbar" aria-label="Geschaffte Sätze" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
      <div className="done"><i /></div>
      <div className="tip" ref={tip} />
    </div>
  );
}
