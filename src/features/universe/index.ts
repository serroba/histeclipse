import type * as Survey from './survey';
import { element } from '../../ui/dom';
import { retryingFetch, type Fetch } from '../../util/fetchJson';
import './universe.css';

/** Keep a way back to Explore even if the viewer or its catalogue fails to load. */
export function openDistantGalaxies(fetchJson: Fetch = retryingFetch(fetch)): void {
  const title = 'Distant galaxies';
  const dialog = element('dialog', { class: 'distant-galaxies', 'aria-label': title });
  const close = element('button', { type: 'button' }, 'Close');
  const retry = element('button', { type: 'button' }, 'Try again');
  const content = element('div');
  const status = element('p', { role: 'status' }, 'Loading galaxies…');
  async function load(): Promise<void> {
    content.replaceChildren(status);
    try {
      const { galaxyBrowser } = await import('./body');
      if (!dialog.isConnected) return;
      const browser = await galaxyBrowser(fetchJson);
      if (dialog.open) content.replaceChildren(browser);
    } catch {
      if (!dialog.open) return;
      content.replaceChildren(
        element('p', { role: 'alert' }, 'The galaxy catalogue is unavailable.'),
        retry,
      );
    }
  }
  close.addEventListener('click', () => {
    dialog.close();
  });
  retry.addEventListener('click', () => {
    close.focus();
    void load();
  });
  dialog.addEventListener('keydown', (event) => {
    event.stopPropagation();
  });
  dialog.addEventListener(
    'close',
    () => {
      dialog.remove();
    },
    { once: true },
  );
  dialog.append(element('header', {}, element('h2', {}, title), close), content);
  document.body.append(dialog);
  dialog.showModal();
  void load();
}

export { mountCosmos } from './views';

/** Survey code and catalogue are needed only beyond nearby groups. */
export function surveyModule(): Promise<typeof Survey> {
  return import('./survey');
}
