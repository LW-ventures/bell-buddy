/** A tablet lying on its side, the same condition as in app.css */
export const WIDE = '(min-width:1000px) and (min-aspect-ratio:11/10),(min-width:900px) and (min-height:600px) and (min-aspect-ratio:11/10)';

interface View { installed: boolean; screen: number; page: number; safeTop: number }

/**
 * An installed iPhone app can end one status bar above the bottom of the screen (WebKit bug 313800).
 * This hits icons added while the page asked for a see-through status bar, iOS keeps that choice until
 * the icon is added again. The home indicator then lies below the page and needs no room inside it.
 * A page that starts below the status bar is just as short, but it reports no inset at the top.
 */
export const isCutShort = (v: View) => v.installed && v.safeTop > 0 && v.screen - v.page >= v.safeTop - 2;

export function watchCutShort() {
  const root = document.documentElement;
  const measure = () => {
    const probe = document.createElement('i');
    probe.style.cssText = 'position:absolute;visibility:hidden;height:env(safe-area-inset-top,0px)';
    root.append(probe);
    const safeTop = probe.offsetHeight;
    probe.remove();
    // Only the iPhone knows navigator.standalone, and it reports the screen's upright size in every direction
    const installed = (navigator as { standalone?: boolean }).standalone === true && innerHeight > innerWidth;
    root.toggleAttribute('data-cut-short', isCutShort({ installed, screen: screen.height, page: innerHeight, safeTop }));
  };
  measure();
  addEventListener('resize', measure);
}

/** Phones stay upright, their screen is too low for the training otherwise. Tablets may turn. */
export const allowedTurn = (width: number, height: number) => (Math.min(width, height) >= 600 ? 'any' : 'portrait');

/**
 * Sets the allowed directions of the installed app. Tablets need the explicit "any": Android bakes the
 * manifest into the app when it is installed, and older installs still carry the upright lock from there.
 */
export function watchTurn() {
  const turn = screen.orientation as ScreenOrientation & { lock?: (to: string) => Promise<void> };
  // Only installed apps may do this, everywhere else it is refused, as it is while the page is hidden
  const apply = () => { if (!document.hidden) turn?.lock?.(allowedTurn(screen.width, screen.height)).catch(() => {}); };
  apply();
  document.addEventListener('visibilitychange', apply);
}
