/**
 * Escape, and a phone's Back, close the last thing opened. A browser lets a dialog refuse them only
 * a few times, and then closes it: what is opened in the dialog needs a step of its own, which
 * there is nothing to refuse. Browsers without `CloseWatcher` ask the dialog every time.
 */

/** The part of the browser's own `CloseWatcher` used here: TypeScript does not know it yet. */
interface Watcher {
  onclose: (() => void) | null;
  destroy(): void;
}

/** Calls `close` when the browser closes this step. Returns what takes the step away unasked. */
export function closeStep(close: () => void): () => void {
  const { CloseWatcher } = window as Window & { CloseWatcher?: new () => Watcher };
  if (!CloseWatcher) return () => undefined;
  const watcher = new CloseWatcher();
  watcher.onclose = close;
  return () => {
    watcher.onclose = null;
    watcher.destroy();
  };
}
