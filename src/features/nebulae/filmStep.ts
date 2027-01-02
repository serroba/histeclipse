/**
 * Back, and Escape, put the film away before anything else: the nebula is where it was left. The
 * film has an entry of its own in the page's history, and closing it takes that entry back.
 */

import { closeStep } from '../../ui/closeStep';

export interface FilmStep {
  /** A film was opened. */
  opened(): void;
  /** It was put away, by whatever means. */
  put(): void;
  /** The nebulae were left. */
  end(): void;
}

export function filmStep(close: () => void): FilmStep {
  let open = false;
  let undo: (() => void) | undefined;
  // A step back that was asked for and has not landed: the browser takes its time over it.
  let returning = false;
  const listening = new AbortController();

  function push(): void {
    history.pushState({ ...(history.state as object | null), hubbleFilm: true }, '');
  }
  window.addEventListener(
    'popstate',
    () => {
      if (returning) {
        returning = false;
        if (open) push();
      } else if (open) {
        // The entry is gone already.
        returning = true;
        close();
        returning = false;
      }
    },
    { signal: listening.signal },
  );
  return {
    opened() {
      open = true;
      undo = closeStep(close);
      if (!returning) push();
    },
    put() {
      if (!open) return;
      open = false;
      undo?.();
      if (returning) return;
      returning = true;
      history.back();
    },
    end() {
      listening.abort();
    },
  };
}
