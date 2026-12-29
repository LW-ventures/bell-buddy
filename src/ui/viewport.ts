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
