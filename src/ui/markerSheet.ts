import { element } from './dom';
import { mobileSheet, responsiveSheet } from './mobileSheet';

/** A modal explorer makes everything outside it inert. Lend it the same card until close. */
function insideExplorer(dialog: HTMLDialogElement, explorer: HTMLDialogElement) {
  const home = document.createComment('marker card');
  dialog.before(home);
  explorer.append(dialog);
  const close = () => {
    dialog.close();
  };
  explorer.addEventListener('close', close);
  dialog.addEventListener(
    'close',
    () => {
      explorer.removeEventListener('close', close);
      home.replaceWith(dialog);
    },
    { once: true },
  );
}

export function openMarker(dialog: HTMLDialogElement): void {
  const explorer = document.querySelector<HTMLDialogElement>('.atlas-sheet[open]');
  if (
    !dialog.hasAttribute('data-position') ||
    (!explorer && document.querySelector('dialog[open]'))
  ) {
    dialog.showModal();
    return;
  }
  if (explorer) insideExplorer(dialog, explorer);
  dialog.setAttribute('closedby', 'closerequest');
  dialog.show();
}

export function fossilReader(
  dialog: HTMLDialogElement,
  body: HTMLElement,
  header: HTMLElement,
  close: HTMLElement,
  hold?: () => (() => void) | undefined,
): (age: string | undefined, another: boolean, hasRelated: boolean, changed: boolean) => void {
  const date = element('small', { class: 'fossil-age' });
  const expand = element('button', { type: 'button', 'aria-controls': 'fossil-reading' });
  const related = element('button', { type: 'button' }, 'Related');
  related.addEventListener('click', () => {
    body.querySelector<HTMLButtonElement>('.marker-card-related button')?.focus();
  });
  const resume = element('button', { type: 'button' }, 'Resume');
  const footer = element(
    'footer',
    { class: 'fossil-actions', hidden: '' },
    expand,
    related,
    resume,
  );
  header.prepend(date);
  body.after(footer);
  body.id = 'fossil-reading';
  function set(open: boolean): void {
    dialog.classList.toggle('is-expanded', open);
    expand.setAttribute('aria-expanded', String(open));
    expand.textContent = open ? 'Collapse' : 'Expand evidence';
  }
  let sheet: ReturnType<typeof mobileSheet> | undefined;
  responsiveSheet((mobile) => {
    if (mobile)
      sheet = mobileSheet({
        root: dialog,
        body,
        clock: false,
        initial: dialog.classList.contains('is-expanded') ? 'full' : 'half',
        card: { header, close, expanded: set },
      });
    return () => {
      sheet?.dispose();
      sheet = undefined;
    };
  });
  function expandTo(full: boolean) {
    if (sheet) sheet.show(full ? 'full' : 'half');
    else set(full);
  }
  expand.addEventListener('click', () => {
    expandTo(!dialog.classList.contains('is-expanded'));
  });
  let playOn: (() => void) | undefined;
  resume.addEventListener('click', () => {
    const play = playOn;
    playOn = undefined;
    dialog.close();
    play?.();
  });
  return (age: string | undefined, another: boolean, hasRelated: boolean, changed: boolean) => {
    related.hidden = !hasRelated;
    const reading = age !== undefined;
    // A picture can refresh the same card. Never lend playback to another find or Back.
    if (!reading) playOn = undefined;
    else if (!dialog.open || changed) playOn = hold?.();
    if (another || !dialog.open || reading !== dialog.classList.contains('is-fossil'))
      expandTo(false);
    dialog.classList.toggle('is-fossil', reading);
    footer.hidden = !reading;
    date.hidden = !reading;
    date.textContent = age ?? '';
  };
}
