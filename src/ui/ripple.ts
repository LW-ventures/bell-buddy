/** Warmth spreads from the finger over the main button. One listener for all of them. */
export function listenForRipples() {
  const spread = (e: PointerEvent) => {
    const button = (e.target as Element).closest?.<HTMLButtonElement>('.cta');
    if (!button || button.disabled || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const box = button.getBoundingClientRect(), spot = document.createElement('i');
    spot.className = 'spot';
    spot.setAttribute('aria-hidden', 'true');
    spot.style.left = `${e.clientX - box.left}px`;
    spot.style.top = `${e.clientY - box.top}px`;
    spot.onanimationend = () => spot.remove();
    button.append(spot);
  };
  document.addEventListener('pointerdown', spread, { passive: true });
  return () => document.removeEventListener('pointerdown', spread);
}
