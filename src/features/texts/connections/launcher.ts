import { element } from '../../../ui/dom';
import type { Anchor, Passage } from '../../../text/passages';
import type { Workspace } from './workspace';

const key = 'histeclipse.connections.v1';

function lastReading(): string | null {
  try {
    const raw = sessionStorage.getItem(key);
    return raw !== null && raw.length > 0 && raw.length <= 16384 ? raw : null;
  } catch {
    return null;
  }
}

export function launchConnections(
  dialog: HTMLDialogElement,
  base: string,
  back: () => void,
  visit: (a: Anchor) => void,
  passages: () => readonly Passage[],
  query: () => string,
  status: HTMLElement,
): { button: HTMLButtonElement; resume: HTMLButtonElement; enter: (id?: string) => void } {
  let saved = lastReading();
  const button = element(
    'button',
    { type: 'button', class: 'search-anchor search-graph' },
    'Connections',
  );
  const resume = element(
    'button',
    { type: 'button', class: 'search-anchor search-return' },
    'Return to connections',
  );
  resume.hidden = saved === null;
  let workspace: Workspace | undefined;
  let loading = false;
  function remember(raw: string | null) {
    saved = raw;
    resume.hidden = saved === null;
    try {
      if (raw !== null) sessionStorage.setItem(key, raw);
      else sessionStorage.removeItem(key);
    } catch {
      // The live workspace remains available without tab storage.
    }
  }
  function show(app: Workspace, returning: boolean, id?: string) {
    if (!dialog.open) return;
    if (returning && saved !== null) {
      dialog.close();
      if (!app.resume(saved)) {
        back();
        remember(null);
        status.textContent =
          'This reading is no longer available. Choose Connections to start again.';
        button.focus();
      }
      return;
    }
    dialog.close();
    app.open(query(), id);
  }
  function enter(id?: string, returning = false) {
    if (loading || !dialog.open) return;
    if (workspace) {
      show(workspace, returning, id);
      return;
    }
    loading = true;
    button.textContent = 'Opening…';
    void import('./workspace')
      .then((module) => {
        workspace = module.workspace({ base, passages: passages(), back, visit, remember });
        show(workspace, returning, id);
      })
      .catch(() => {
        status.textContent = 'Could not open Connections. Try again.';
        if (!dialog.open) back();
      })
      .finally(() => {
        loading = false;
        button.textContent = 'Connections';
      });
  }
  resume.addEventListener('click', () => {
    enter(undefined, true);
  });
  button.addEventListener('click', () => {
    enter();
  });
  return { button, resume, enter };
}
