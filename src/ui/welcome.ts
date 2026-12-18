/**
 * One line for a first visit: what the site is and where to start, Explore (#724). It goes, and is remembered
 * in this browser, once closed, followed, or once the visitor has found their own way in;
 * without storage (private windows) it simply shows on bare visits.
 */

import { element } from './dom';
import './welcome.css';

const KEY = 'histeclipse.welcomed';

function welcomedBefore(storage: Storage | null): boolean {
  try {
    return storage?.getItem(KEY) === 'yes';
  } catch {
    return false;
  }
}

function remember(storage: Storage | null): void {
  try {
    storage?.setItem(KEY, 'yes');
  } catch {
    // Storage blocked: the welcome shows again next time, which is harmless.
  }
}

function localStorageOrNull(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export interface Welcome {
  readonly root: HTMLElement;
  /** Retire it for good, as when the visitor picks something on their own. */
  dismiss(): void;
}

/** First discoveries and the wider catalogue. */
export interface WelcomeWays {
  readonly birds: () => void;
  readonly eclipse: () => void;
  readonly explore: () => void;
}

/**
 * The welcome line, hidden unless this is a bare visit (`firstVisit`) never welcomed before.
 */
export function createWelcome(
  firstVisit: boolean,
  ways: WelcomeWays,
  storage: Storage | null = localStorageOrNull(),
): Welcome {
  // What it is, in words a newcomer has: few know Thales; the name is kept for those who do.
  const eclipse = element(
    'button',
    {
      type: 'button',
      class: 'welcome-start',
      title: 'The eclipse of Thales, 28 May 585 BCE, said to have stopped a battle',
    },
    'See a 2,600-year-old eclipse',
  );
  const bird = element(
    'button',
    { type: 'button', class: 'welcome-bird' },
    'Is a chicken a dinosaur? →',
  );
  bird.addEventListener('click', () => {
    dismiss();
    ways.birds();
  });
  const tour = element('button', { type: 'button', class: 'welcome-tour' }, 'Tour the controls');
  const start = element('button', { type: 'button', class: 'welcome-start' }, 'Start exploring');
  const close = element(
    'button',
    { type: 'button', class: 'welcome-close', 'aria-label': 'Close the welcome' },
    '×',
  );
  const root = element(
    'p',
    { class: 'welcome', 'data-testid': 'welcome' },
    bird,
    eclipse,
    ' ',
    start,
    tour,
    close,
  );
  root.hidden = !firstVisit || welcomedBefore(storage);
  const dismiss = (): void => {
    if (root.hidden === true) return;
    root.hidden = true;
    remember(storage);
  };
  eclipse.addEventListener('click', () => {
    dismiss();
    ways.eclipse();
  });
  start.addEventListener('click', () => {
    dismiss();
    ways.explore();
  });
  close.addEventListener('click', dismiss);
  return { root, dismiss };
}
