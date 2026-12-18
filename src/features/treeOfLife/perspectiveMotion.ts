/** Wait for a painted destination, bounded so a slow grid never locks navigation. */
function destination(life: boolean): Promise<void> {
  return new Promise((resolve) => {
    const observer = new MutationObserver(check);
    const timeout = window.setTimeout(finish, 550);
    function finish() {
      observer.disconnect();
      clearTimeout(timeout);
      resolve();
    }
    function check() {
      const sheet = document.querySelector('.lineages-sheet:not([hidden])');
      if (
        life
          ? Boolean(
              sheet?.querySelector('.lineages-map.is-globe[data-terrain-ma]:not([aria-busy])'),
            )
          : !sheet
      )
        finish();
    }
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['hidden', 'data-terrain-ma', 'aria-busy', 'class'],
    });
    check();
  });
}

export function crossPerspective(life: boolean, change: () => void): void {
  if (
    typeof document.startViewTransition !== 'function' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    change();
    return;
  }
  const root = document.documentElement;
  root.classList.add('changing-perspective');
  const transition = document.startViewTransition(() => {
    change();
    return destination(life);
  });
  void transition.finished.finally(() => {
    root.classList.remove('changing-perspective');
  });
}
