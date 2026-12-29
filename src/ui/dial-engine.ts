/**
 * Number dial: swipe sideways, the value in the middle stands alone and large, strokes run past on both sides.
 * Touch uses the browser's own scrolling with scroll snap, so momentum feels like the rest of the phone.
 * Taken over from design/motion/dial.js, everything is set on the elements directly.
 */
export interface DialOptions {
  values: number[];
  value: number;
  label: string;
  text?: (v: number) => string;
  say?: (v: number) => string;
  warm?: (v: number) => boolean;
  onChange?: (v: number) => void;
}

const ease = (x: number) => x * x * (3 - 2 * x);

export const nearestIndex = (values: number[], v: number) => values.reduce((best, x, i) => (Math.abs(x - v) < Math.abs(values[best] - v) ? i : best), 0);

export function createDial(host: HTMLElement, { values, value, label, text = String, say = text, warm = () => false, onChange }: DialOptions) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  host.innerHTML = `<b class="now" aria-hidden="true"></b><div class="track" role="slider" tabindex="0" aria-valuemin="${values[0]}" aria-valuemax="${values[values.length - 1]}">${values.map((v) => `<span class="v${warm(v) ? ' warm' : ''}"><i></i></span>`).join('')}</div>
    <button type="button" class="step">−</button><button type="button" class="step">+</button>`;
  const now = host.querySelector<HTMLElement>('.now')!, track = host.querySelector<HTMLElement>('.track')!;
  const items = [...track.children] as HTMLElement[], [less, more] = host.querySelectorAll<HTMLButtonElement>('.step');
  track.setAttribute('aria-label', label);
  less.setAttribute('aria-label', `${label}: weniger`);
  more.setAttribute('aria-label', `${label}: mehr`);
  let at = -1, goal: number | null = null, frame = 0;
  const pitch = () => items[0].getBoundingClientRect().width;

  // Strokes make room for the number, the chosen one disappears behind it. All of it follows the finger directly.
  const draw = () => {
    const size = pitch(), x = size ? track.scrollLeft / size : at, mid = Math.max(0, Math.min(items.length - 1, Math.round(x)));
    const span = size ? Math.ceil(track.clientWidth / size / 2) + 1 : 1;
    for (let i = Math.max(0, mid - span); i <= Math.min(items.length - 1, mid + span); i++) {
      const d = i - x, out = ease(Math.min(1, Math.abs(d))), line = items[i].firstChild as HTMLElement;
      line.style.transform = `translateX(calc(${(Math.sign(d) * out).toFixed(3)} * var(--room)))`;
      line.style.opacity = out.toFixed(3);
    }
    // While gliding after a button the number already shows what counts
    const shown = text(values[goal ?? mid]);
    if (now.textContent !== shown) now.textContent = shown;
    // The number leans along with the finger and springs over with the next value
    now.style.transform = calm.matches ? '' : `translate(calc(-50% + ${Math.max(-0.5, Math.min(0.5, mid - x)).toFixed(3)} * .75rem), -50%)`;
    return mid;
  };
  const choose = (i: number) => {
    if (i === at) return;
    at = i;
    track.setAttribute('aria-valuenow', String(values[i])); track.setAttribute('aria-valuetext', say(values[i]));
    less.disabled = i === 0; more.disabled = i === items.length - 1;
    onChange?.(values[i]);
  };
  // Own glide instead of behavior: 'smooth', which falls behind when it is restarted quickly
  const stop = () => { cancelAnimationFrame(frame); goal = null; track.style.scrollSnapType = ''; draw(); };
  // Buttons and keys: the value counts at once, the dial glides after it
  const go = (to: number) => {
    const i = Math.max(0, Math.min(items.length - 1, to));
    choose(i);
    const idle = goal === null;
    goal = i;
    draw();
    if (calm.matches) { track.scrollLeft = i * pitch(); return stop(); }
    if (!idle) return;
    track.style.scrollSnapType = 'none';
    let then = performance.now(), x = track.scrollLeft;
    frame = requestAnimationFrame(function glide(time) {
      const end = goal! * pitch();
      x += (end - x) * (1 - Math.exp(-(time - then) / 55)); then = time;
      if (Math.abs(end - x) < 0.6) { track.scrollLeft = end; return stop(); }
      track.scrollLeft = x; frame = requestAnimationFrame(glide);
    });
  };
  track.addEventListener('scroll', () => {
    const i = draw();
    if (goal === null && i !== at) { choose(i); navigator.vibrate?.(4); }
  }, { passive: true });
  const interrupt = () => { if (goal !== null) stop(); };
  track.addEventListener('touchstart', interrupt, { passive: true });
  track.addEventListener('wheel', interrupt, { passive: true });
  const STEPS: Record<string, number> = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 5, PageDown: -5, Home: -1e3, End: 1e3 };
  track.addEventListener('keydown', (e) => {
    const by = STEPS[e.key];
    if (by) { e.preventDefault(); go(at + by); }
  });
  less.addEventListener('click', () => go(at - 1)); more.addEventListener('click', () => go(at + 1));

  // A mouse cannot swipe: drag, and let go with momentum. A tap beside the number moves by the strokes up to there.
  let from: { x: number; left: number; moved: boolean } | null = null, trail: [number, number][] = [], dragged = false;
  track.addEventListener('pointerdown', (e) => {
    dragged = false;
    if (e.pointerType !== 'mouse' || e.button) return;
    interrupt();
    from = { x: e.clientX, left: track.scrollLeft, moved: false }; trail = [[e.timeStamp, e.clientX]];
    track.setPointerCapture(e.pointerId);
  });
  track.addEventListener('pointermove', (e) => {
    if (!from) return;
    if (Math.abs(e.clientX - from.x) > 4 && !from.moved) { from.moved = true; track.style.scrollSnapType = 'none'; }
    if (from.moved) track.scrollLeft = from.left + from.x - e.clientX;
    trail = [...trail.filter(([t]) => e.timeStamp - t < 90), [e.timeStamp, e.clientX]];
  });
  const drop = (e: PointerEvent) => {
    if (!from) return;
    const { moved } = from, [t, x] = trail[0], speed = e.timeStamp - t < 120 ? (x - e.clientX) / Math.max(8, e.timeStamp - t) : 0;
    dragged = moved; from = null;
    if (moved) go(Math.round((track.scrollLeft + Math.max(-3, Math.min(3, speed)) * 260) / pitch())); // 260 ms worth of run-out
  };
  track.addEventListener('pointerup', drop); track.addEventListener('pointercancel', drop);
  track.addEventListener('click', (e) => {
    if (dragged) return;
    const box = track.getBoundingClientRect(), side = e.clientX - box.left - box.width / 2, free = Math.abs(side) - now.offsetWidth / 2;
    if (free > 0) go(at + Math.sign(side) * Math.max(1, Math.round(free / pitch())));
  });

  const sizes = new ResizeObserver(() => { if (pitch()) { track.scrollLeft = at * pitch(); draw(); } });
  const first = nearestIndex(values, value);
  at = -1;
  // The starting value is not a change
  const tell = onChange;
  onChange = undefined; choose(first); onChange = tell;
  track.scrollLeft = first * pitch(); draw();
  sizes.observe(track);

  return {
    set: (v: number) => { const i = nearestIndex(values, v); if (i !== at) go(i); },
    destroy: () => { cancelAnimationFrame(frame); sizes.disconnect(); host.innerHTML = ''; },
  };
}
