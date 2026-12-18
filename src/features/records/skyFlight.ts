// Let the same patch of sky grow into the viewer and shrink back into its pane.
export function skyFlight(change: () => void): void {
  if (
    typeof document.startViewTransition !== 'function' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    change();
    return;
  }
  const root = document.documentElement;
  root.classList.add('changing-night');
  const transition = document.startViewTransition(() => {
    change();
    // Give the destination canvas a frame to resize before the second snapshot.
    return new Promise<void>((resolve) => {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          resolve();
        });
      });
    });
  });
  void transition.finished.finally(() => {
    root.classList.remove('changing-night');
  });
}
