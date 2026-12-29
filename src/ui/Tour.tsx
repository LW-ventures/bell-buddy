import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import BuddyCard from './BuddyCard';
import { useStore } from '../store/useStore';
import { useCtx } from './useCtx';
import { buddyOn } from '../logic/buddy';
import { upcoming } from '../logic/schedule';
import { counter, following, stepOf, tourText, type TourStep } from '../logic/tour';
import { UNITS } from '../program/program';
import { WIDE } from './viewport';

interface Box { top: number; left: number; width: number; height: number; radius: number; appW: number; appH: number }

const PAD = 6, LOST = 1000, SETTLE = 1500;
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const find = (name?: string) => (name ? document.querySelector<HTMLElement>(`[data-tour="${name}"]`) : null);
const clamp = (v: number) => Math.max(-1, Math.min(1, v));

function measure(el: HTMLElement): Box {
  const app = document.querySelector('.app')!.getBoundingClientRect(), r = el.getBoundingClientRect();
  const radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || (el.firstElementChild && parseFloat(getComputedStyle(el.firstElementChild).borderTopLeftRadius)) || 12;
  return { top: r.top - app.top - PAD, left: r.left - app.left - PAD, width: r.width + 2 * PAD, height: r.height + 2 * PAD, radius: Math.min(radius + PAD, r.height / 2 + PAD), appW: app.width, appH: app.height };
}

/** Brings a target in a scrolling list to where the card has room next to it. */
function reveal(el: HTMLElement) {
  const scroller = el.closest<HTMLElement>('.scroll, .sheet');
  if (!scroller) return;
  const app = document.querySelector('.app')!.getBoundingClientRect(), r = el.getBoundingClientRect();
  const top = r.height > app.height * 0.35 ? 84 : (app.height - r.height) / 2;
  scroller.scrollTop += r.top - app.top - top;
}

function Guide({ step }: { step: TourStep }) {
  const goTour = useStore((s) => s.goTour), sessions = useStore((s) => s.sessions), profile = useStore((s) => s.profile)!;
  const ctx = useCtx(), navigate = useNavigate(), { pathname } = useLocation();
  const [found, setFound] = useState<{ el: HTMLElement; box: Box } | null>(null);
  const [height, setHeight] = useState(180), [width, setWidth] = useState(448);
  const card = useRef<HTMLDivElement>(null), ring = useRef<HTMLDivElement>(null);
  const here = pathname === step.route;
  const next = following(step.id);

  // Back button or a stray link: return to where the step happens
  useEffect(() => {
    if (here) return;
    const id = setTimeout(() => navigate(step.route, { replace: true }), 400);
    return () => clearTimeout(id);
  }, [here, step.route, navigate]);

  // Follows the target while it moves, and moves on when it does not turn up. The screen never stays dark without one.
  useEffect(() => {
    setFound(null);
    if (!here) return;
    const start = performance.now();
    let seen = start, last = '', revealed = false;
    const look = () => {
      if (card.current) { setHeight(card.current.offsetHeight); setWidth(card.current.offsetWidth); }
      const el = find(step.target);
      if (!el) {
        if (performance.now() - seen > LOST) goTour(step.missing ?? next);
        return;
      }
      seen = performance.now();
      const box = measure(el), now = JSON.stringify(box);
      // Only once it rests, a sheet is still sliding in at first. Early on, a target that
      // ended up outside the screen is fetched again, later the user may scroll as they like.
      const sliding = el.closest('.sheet')?.getAnimations().some((a) => a.playState !== 'finished');
      const outside = box.top < 0 || box.top + box.height > box.appH;
      if (!sliding && now === last && (!revealed || (outside && performance.now() - start < SETTLE))) { revealed = true; reveal(el); }
      if (now !== last) setFound({ el, box });
      last = now;
    };
    look();
    const id = setInterval(look, 60);
    return () => clearInterval(id);
  }, [step, here, next, goTour]);

  // Only the target and the card can be pressed
  useEffect(() => {
    const lock = (e: MouseEvent) => {
      const at = e.target as Node;
      if (card.current?.contains(at)) return;
      if (step.go === 'tap' && find(step.target)?.contains(at)) {
        setTimeout(() => goTour(next));
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      if (!still()) ring.current?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.08)' }, { transform: 'scale(1)' }], { duration: 320 });
    };
    document.addEventListener('click', lock, true);
    return () => document.removeEventListener('click', lock, true);
  }, [step, next, goTour]);

  const el = found?.el;
  useEffect(() => {
    if (step.go !== 'tap' || !el) return;
    el.setAttribute('aria-describedby', 'buddy-text');
    el.focus({ preventScroll: true });
    return () => el.removeAttribute('aria-describedby');
  }, [el, step]);
  const ready = !!found;
  useEffect(() => { if (step.go === 'next' && ready) card.current?.querySelector<HTMLElement>('.cta')?.focus({ preventScroll: true }); }, [step, ready]);

  const forward = () => {
    // The sheet listens for Escape
    if (step.closes) dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    goTour(next);
  };
  const skip = () => { goTour(null); navigate('/', { replace: true }); };

  const box = found?.box, unit = upcoming(ctx, new Date(), 1)[0]?.unit;
  // Above or below the target, wherever there is more room
  const below = box ? box.appH - (box.top + box.height) >= box.top : true;
  // Never off the screen, „Überspringen“ must stay in reach
  const fit = (v: number) => Math.max(8, Math.min(v, box!.appH - height - 8));
  const upright = !box ? { bottom: 24 } : below ? { top: fit(box.top + box.height + 12) } : { bottom: fit(box.appH - box.top + 12) };
  // With room to the sides the card goes to its target, and next to the upright bar instead of over it
  const rail = document.querySelector<HTMLElement>('.tabs')?.offsetWidth ?? 0;
  const across = (v: number) => Math.max(rail + 32, Math.min(v, box!.appW - width - 20));
  const place = !box || !matchMedia(WIDE).matches ? upright
    : step.target?.startsWith('tab-') ? { left: across(box.left + box.width + 12), top: fit(box.top + (box.height - height) / 2) }
    : { ...upright, left: across(box.left + (box.width - width) / 2) };
  const look: [number, number] = box ? [clamp(((box.left + box.width / 2) / box.appW - 0.2) * 1.6), below ? 0.8 : -0.8] : [0, 0];

  return (
    <>
      {box
        ? <div key={step.route} ref={ring} className="tour-ring" style={{ top: box.top, left: box.left, width: box.width, height: box.height, borderRadius: box.radius }} aria-hidden="true" />
        : <div className="tour-dim" aria-hidden="true" />}
      <BuddyCard step={step.id} text={tourText(step, { hasSessions: sessions.length > 0, round: !!(unit && UNITS[unit].round) })} buddy={buddyOn(profile)} look={look} className="tour-card" style={place} cardRef={card}>
        <button className="plain" onClick={skip}>Überspringen</button>
        <small>{counter(step.id)}</small>
        {step.go === 'next' && <button className="cta" onClick={forward}>Weiter</button>}
      </BuddyCard>
    </>
  );
}

/** The walk through the app. Greeting and farewell stand in the panel of the start screen. */
export default function Tour() {
  const id = useStore((s) => s.tour), ready = useStore((s) => s.profile !== null);
  return ready && id && id !== 'intro' && id !== 'finale' ? <Guide step={stepOf(id)} /> : null;
}
