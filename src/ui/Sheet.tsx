import { useEffect, useRef, type PointerEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

/** Bottom sheet. Closes by tapping outside, with Escape or by pulling the handle down. */
export default function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const sheet = useRef<HTMLDivElement>(null), from = useRef<number | null>(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    // It is still below the screen at this moment, scrolling to it would shift the whole app
    sheet.current?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => e.key === 'Escape' && close.current();
    addEventListener('keydown', key);
    return () => { removeEventListener('keydown', key); before?.focus({ preventScroll: true }); };
  }, []);

  const down = (e: PointerEvent) => { from.current = e.clientY; e.currentTarget.setPointerCapture(e.pointerId); sheet.current!.style.transition = 'none'; };
  const move = (e: PointerEvent) => { if (from.current !== null) sheet.current!.style.transform = `translateY(${Math.max(0, e.clientY - from.current)}px)`; };
  const up = (e: PointerEvent) => {
    if (from.current === null) return;
    const pulled = e.clientY - from.current;
    from.current = null;
    sheet.current!.style.transition = '';
    if (pulled > 80) onClose(); else sheet.current!.style.transform = '';
  };

  // Outside the scrolling area, so that the sheet always sits at the bottom of the screen
  return createPortal(
    <>
      <div className="scrim" onClick={onClose} />
      <div className="glass sheet" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={sheet}>
        <div className="handle" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} aria-hidden="true" />
        <h2>{title}</h2>
        {children}
      </div>
    </>,
    document.querySelector('.app')!,
  );
}
