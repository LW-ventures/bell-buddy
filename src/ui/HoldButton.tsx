import { useEffect, useRef, useState, type PointerEvent } from 'react';

const HOLD = 1200;

/**
 * For things that cannot be undone: hold for 1.2 s. Keyboard and screen reader cannot hold,
 * there the button has to be triggered twice and says so.
 */
export default function HoldButton({ label, onConfirm, className = '' }: { label: string; onConfirm: () => void; className?: string }) {
  const timer = useRef(0);
  const [holding, setHolding] = useState(false);
  const [sure, setSure] = useState(false);
  const cancel = () => { clearTimeout(timer.current); setHolding(false); };
  useEffect(() => () => clearTimeout(timer.current), []);

  const down = (e: PointerEvent) => {
    if (e.button) return;
    setSure(false); setHolding(true);
    timer.current = window.setTimeout(() => { setHolding(false); navigator.vibrate?.(12); onConfirm(); }, HOLD);
  };
  // A finger stays captured by the button, so leaving it has to be measured
  const move = (e: PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    if (holding && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) cancel();
  };

  return (
    <>
      <button
        className={`hold ${holding ? 'on' : ''} ${className}`}
        onPointerDown={down} onPointerMove={move} onPointerUp={cancel} onPointerCancel={cancel} onPointerLeave={cancel}
        onContextMenu={(e) => e.preventDefault()} onBlur={() => setSure(false)}
        onClick={(e) => { if (e.detail !== 0) return; if (sure) { setSure(false); onConfirm(); } else setSure(true); }}
      >
        <i aria-hidden="true" />
        <span>{sure ? `Noch einmal auslösen: ${label}` : `${label}: halten`}</span>
      </button>
      <span className="sr" role="status">{sure ? 'Noch einmal auslösen, um zu bestätigen.' : ''}</span>
    </>
  );
}
