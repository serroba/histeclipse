/**
 * A first visit's welcome (#724, #1917): a line on what the site is, four ways in across its
 * range, and Explore and the tour as quieter links. While it shows, the header keeps to the
 * name, the date and the tools (welcome.css), so the globe is the largest thing on the page.
 * It goes, and is remembered in this browser, once closed, followed, or once the visitor has
 * found their own way in; without storage (private windows) it simply shows on bare visits.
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

/** Four ways in across the site's range (#1917), and the wider catalogue. */
export interface WelcomeWays {
  readonly birds: () => void;
  readonly eclipse: () => void;
  readonly dinosaurs: () => void;
  readonly cosmos: () => void;
  readonly explore: () => void;
}

/** What the site is, in a newcomer's words. */
export const WELCOME_LEAD =
  'Earth and sky through 4.6 billion years: eclipses, climate, life and the cosmos.';

/**
 * The welcome line, hidden unless this is a bare visit (`firstVisit`) never welcomed before.
 */
export function createWelcome(
  firstVisit: boolean,
  ways: WelcomeWays,
  storage: Storage | null = localStorageOrNull(),
): Welcome {
  const way = (label: string, go: () => void, title?: string): HTMLButtonElement => {
    const button = element(
      'button',
      { type: 'button', class: 'welcome-way', ...(title === undefined ? {} : { title }) },
      label,
    );
    button.addEventListener('click', () => {
      dismiss();
      go();
    });
    return button;
  };
  const tour = element('button', { type: 'button', class: 'welcome-tour' }, 'Tour the controls');
  const start = element('button', { type: 'button', class: 'welcome-link' }, 'Start exploring');
  start.addEventListener('click', () => {
    dismiss();
    ways.explore();
  });
  const close = element(
    'button',
    { type: 'button', class: 'welcome-close', 'aria-label': 'Close the welcome' },
    '×',
  );
  close.addEventListener('click', () => {
    dismiss();
  });
  const root = element(
    'div',
    { class: 'welcome', 'data-testid': 'welcome', role: 'group', 'aria-label': 'Welcome' },
    element('p', { class: 'welcome-lead' }, WELCOME_LEAD),
    element(
      'div',
      { class: 'welcome-ways' },
      way('Is a chicken a dinosaur?', ways.birds),
      // Few know Thales: the name is kept for those who do.
      way(
        'See a 2,600-year-old eclipse',
        ways.eclipse,
        'The eclipse of Thales, 28 May 585 BCE, said to have stopped a battle',
      ),
      way('The day the dinosaurs died', ways.dinosaurs),
      way('Fly out to the cosmic web', ways.cosmos),
    ),
    element('p', { class: 'welcome-more' }, start, tour),
    close,
  );
  root.hidden = !firstVisit || welcomedBefore(storage);
  const dismiss = (): void => {
    if (root.hidden === true) return;
    root.hidden = true;
    remember(storage);
  };
  return { root, dismiss };
}
