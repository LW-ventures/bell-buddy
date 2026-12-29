// Sound and wake lock: both only work after a tap and are allowed to fail silently.
import { useEffect, useState } from 'react';

let audio: AudioContext | null = null;

export function unlockSound() {
  try { audio ??= new AudioContext(); void audio.resume(); } catch { /* no sound on this device */ }
}

export function beep() {
  if (!audio) return;
  const t = audio.currentTime;
  for (const [delay, freq] of [[0, 660], [0.18, 880]]) {
    const osc = audio.createOscillator(), gain = audio.createGain();
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, t + delay);
    gain.gain.exponentialRampToValueAtTime(0.35, t + delay + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + delay + 0.16);
    osc.connect(gain).connect(audio.destination);
    osc.start(t + delay);
    osc.stop(t + delay + 0.18);
  }
}

export function useWakeLock() {
  useEffect(() => {
    if (!('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | null = null, gone = false;
    const request = () => {
      if (document.visibilityState !== 'visible') return;
      navigator.wakeLock.request('screen').then((l) => { if (gone) void l.release(); else lock = l; }).catch(() => {});
    };
    request();
    document.addEventListener('visibilitychange', request);
    return () => { gone = true; document.removeEventListener('visibilitychange', request); void lock?.release(); };
  }, []);
}

/** How much the on-screen keyboard covers at the bottom. The iPhone does not shrink the page for it. */
export function useKeyboardInset(active: boolean) {
  const [inset, setInset] = useState(0);
  useEffect(() => {
    const view = window.visualViewport;
    if (!active || !view) return;
    const measure = () => setInset(Math.max(0, Math.round(window.innerHeight - view.height - view.offsetTop)));
    measure();
    view.addEventListener('resize', measure);
    view.addEventListener('scroll', measure);
    return () => { view.removeEventListener('resize', measure); view.removeEventListener('scroll', measure); setInset(0); };
  }, [active]);
  return inset;
}
