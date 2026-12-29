import { useEffect, useRef, type CSSProperties, type MutableRefObject, type ReactNode } from 'react';
import { stage } from '../figure/scene';
import Spoken from './Spoken';

/** Bell Buddy and a few words in a card. Without him it is just the words. */
export default function BuddyCard({ step, text, buddy, look = [0, 0], className, style, cardRef, children }:
  { step: string; text: string; buddy: boolean; look?: [number, number]; className: string; style?: CSSProperties; cardRef?: MutableRefObject<HTMLDivElement | null>; children: ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null), own = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = own.current;
    stage.card = el;
    return () => { if (stage.card === el) stage.card = null; };
  }, []);
  useEffect(() => {
    const el = canvas.current;
    stage.portrait = el;
    return () => { if (stage.portrait === el) stage.portrait = null; };
  }, [buddy]);

  return (
    <div className={`glass buddy-card ${className}`} data-bare={!buddy || undefined} style={style} ref={(el) => { own.current = el; if (cardRef) cardRef.current = el; }} role="group" aria-label="Bell Buddy">
      {buddy && <canvas ref={canvas} className="portrait" aria-hidden="true" data-step={step} data-talk={text.split(' ').length * 0.13 + 0.4} data-lookx={look[0]} data-looky={look[1]} />}
      {/* all of it is there at once, only the fading in goes word by word */}
      <p key={step} id="buddy-text" data-speaking="now"><Spoken text={text} /></p>
      <div className="actions">{children}</div>
    </div>
  );
}
