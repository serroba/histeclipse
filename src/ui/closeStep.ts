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

/**
 * For a scene that fills the screen, called once it is open: every Escape is asked of it as
 * `cancel`, however many it refused before. It goes back a level, or flies out. The browser on its
 * own would close it with a cut after a few.
 */
export function keepAsking(scene: HTMLDialogElement): void {
  if (!('CloseWatcher' in window && 'closedBy' in scene)) return;
  scene.closedBy = 'none';
  let undo = closeStep(ask);
  function ask() {
    undo = closeStep(ask);
    if (scene.dispatchEvent(new Event('cancel', { cancelable: true }))) scene.close();
  }
  function closed() {
    // The event comes late: the scene may be open again.
    if (scene.open) return;
    undo();
    scene.removeEventListener('close', closed);
  }
  scene.addEventListener('close', closed);
}
