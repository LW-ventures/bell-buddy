import { useEffect, useRef, type CSSProperties, type ReactNode, type Ref } from 'react';
import { stage } from '../figure/scene';
import Spoken from './Spoken';

/** Bell Buddy and a few words in a card. Without him it is just the words. */
export default function BuddyCard({ step, text, buddy, look = [0, 0], className, style, cardRef, children }:
  { step: string; text: string; buddy: boolean; look?: [number, number]; className: string; style?: CSSProperties; cardRef?: Ref<HTMLDivElement>; children: ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const own = canvas.current;
    stage.portrait = own;
    return () => { if (stage.portrait === own) stage.portrait = null; };
  }, [buddy]);

  return (
    <div className={`glass buddy-card ${className}`} data-bare={!buddy || undefined} style={style} ref={cardRef} role="group" aria-label="Bell Buddy">
      {buddy && <canvas ref={canvas} className="portrait" aria-hidden="true" data-step={step} data-talk={text.split(' ').length * 0.13 + 0.4} data-lookx={look[0]} data-looky={look[1]} />}
      {/* all of it is there at once, only the fading in goes word by word */}
      <p key={step} id="buddy-text" data-speaking="now"><Spoken text={text} /></p>
      <div className="actions">{children}</div>
    </div>
  );
}
