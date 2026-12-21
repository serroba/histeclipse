/** A one-time invitation. A shared view always opens straight on the globe. */
import { uiIcon } from './icons';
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
  readonly dismiss: () => void;
}

export const WELCOME_LEAD = 'Explore 4.6 billion years of Earth and sky.';

export function createWelcome(
  firstVisit: boolean,
  explore: HTMLElement,
  storage: Storage | null = localStorageOrNull(),
): Welcome {
  const start = element(
    'button',
    { type: 'button', class: 'welcome-link', 'aria-haspopup': 'dialog' },
    uiIcon('explore'),
    'Browse questions',
  );
  const tour = element(
    'button',
    { type: 'button', class: 'welcome-tour' },
    uiIcon('tour'),
    'Tour the controls',
  );
  const close = element(
    'button',
    { type: 'button', class: 'welcome-close', 'aria-label': 'Close the welcome' },
    '×',
  );
  const root = element(
    'div',
    { class: 'welcome', 'data-testid': 'welcome', role: 'group', 'aria-label': 'Welcome' },
    element('p', { class: 'welcome-lead' }, WELCOME_LEAD),
    element('div', { class: 'welcome-more' }, start, tour),
    close,
  );
  root.hidden = !firstVisit || welcomedBefore(storage);
  function dismiss(): void {
    if (root.hidden === true) return;
    root.hidden = true;
    remember(storage);
  }
  start.addEventListener('click', () => {
    dismiss();
    explore.click();
  });
  close.addEventListener('click', () => {
    dismiss();
    explore.focus();
  });
  return { root, dismiss };
}
