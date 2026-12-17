import { element } from '../../ui/dom';
import { copyFrom } from '../../ui/whySources';
import './guide.css';

export interface Chapter {
  readonly slug: string;
  readonly title: string;
  readonly next: string;
  content(): HTMLElement;
}

export interface Guide {
  readonly dialog: HTMLDialogElement;
  readonly open: () => void;
  followLink(): void;
}

export function action(label: string, run: () => void): HTMLButtonElement {
  const button = element('button', { type: 'button' }, label);
  button.addEventListener('click', run);
  return button;
}

/** The fragment survives canonical globe URL writes. Share only the investigation,
 * without carrying over a reader's camera, observer location or active layers. */
export function createGuide(
  id: string,
  initial: readonly Chapter[],
  others: Record<string, readonly Chapter[]> = {},
): Guide {
  const cases = new Map(Object.entries({ [id]: initial, ...others }));
  let chapters = initial;
  let root = '#investigations/' + id;
  const progress = element('span');
  const body = element('section', { class: 'case-body' });
  const share = action('Copy link', () => {
    copyFrom(share, location.origin + location.pathname + location.hash);
  });
  const quit = action('Close', () => {
    dialog.close();
  });
  const dialog = element(
    'dialog',
    { class: 'case-guide', 'aria-labelledby': 'case-title' },
    element('header', {}, element('strong', {}, 'Historical investigations'), share, quit),
    body,
  );
  const previous = action('← Back', () => {
    show(index - 1);
  });
  const next = action('', () => {
    show((index + 1) % chapters.length);
  });
  next.className = 'case-next';
  dialog.append(element('footer', {}, previous, progress, next));
  let index = 0;
  function show(at: number): void {
    const chapter = chapters[at];
    if (!chapter) return;
    index = at;
    const hash = root + (at === 0 ? '' : '/' + chapter.slug);
    history.replaceState(history.state, '', hash);
    const title = element('h1', { id: 'case-title', tabindex: '-1' }, chapter.title);
    body.replaceChildren(title, chapter.content());
    body.dataset['chapter'] = chapter.slug;
    previous.hidden = at === 0;
    progress.textContent = String(at + 1) + ' / ' + String(chapters.length);
    next.textContent = chapter.next + ' →';
    if (!dialog.open) dialog.showModal();
    body.scrollTop = 0;
    title.focus({ preventScroll: true });
  }
  function followLink(): void {
    const key = location.hash.split('/')[1] ?? '';
    const match = cases.get(key);
    if (match) {
      chapters = match;
      root = '#investigations/' + key;
    }
    if (location.hash === root) show(0);
    else if (location.hash.startsWith(root + '/')) {
      const at = chapters.findIndex((c) => location.hash === root + '/' + c.slug);
      show(Math.max(0, at));
    } else if (dialog.open) dialog.close();
  }
  dialog.addEventListener('close', () => {
    if (!dialog.open && (location.hash === root || location.hash.startsWith(root + '/')))
      history.replaceState(history.state, '', location.pathname + location.search);
  });
  window.addEventListener('hashchange', followLink);
  return {
    dialog,
    open: () => {
      chapters = initial;
      root = '#investigations/' + id;
      show(0);
    },
    followLink,
  };
}
