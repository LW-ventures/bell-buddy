import type { ReactNode } from 'react';
import { useScene, type Heat } from '../figure/scene';
import { useStore } from '../store/useStore';
import { GROUPS, weekHeat, weekSets } from '../logic/stats';
import Tabs from './Tabs';

/** A scrolling screen. The figure stands still behind it, only its warmth shows through. */
export default function Screen({ title, sub, action, footer = <Tabs />, children }: { title: string; sub?: ReactNode; action?: ReactNode; footer?: ReactNode; children: ReactNode }) {
  const profile = useStore((s) => s.profile)!, sessions = useStore((s) => s.sessions);
  const { done, planned } = weekSets(sessions, profile, new Date());
  const ratio = weekHeat(done, planned);
  const heat = { ...Object.fromEntries(GROUPS.map((g) => [g, Math.max(0.25, ratio[g])])), neutral: 0.6 } as Heat;
  useScene({ kind: 'still', heat });
  return (
    <main>
      <div className="scroll">
        <header className="head">
          <div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>
          {action}
        </header>
        {children}
      </div>
      {footer}
    </main>
  );
}
