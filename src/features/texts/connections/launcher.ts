import { element } from '../../../ui/dom';
import type { Anchor, Passage } from '../../../text/passages';
import type { Workspace } from './workspace';

export function launchConnections(
  dialog: HTMLDialogElement,
  base: string,
  back: () => void,
  visit: (a: Anchor) => void,
  passages: () => readonly Passage[],
  query: () => string,
  status: HTMLElement,
): { button: HTMLButtonElement; resume: HTMLButtonElement; enter: (id?: string) => void } {
  const button = element(
    'button',
    { type: 'button', class: 'search-anchor search-graph' },
    'Connections',
  );
  const resume = element(
    'button',
    { type: 'button', class: 'search-anchor search-return', hidden: '' },
    'Return to connections',
  );
  let workspace: Workspace | undefined;
  let loading = false;
  function enter(id?: string) {
    if (loading || !dialog.open) return;
    if (workspace) {
      dialog.close();
      workspace.open(query(), id);
      return;
    }
    loading = true;
    button.textContent = 'Opening…';
    void import('./workspace')
      .then((module) => {
        workspace = module.workspace({
          base,
          passages: passages(),
          back,
          visit(anchor) {
            resume.hidden = false;
            visit(anchor);
          },
        });
        if (dialog.open) {
          dialog.close();
          workspace.open(query(), id);
        }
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
    dialog.close();
    workspace?.resume();
  });
  button.addEventListener('click', () => {
    enter();
  });
  return { button, resume, enter };
}
