/**
 * Back goes one step at a time through the universe's story. What is opened in its corner has an
 * entry of its own in the page's history, and a place gone to from the story leads back into it,
 * at the moment it was left.
 */

import type { Reading } from './journeyCorner';

/** A moment of the story, and what was open in its corner. */
export interface Place {
  readonly t: number;
  readonly reading: Reading | null;
}

interface Kept extends Place {
  /** The visit to the story it is of: one since ended is not gone back into. */
  readonly visit: number;
}

function stateNow(): Record<string, unknown> | null {
  return history.state as Record<string, unknown> | null;
}

export interface Places {
  begin(): void;
  end(): void;
  /** Something was opened at `place`. */
  opened(place: Place): void;
  /** What was open was put away. */
  put(): void;
  /** The reader goes elsewhere from `place`. */
  left(place: Place): void;
}

export function storyPlaces(restore: (place: Place) => void, leave: () => void): Places {
  let visit: number | null = null;
  let listening = false;
  // A step back that was asked for and has not landed: the browser takes its time over it.
  let returning = false;
  let next: Place | null = null;

  function mine(): Kept | null {
    const kept = stateNow()?.['universeStory'] as Kept | undefined;
    return kept?.visit === visit ? kept : null;
  }
  function marked(place: Place): Record<string, unknown> {
    return { ...stateNow(), universeStory: { ...place, visit } };
  }
  function write(place: Place): void {
    history.replaceState(marked(place), '');
  }
  function push(place: Place): void {
    write({ ...place, reading: null });
    history.pushState(marked(place), '');
  }
  /** Whether it was the story's own step back. What was opened since has its entry now. */
  function landed(): boolean {
    if (!returning) return false;
    returning = false;
    if (next !== null && visit !== null) push(next);
    next = null;
    return true;
  }
  function listen(): void {
    if (listening) return;
    listening = true;
    // After the page's own listener, which puts the view back (`shell/history.ts`).
    window.addEventListener('popstate', () => {
      if (landed()) return;
      const place = mine();
      if (place === null) leave();
      else restore(place);
    });
  }

  return {
    begin() {
      listen();
      visit = performance.timeOrigin + performance.now();
    },
    end() {
      visit = null;
    },
    opened(place) {
      if (returning) next = place;
      else if ((mine()?.reading ?? null) === null) push(place);
      else write(place);
    },
    put() {
      next = null;
      if (returning || (mine()?.reading ?? null) === null) return;
      returning = true;
      history.back();
    },
    left: write,
  };
}
