/**
 * Number dial: swipe through the values, the one in the middle is chosen and large.
 * Touch uses the browser's own scrolling with scroll snap, so momentum feels like the rest of the phone.
 * dial(host, { values, value, text, label, warm, onChange }) returns { set(value) }.
 */
const ease = (x) => x * x * (3 - 2 * x);

export function dial(host, { values, value, text = String, say = text, label, warm = () => false, onChange }) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  host.classList.add('dial');
  host.innerHTML = `<div class="track" role="slider" tabindex="0" aria-label="${label}" aria-valuemin="0" aria-valuemax="${values.length - 1}">${values.map((v) => `<span class="v${warm(v) ? ' warm' : ''}"><b>${text(v)}</b><i></i></span>`).join('')}</div><i class="needle"></i>
    <button class="step" aria-label="${label}: weniger">−</button><button class="step" aria-label="${label}: mehr">+</button>`;
  const track = host.querySelector('.track'), items = [...track.children], [less, more] = host.querySelectorAll('.step');
  let at = values.indexOf(value), goal = null, shown = [], frame = 0;
  const pitch = () => items[0].getBoundingClientRect().width;

  // Size and position follow the finger directly. Only the few numbers near the middle are touched.
  const draw = () => {
    const x = track.scrollLeft / pitch(), mid = Math.round(x), next = [];
    for (let i = Math.max(0, mid - 5); i <= Math.min(items.length - 1, mid + 5); i++) {
      const d = i - x, near = ease(Math.max(0, 1 - Math.abs(d))), b = items[i].firstChild;
      // Neighbours make room for the large number
      b.style.transform = `translate(calc(-50% + ${(Math.sign(d) * ease(Math.min(1, Math.abs(d)))).toFixed(3)} * var(--room)), -50%) scale(calc(var(--least) + (1 - var(--least)) * ${near.toFixed(3)}))`;
      b.style.opacity = Math.max(0, 0.72 + 0.28 * near - 0.16 * Math.max(0, Math.abs(d) - 1)).toFixed(3);
      b.style.visibility = 'visible';
      next.push(b);
    }
    for (const b of shown) if (!next.includes(b)) b.style.visibility = 'hidden';
    shown = next;
    return Math.max(0, Math.min(items.length - 1, mid));
  };
  const choose = (i) => {
    if (i === at) return;
    at = i;
    track.setAttribute('aria-valuenow', i); track.setAttribute('aria-valuetext', say(values[i]));
    less.disabled = i === 0; more.disabled = i === items.length - 1;
    onChange?.(values[i]);
  };
  // Buttons and keys: the value counts at once, the dial glides after it
  const go = (i, smooth = true) => {
    i = Math.max(0, Math.min(items.length - 1, i));
    choose(i);
    const idle = goal === null;
    goal = i;
    if (!smooth || calm.matches) { track.scrollLeft = i * pitch(); return stop(); }
    if (idle) { track.style.scrollSnapType = 'none'; let then = performance.now(), x = track.scrollLeft; frame = requestAnimationFrame(function glide(now) {
      const to = goal * pitch();
      x += (to - x) * (1 - Math.exp(-(now - then) / 55)); then = now;
      if (Math.abs(to - x) < 0.6) { track.scrollLeft = to; return stop(); }
      track.scrollLeft = x; frame = requestAnimationFrame(glide);
    }); }
  };
  // Own glide instead of behavior: 'smooth', which falls behind when it is restarted quickly
  const stop = () => { cancelAnimationFrame(frame); goal = null; track.style.scrollSnapType = ''; draw(); };
  track.addEventListener('scroll', () => {
    const i = draw();
    if (goal === null && i !== at) { choose(i); navigator.vibrate?.(4); }
  }, { passive: true });
  for (const type of ['touchstart', 'wheel']) track.addEventListener(type, () => goal !== null && stop(), { passive: true });
  track.addEventListener('keydown', (e) => {
    const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 5, PageDown: -5, Home: -1e3, End: 1e3 }[e.key];
    if (by) { e.preventDefault(); go(at + by); }
  });
  less.addEventListener('click', () => go(at - 1)); more.addEventListener('click', () => go(at + 1));

  // A mouse cannot swipe: drag, and let go with momentum. A plain click picks the number under it.
  let from = null, trail = [], dragged = false;
  track.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' || e.button) return; if (goal !== null) stop(); from = { x: e.clientX, left: track.scrollLeft, moved: false }; trail = [[e.timeStamp, e.clientX]]; track.setPointerCapture(e.pointerId); });
  track.addEventListener('pointermove', (e) => {
    if (!from) return;
    if (Math.abs(e.clientX - from.x) > 4 && !from.moved) { from.moved = true; track.style.scrollSnapType = 'none'; }
    if (from.moved) track.scrollLeft = from.left + from.x - e.clientX;
    trail = [...trail.filter(([t]) => e.timeStamp - t < 90), [e.timeStamp, e.clientX]];
  });
  const drop = (e) => {
    if (!from) return;
    const { moved } = from; dragged = moved; const [t, x] = trail[0], speed = e.timeStamp - t < 120 ? (x - e.clientX) / Math.max(8, e.timeStamp - t) : 0;
    from = null;
    if (moved) go(Math.round((track.scrollLeft + Math.max(-3, Math.min(3, speed)) * 260) / pitch())); // 260 ms worth of run-out
  };
  track.addEventListener('pointerup', drop); track.addEventListener('pointercancel', drop);
  track.addEventListener('click', (e) => {
    if (dragged) return;
    const off = (b) => { const r = b.getBoundingClientRect(); return Math.abs(e.clientX - r.left - r.width / 2); };
    go(items.indexOf([...shown].sort((a, b) => off(a) - off(b))[0].parentNode));
  });

  new ResizeObserver(() => { track.scrollLeft = at * pitch(); draw(); }).observe(track);
  const first = at; at = -1; choose(first);
  return { set: (v) => go(values.indexOf(v)) };
}
