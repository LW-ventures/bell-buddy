import { useSyncExternalStore } from 'react';

// Chrome hands out its install dialog through this event, Safari has none
type InstallEvent = Event & { prompt(): Promise<void> };
let offer: InstallEvent | null = null;
const listeners = new Set<() => void>();
const change = (next: InstallEvent | null) => { offer = next; listeners.forEach((l) => l()); };

addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); change(e as InstallEvent); });
addEventListener('appinstalled', () => change(null));

export const isInstalled = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;

/** A function that opens the install dialog, if the browser offers one. */
export function useInstall() {
  const current = useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => offer);
  return current && (async () => { change(null); await current.prompt(); });
}
