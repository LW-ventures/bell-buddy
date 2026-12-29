import type { ReactNode } from 'react';
import { useScene, type Heat } from '../figure/scene';
import { useCtx } from './useCtx';
import { GROUPS, weekHeat, weekSets } from '../logic/stats';
import Tabs from './Tabs';

/** A scrolling screen. The figure stands still behind it, only its warmth shows through. */
export default function Screen({ title, sub, action, footer = <Tabs />, children }: { title: string; sub?: ReactNode; action?: ReactNode; footer?: ReactNode; children: ReactNode }) {
  const ctx = useCtx();
  const { done, planned } = weekSets(ctx, new Date());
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
        <div className="cards">{children}</div>
      </div>
      {footer}
    </main>
  );
}
