import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Info, X } from '@phosphor-icons/react';
import Dial from '../ui/Dial';
import HeatLine from '../ui/HeatLine';
import HoldButton from '../ui/HoldButton';
import { useScene, type Heat, type MoveId } from '../figure/scene';
import { beep, unlockSound, useWakeLock } from '../ui/device';
import { kg, num, rungLabel } from '../ui/format';
import Sheet from '../ui/Sheet';
import Spoken from '../ui/Spoken';
import BuddyCard from '../ui/BuddyCard';
import { useTip } from '../ui/useTip';
import { TIPS } from '../logic/tour';
import { buddyOn, pauseLine } from '../logic/buddy';
import { useStore } from '../store/useStore';
import { EXERCISES, WARMUP, warmupFor, warms, type Exercise, type ExerciseId } from '../program/exercises';
import { programOf, UNITS } from '../program/program';
import { nextRound, roundReps, steps, type Step } from '../logic/plan';
import { bells, ladder, missingWeight } from '../logic/progression';
import { remaining } from '../logic/session';
import { GROUPS } from '../logic/stats';
import type { ActiveSession, Profile, Rung } from '../logic/types';
import Done from './Done';

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Seconds left until a moment in time. Counts against the clock, so it stays right after the app was in the background. */
function useCountdown(until: number | null, onEnd: () => void) {
  const [now, setNow] = useState(Date.now);
  const end = useRef(onEnd);
  end.current = onEnd;
  useEffect(() => {
    if (until === null) return;
    let done = false;
    const tick = () => {
      setNow(Date.now());
      if (!done && Date.now() >= until) { done = true; end.current(); }
    };
    tick();
    const id = setInterval(tick, 200);
    return () => clearInterval(id);
  }, [until]);
  return until === null ? 0 : Math.max(0, Math.ceil((until - now) / 1000));
}

function exerciseHeat(ex: Exercise, share: number): Heat {
  const value = (g: string) => (warms(ex, g as never) ? 0.45 + 0.45 * share + (g === ex.muscle ? 0.08 : 0) : 0.18);
  return { ...Object.fromEntries(GROUPS.map((g) => [g, value(g)])), neutral: 0.5 } as Heat;
}

function Header({ total, done, onClose, onInfo }: { total: number; done: number; onClose: () => void; onInfo?: () => void }) {
  return (
    <header className="top">
      <button className="glass round" onClick={onClose} aria-label="Training beenden"><X aria-hidden="true" /></button>
      <HeatLine done={done} total={total} />
      <button className="glass round" data-tour="info" onClick={onInfo} disabled={!onInfo} aria-label="Übung erklären"><Info aria-hidden="true" /></button>
    </header>
  );
}

/** The figure for the current movement. With reduced motion it shows the start or the end position on demand. */
function useMovement(move: MoveId, heat: Heat, bell: boolean, paused: boolean, panel: React.RefObject<HTMLElement | null>, buddy = false) {
  const [atEnd, setAtEnd] = useState(false);
  const still = reducedMotion();
  useScene(buddy ? { kind: 'rest', heat, buddy: 'pause' } : { kind: 'exercise', move, heat, bell, paused, hold: still ? (atEnd ? 0.46 : 0) : undefined }, panel);
  return still && !buddy ? <button className="glass soft hint-motion" onClick={() => setAtEnd(!atEnd)}>{atEnd ? 'Anfang zeigen' : 'Ende zeigen'}</button> : null;
}

const REPS = Array.from({ length: 61 }, (_, i) => i);

function Warmup({ active, paused }: { active: ActiveSession; paused: boolean }) {
  const warm = useStore((s) => s.warm), sound = useStore((s) => s.profile!.sound);
  const item = warmupFor(programOf(active.unit).gentle)[active.warmup];
  const panel = useRef<HTMLElement>(null);

  useEffect(() => { if (active.warmupUntil === null) warm(active.warmup); }, [active.warmup, active.warmupUntil, warm]);
  const left = useCountdown(active.warmupUntil, () => { if (sound) beep(); navigator.vibrate?.(12); warm(active.warmup + 1); });
  const toggle = useMovement(item.move, { ...(exerciseHeat(EXERCISES.swing, 0)), shoulders: 0.3, chest: 0.3, arms: 0.3 }, false, paused, panel);

  return (
    <>
      {toggle}
      <p className="fallback">{item.name}</p>
      <section className="glass panel" ref={panel}>
        <div className="row">
          <div><h1>{item.name}</h1><p className="sub">{item.hint}</p></div>
          <p className="set">Aufwärmen<br />{active.warmup + 1} von {WARMUP.length}</p>
        </div>
        <p className="clock" role="timer">{left}</p>
        <button className="cta" onClick={() => { unlockSound(); warm(active.warmup + 1); }}>Weiter</button>
        <button className="plain" onClick={() => warm(WARMUP.length)}>Aufwärmen überspringen</button>
      </section>
    </>
  );
}

function Work({ active, planned, step, paused, restTip }: { active: ActiveSession; planned: Step[]; step: Step; paused: boolean; restTip: string | null }) {
  const profile = useStore((s) => s.profile)!, states = useStore((s) => s.exercises);
  const logSet = useStore((s) => s.logSet), undo = useStore((s) => s.undoSet), restFor = useStore((s) => s.restFor), choose = useStore((s) => s.chooseWeight);
  const ex = EXERCISES[step.exercise], state = states[ex.id]!;
  const variant = ex.variants[state.variant], rung: Rung = active.override[ex.id] ?? state;
  // The suggestion belongs to the suggested weight; with another one start at the bottom of the range
  const suggested = rung.weight === state.weight ? (state.target[step.set - 1] ?? variant.lo) : variant.lo;
  // What stands large in the dial counts, also while it is still rolling
  const reps = useRef(suggested);
  const [choosing, setChoosing] = useState(false);
  const [flash, setFlash] = useState(0);
  const panel = useRef<HTMLElement>(null);
  const resting = active.restUntil !== null;
  const left = useCountdown(active.restUntil, () => { if (profile.sound) beep(); navigator.vibrate?.(12); setFlash((n) => n + 1); restFor(null); });

  // A new set or a new weight brings a new suggestion and a new dial
  const dialKey = `${active.sets.length}-${suggested}-${rung.weight}`;
  const built = useRef('');
  if (built.current !== dialKey) { built.current = dialKey; reps.current = suggested; }

  // The tip about the pause comes before Bell Buddy's own words
  const word = !resting ? null : restTip ?? (buddyOn(profile) ? pauseLine(planned, active) : null);
  const share = active.sets.filter((s) => s.exercise === ex.id).length / planned.filter((s) => s.exercise === ex.id).length;
  const toggle = useMovement(variant.move, exerciseHeat(ex, share), rung.weight !== null, paused || choosing, panel, !!word && buddyOn(profile));
  const rungs = ladder(ex, profile);
  const limit = ex.load === 'body' ? null : missingWeight(state, ex, profile);
  const setLabel = <>Satz {step.set} von {step.of}<br />{ex.load === 'body' ? 'Körpergewicht' : rungs.length > 1 ? <u>{rungLabel(rung)}</u> : rungLabel(rung)}</>;

  return (
    <>
      {toggle}
      {flash > 0 && <div className="flash" key={flash} aria-hidden="true" />}
      <p className="fallback">{ex.name}</p>
      <section className="glass panel" ref={panel}>
        {resting ? (
          <>
            <div className="row">
              <div><h1>Pause</h1><p className="sub">Gleich: {ex.name}</p></div>
              <p className="set">Satz {step.set} von {step.of}<br />{ex.load === 'body' ? 'Körpergewicht' : kg(rung.weight)}</p>
            </div>
            {word && <p className="mood"><Spoken text={word} /></p>}
            <p className="clock" role="timer">{left}</p>
            <div className="pair">
              <button className="soft" onClick={() => restFor(15)}>+15 Sekunden</button>
              <button className="cta" style={{ marginTop: 0 }} onClick={() => { unlockSound(); restFor(null); }}>Weiter</button>
            </div>
            <button className="plain" onClick={undo}>Letzten Satz zurücknehmen</button>
          </>
        ) : (
          <>
            <div className="row">
              <div><h1>{ex.name}</h1>{variant.hint && <p className="sub">{variant.hint}</p>}{limit !== null && <p className="sub">Für den nächsten Schritt brauchst du mehr als {num(limit)} kg.</p>}</div>
              {rungs.length > 1
                ? <button className="set" data-tour="weight" onClick={() => setChoosing(true)} aria-label={`Satz ${step.set} von ${step.of}, ${rungLabel(rung)}. Gewicht ändern`}>{setLabel}</button>
                : <p className="set">{setLabel}</p>}
            </div>
            <div className="reps" data-tour="reps">
              <Dial key={dialKey} label="Wiederholungen" values={REPS} value={suggested} warm={(v) => v >= variant.lo && v <= variant.hi} onChange={(v) => { reps.current = v; }} />
              <p>Ziel {variant.lo} bis {variant.hi}{ex.perSide && ' je Seite'}</p>
            </div>
            <button className="cta" onClick={() => { unlockSound(); navigator.vibrate?.(12); logSet(reps.current); }}>Fertig</button>
          </>
        )}
      </section>
      {choosing && (
        <Sheet title={`Gewicht für ${ex.name}`} onClose={() => setChoosing(false)}>
          <div className="chips" role="group" aria-label="Gewicht">
            {rungs.map((r) => <button key={`${r.tool}${r.weight}`} aria-pressed={r.weight === rung.weight} onClick={() => { choose(ex.id, r); setChoosing(false); }}>{rungLabel(r)}</button>)}
          </div>
        </Sheet>
      )}
    </>
  );
}

const LOOK = 6000;

/** One round of a complex: all exercises at a glance, done with a single tap because the bell stays in the hands. */
function Round({ active, step, now, shown, onShow, paused, restTip }: { active: ActiveSession; step: Step; now: Step[]; shown: ExerciseId; onShow: (id: ExerciseId) => void; paused: boolean; restTip: string | null }) {
  const profile = useStore((s) => s.profile)!, sessions = useStore((s) => s.sessions);
  const logRound = useStore((s) => s.logRound), undo = useStore((s) => s.undoSet), restFor = useStore((s) => s.restFor), choose = useStore((s) => s.chooseWeight);
  const [choosing, setChoosing] = useState(false), [picked, setPicked] = useState(false), [flash, setFlash] = useState(0);
  const panel = useRef<HTMLElement>(null);
  const resting = active.restUntil !== null, still = reducedMotion();
  const left = useCountdown(active.restUntil, () => { if (profile.sound) beep(); navigator.vibrate?.(12); setFlash((n) => n + 1); restFor(null); });
  const word = !resting ? null : restTip ?? (buddyOn(profile) ? pauseLine(steps(active.unit, active.week, profile), active) : null);
  const plan = nextRound(active.unit, sessions, profile), base = new Map(UNITS[active.unit].round);
  const loaded = now.filter((s) => EXERCISES[s.exercise].load !== 'body');
  const rung = (loaded[0] && active.override[loaded[0].exercise]) ?? plan.rung, rungs = bells(profile);
  const ex = EXERCISES[shown], title = `Runde ${step.set} von ${step.of}`;
  const toggle = useMovement(ex.variants[0].move, exerciseHeat(ex, (step.set - 1) / step.of), ex.load !== 'body', paused || choosing, panel, !!word && buddyOn(profile));

  // The figure walks through the round until an exercise is picked by hand
  useEffect(() => {
    if (picked || paused || choosing || still) return;
    const id = setTimeout(() => onShow(now[(now.findIndex((s) => s.exercise === shown) + 1) % now.length].exercise), LOOK);
    return () => clearTimeout(id);
  });

  return (
    <>
      {toggle}
      {flash > 0 && <div className="flash" key={flash} aria-hidden="true" />}
      <p className="fallback">{ex.name}</p>
      <section className="glass panel" ref={panel}>
        {resting ? (
          <>
            <div className="row"><div><h1>Pause</h1><p className="sub">Gleich: {title}</p></div><p className="set">{kg(rung.weight)}</p></div>
            {word && <p className="mood"><Spoken text={word} /></p>}
            <p className="clock" role="timer">{left}</p>
            <div className="pair">
              <button className="soft" onClick={() => restFor(30)}>+30 Sekunden</button>
              <button className="cta" style={{ marginTop: 0 }} onClick={() => { unlockSound(); restFor(null); }}>Weiter</button>
            </div>
            <button className="plain" onClick={undo}>Letzte Runde zurücknehmen</button>
          </>
        ) : (
          <>
            <div className="row">
              <div><h1>{title}</h1><p className="sub">Alles nacheinander, ohne Pause</p></div>
              {rungs.length > 1 ? <button className="set" onClick={() => setChoosing(true)} aria-label={`${kg(rung.weight)}. Gewicht ändern`}><u>{kg(rung.weight)}</u></button> : <p className="set">{kg(rung.weight)}</p>}
            </div>
            <ol className="round-list" data-tour="round">
              {now.map(({ exercise: id }) => (
                <li key={id}><button aria-pressed={id === shown} onClick={() => { setPicked(true); onShow(id); }}><b>{roundReps(base.get(id)!, plan.extra)}</b><span>{EXERCISES[id].short ?? EXERCISES[id].name}{EXERCISES[id].perSide && <small>je Seite</small>}</span></button></li>
              ))}
            </ol>
            <button className="cta" onClick={() => { unlockSound(); navigator.vibrate?.(12); logRound(); }}>Runde fertig</button>
          </>
        )}
      </section>
      {choosing && (
        <Sheet title="Gewicht für alle Runden" onClose={() => setChoosing(false)}>
          <p>Nimm eins, mit dem auch Curls und Pullover sauber gehen.</p>
          <div className="chips" role="group" aria-label="Gewicht">
            {rungs.map((r) => <button key={r.weight} aria-pressed={r.weight === rung.weight} onClick={() => { loaded.forEach((s) => choose(s.exercise, r)); setChoosing(false); }}>{rungLabel(r)}</button>)}
          </div>
        </Sheet>
      )}
    </>
  );
}

/** What the tips of the first training need to know, null when there is nothing to do. */
function situationOf(active: ActiveSession | null, profile: Profile) {
  if (!active || active.ended) return null;
  const left = remaining(steps(active.unit, active.week, profile), active.sets, active.skipped);
  if (!left.length) return null;
  return {
    warmup: active.warmup < WARMUP.length ? active.warmup : null, resting: active.restUntil !== null, sets: active.sets.length,
    round: !!UNITS[active.unit].round, choices: ladder(EXERCISES[left[0].exercise], profile).length > 1,
  };
}

export default function Training() {
  const profile = useStore((s) => s.profile)!, active = useStore((s) => s.active);
  const states = useStore((s) => s.exercises);
  const endEarly = useStore((s) => s.endEarly), discard = useStore((s) => s.discard);
  const undo = useStore((s) => s.undoSet), skip = useStore((s) => s.skip);
  const navigate = useNavigate();
  const [sheet, setSheet] = useState<'info' | 'quit' | null>(null);
  // Keeps the done screen alive after the session has moved into the history
  const [leaving, setLeaving] = useState(false);
  const [look, setLook] = useState<ExerciseId | null>(null);
  useWakeLock();
  const tip = useTip(situationOf(active, profile));

  if (!active) return leaving ? null : <Navigate to="/" replace />;

  const planned = steps(active.unit, active.week, profile);
  const left = remaining(planned, active.sets, active.skipped), total = active.sets.length + left.length;
  if (active.ended || !left.length) return <Done active={active} planned={planned.length} onLeave={() => setLeaving(true)} />;

  const warming = active.warmup < WARMUP.length;
  const isRound = !!UNITS[active.unit].round, now = isRound ? left.filter((s) => s.set === left[0].set) : [];
  const ex = EXERCISES[now.find((s) => s.exercise === look)?.exercise ?? left[0].exercise];
  const state = states[ex.id]!, hint = isRound ? undefined : ex.variants[state.variant].hint;
  const open = (which: 'info' | 'quit') => setSheet(which);
  const close = () => setSheet(null);
  const leaveOut = () => {
    close();
    // With nothing done and nothing left there is no session to keep
    if (!active.sets.length && left.every((s) => s.exercise === ex.id)) { discard(); navigate('/'); }
    else skip(ex.id);
  };
  const after = isRound ? undefined : left.find((s) => s.exercise !== ex.id);
  const restTip = tip.id === 'rest' ? TIPS.rest.text : null;
  const props = { active, paused: sheet !== null };
  const card = tip.id && tip.id !== 'rest' ? tip.id : null;
  // He is never twice on screen: with a bell in the figure's hand the card stays without him
  const holdsBell = !warming && (isRound ? ex.load !== 'body' : (active.override[ex.id] ?? state).weight !== null);

  return (
    <>
      <main className="side training" data-tip={card ? TIPS[card].target : undefined}>
        {/* Stays mounted over all exercises, so that the line can travel */}
        <Header total={isRound ? left[0].of : total} done={warming ? 0 : isRound ? left[0].set - 1 : active.sets.length} onClose={() => open('quit')} onInfo={warming ? undefined : () => open('info')} />
        {warming ? <Warmup key={active.warmup} {...props} /> : isRound ? <Round key={active.unit} {...props} restTip={restTip} step={left[0]} now={now} shown={ex.id} onShow={setLook} /> : <Work key={ex.id} {...props} restTip={restTip} planned={planned} step={left[0]} />}
        {/* Only where there is room beside the figure, see the landscape part of app.css */}
        {!warming && (
          <aside className="glass beside">
            <div className="row"><h2>{isRound ? ex.name : 'So geht es'}</h2>{after && <p>Danach {EXERCISES[after.exercise].short ?? EXERCISES[after.exercise].name}</p>}</div>
            <ol className="how">{ex.how.map((line) => <li key={line}>{line}</li>)}</ol>
          </aside>
        )}
      </main>
      {card && (
        <BuddyCard step={card} text={TIPS[card].text} buddy={buddyOn(profile) && !holdsBell} className="tip-card">
          <button className="plain" onClick={tip.dismissAll}>Keine Tipps mehr</button>
          <button className="cta" onClick={tip.dismiss}>Verstanden</button>
        </BuddyCard>
      )}
      {sheet === 'info' && (
        <Sheet title={ex.name} onClose={close}>
          {hint && <p>{hint}</p>}
          <ol>{ex.how.map((line) => <li key={line}>{line}</li>)}</ol>
          <h3>Häufiger Fehler</h3>
          <p>{ex.mistake}</p>
          <h3>Wie schwer</h3>
          <p>{isRound ? 'Alle Wiederholungen sollen sauber gehen, auch in der letzten Runde.' : 'Hör auf, wenn noch 1 bis 3 saubere Wiederholungen gingen.'}{ex.perSide && ' Die schwächere Seite bestimmt die Zahl.'}</p>
          <button className="soft" onClick={close}>Verstanden</button>
          <button className="plain" onClick={leaveOut}>Diese Übung heute auslassen</button>
        </Sheet>
      )}
      {sheet === 'quit' && (
        <Sheet title="Training beenden?" onClose={close}>
          <p>{active.sets.length} von {total} Sätzen sind geschafft.</p>
          <button className="cta" onClick={close}>Weitermachen</button>
          {active.sets.length > 0 && <button className="soft" onClick={() => { close(); endEarly(); }}>Speichern und beenden</button>}
          <button className="soft" onClick={() => navigate('/')}>Später weitermachen</button>
          {active.sets.length > 0 && <button className="soft" onClick={() => { close(); undo(); }}>{isRound ? 'Letzte Runde zurücknehmen' : 'Letzten Satz zurücknehmen'}</button>}
          <HoldButton label="Verwerfen" onConfirm={() => { discard(); navigate('/'); }} />
        </Sheet>
      )}
    </>
  );
}
