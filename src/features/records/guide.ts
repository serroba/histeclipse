import { skyFlight } from './skyFlight';
import { element } from '../../ui/dom';
import { copyFrom } from '../../ui/whySources';
import './guide.css';

export interface Stage {
  readonly heading: HTMLElement;
  readonly nav: HTMLElement;
  readonly host: HTMLElement;
  enter(): void;
  leave(): void;
}

export interface Chapter {
  readonly stage?: Stage;
  readonly slug: string;
  readonly title: string;
  readonly next: string;
  content(): HTMLElement;
}

export interface Guide {
  readonly resume: HTMLAnchorElement;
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
  const share = copyLink();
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
  const stage = stageManager(dialog);
  let index = 0;
  function show(at: number): void {
    const chapter = chapters[at];
    if (!chapter) return;
    index = at;
    const hash = root + (at === 0 ? '' : '/' + chapter.slug);
    history.replaceState(history.state, '', hash);
    const target = stage.show(chapter.stage, hash) ?? body;
    const title = element('h1', { id: 'case-title', tabindex: '-1' }, chapter.title);
    target.replaceChildren(title, chapter.content());
    target.dataset['chapter'] = chapter.slug;
    target.scrollTop = 0;
    if (!chapter.stage && !dialog.open) dialog.showModal();
    previous.hidden = at === 0;
    progress.textContent = String(at + 1) + ' / ' + String(chapters.length);
    next.textContent = chapter.next + ' →';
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
    } else {
      stage.leave();
      if (dialog.open) dialog.close();
    }
  }
  dialog.addEventListener('close', () => {
    if (stage.active()) return;
    if (!dialog.open && (location.hash === root || location.hash.startsWith(root + '/')))
      history.replaceState(history.state, '', location.pathname + location.search);
  });
  followRoutes(followLink);
  return {
    dialog,
    resume: stage.resume,
    open: () => {
      chapters = initial;
      root = '#investigations/' + id;
      show(0);
    },
    followLink,
  };
}

function stageManager(dialog: HTMLDialogElement) {
  const resume = element('a', { class: 'case-resume', hidden: '' }, 'Compare Herod’s eclipses');
  const body = element('section', { class: 'case-body' });
  resume.addEventListener('click', (event) => {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    skyFlight(() => {
      location.hash = resume.hash;
    });
  });
  const page = element('main', { class: 'case-guide case-stage', 'aria-labelledby': 'case-title' });
  const share = copyLink();
  let current: Stage | undefined;
  function leave() {
    current?.leave();
    current = undefined;
    page.remove();
  }
  function show(stage: Stage | undefined, hash: string) {
    if (!stage) {
      leave();
      return;
    }
    if (stage !== current) {
      leave();
      current = stage;
      if (dialog.open) dialog.close();
      dialog.querySelector('.case-body')?.replaceChildren();
      page.replaceChildren(
        element('header', {}, stage.heading, share),
        stage.nav,
        stage.host,
        body,
      );
      dialog.after(page);
      stage.enter();
    }
    resume.href = hash;
    resume.hidden = false;
    page.scrollTop = 0;
    stage.nav.querySelectorAll('a').forEach((link) => {
      link.setAttribute('aria-current', link.hash === hash ? 'page' : 'false');
    });
    return body;
  }
  return { show, leave, resume, active: () => !!current };
}

function copyLink() {
  const share = action('Copy link', () => {
    copyFrom(share, location.origin + location.pathname + location.hash);
  });
  return share;
}

// Traversing entries with different query strings may only fire popstate.
function followRoutes(follow: () => void) {
  let restored: string | undefined;
  window.addEventListener('popstate', () => {
    restored = location.href;
    follow();
  });
  window.addEventListener('hashchange', () => {
    if (location.href !== restored) follow();
    restored = undefined;
  });
}
