import { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useScene } from '../figure/scene';
import { useCtx } from '../ui/useCtx';
import { isHoliday, UNITS } from '../program/program';
import { num } from '../ui/format';
import Spoken from '../ui/Spoken';
import { buddyOn, doneLine } from '../logic/buddy';
import { useStore } from '../store/useStore';
import { allWarm, GROUPS, movedKg, newBests, trainingMinutes, weekHeat, weekSets } from '../logic/stats';
import type { ActiveSession, Feeling } from '../logic/types';

const ANSWERS: [Feeling, string][] = [['easy', 'Leicht'], ['right', 'Passend'], ['hard', 'Schwer']];

export default function Done({ active, planned: total, onLeave }: { active: ActiveSession; planned: number; onLeave: () => void }) {
  const profile = useStore((s) => s.profile)!, sessions = useStore((s) => s.sessions), finish = useStore((s) => s.finish);
  const undo = useStore((s) => s.undoSet);
  const navigate = useNavigate(), ctx = useCtx();
  const panel = useRef<HTMLElement>(null);

  const today = new Date();
  const before = weekSets(ctx, today), after = weekSets(ctx, today, active.sets);
  useScene({
    kind: 'done',
    from: { ...weekHeat(before.done, before.planned), neutral: 0.6 },
    to: { ...weekHeat(after.done, after.planned), neutral: 0.7 },
    buddy: buddyOn(profile) ? 'done' : undefined,
  }, panel);

  const sum = (r: Record<string, number>) => GROUPS.reduce((n, g) => n + r[g], 0);
  const full = allWarm(after.done, after.planned);
  const bests = newBests(active.sets, sessions).length;
  const minutes = trainingMinutes(active.startedAt, active.sets, !!UNITS[active.unit].round);
  const answer = (feeling: Feeling) => { onLeave(); finish(feeling); navigate('/'); };

  return (
    <main className="side">
      <header className="top"><p>Training beendet</p></header>
      <section className="glass panel" ref={panel}>
        <h1>{full ? 'Alles warm' : active.sets.length >= total ? 'Geschafft' : 'Gut, dass du da warst'}{profile.name && `, ${profile.name}`}.</h1>
        {buddyOn(profile) && <p className="mood"><Spoken text={doneLine({ startedAt: active.startedAt, sets: active.sets.length, planned: total, bests, full })} /></p>}
        <p>{isHoliday(active.unit) ? 'Ferien, diese Woche' : `Woche ${active.week}`}: {sum(after.done)} von {sum(after.planned)} Sätzen.</p>
        <dl className="facts">
          <div><dt>Dauer</dt><dd>{minutes} min</dd></div>
          <div><dt>Bewegt</dt><dd>{num(movedKg(active.sets))} kg</dd></div>
          <div><dt>Bestwerte</dt><dd>{bests}</dd></div>
        </dl>
        <p className="ask" id="ask">Wie schwer war es?</p>
        <div className="feel" role="group" aria-labelledby="ask">
          {ANSWERS.map(([value, label]) => <button key={value} className="soft" onClick={() => answer(value)}>{label}</button>)}
        </div>
        {active.sets.length > 0 && <button className="plain" onClick={undo}>{UNITS[active.unit].round ? 'Letzte Runde zurücknehmen' : 'Letzten Satz zurücknehmen'}</button>}
      </section>
    </main>
  );
}
