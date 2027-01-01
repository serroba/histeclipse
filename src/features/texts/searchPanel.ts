/**
 * Search the site's texts (#392, #393): a box, and the passages that match, each with the places
 * and times it is anchored to; a tap on one opens its view. Words are matched at once; search by
 * meaning, once the reader turns it on (it downloads a model), merges its results in as they
 * come. The index is asked for on first opening, the model on first turning it on.
 */

import { fused } from '../../text/meaning';
import { anchorLabel } from '../../text/anchors';
import type { Anchor, PassageKind } from '../../text/passages';
import { searchWords, snippet, type Hit, type WordIndex } from '../../text/wordSearch';
import { element } from '../../ui/dom';
import { uiIcon } from '../../ui/icons';
import { launchConnections } from './connections/launcher';
import { BibliographyLoad } from './bibliography';
import { PaperReading } from './paperReading';
import { peopleMatches } from './peopleMatches';
import { viewMatches } from './viewMatches';
import type { PaperAuthors } from '../../data/paperAuthors';
import type { Discover } from '../../explore/discoveries';
import './searchPanel.css';

const KINDS: Readonly<Record<PassageKind, string>> = {
  why: 'How the site shows it',
  moon: 'Moon',
  'dwarf-planet': 'Dwarf planet',
  eclipse: 'Eclipse record',
  mission: 'Mission',
  story: 'A story to play',
  telescope: 'Telescope',
  extinction: 'Mass extinction',
  animal: 'An animal’s story',
  find: 'A fossil find',
  'human-find': 'A human find',
  'deep-sky': 'Beyond our Galaxy',
};

/** Where the reader's choice to search by meaning is remembered, in this browser only. */
const MEANING_KEY = 'histeclipse.searchByMeaning';
/** How long typing must pause before the model is asked. */
const MEANING_PAUSE_MS = 200;

/** Whether an anchor says more than "Earth": a place, a time, another body, or what it is. */
function telling(anchor: Anchor): boolean {
  return (
    anchor.body !== 'earth' ||
    anchor.at !== undefined ||
    anchor.when !== undefined ||
    anchor.label !== undefined
  );
}

/** What a passage of a black hole in the Milky Way is, by its id: the rest of the deep sky lies
 * beyond the Galaxy. */
function inGalaxy(id: string): string | undefined {
  if (id.startsWith('blackhole:')) return 'Milky Way · Stellar black hole';
  return id.startsWith('disputed:') ? 'Milky Way · Disputed black hole' : undefined;
}

function remembered(): boolean {
  try {
    return localStorage.getItem(MEANING_KEY) === 'on';
  } catch {
    return false;
  }
}

function remember(on: boolean): void {
  try {
    if (on) localStorage.setItem(MEANING_KEY, 'on');
    else localStorage.removeItem(MEANING_KEY);
  } catch {
    // Without storage the choice lasts as long as the page.
  }
}

export interface SearchPanel {
  readonly button: HTMLButtonElement;
  readonly dialog: HTMLDialogElement;
  open(): void;
}

/** Ranks the passages by meaning, once its model has loaded. */
export type MeaningSearch = (query: string) => Promise<Hit[]>;

export function createSearchPanel(
  load: () => Promise<WordIndex>,
  loadMeaning: () => Promise<MeaningSearch>,
  onOpen: (anchor: Anchor) => void,
  base = './',
  discover: Discover = () => [],
  loadAuthors: (() => Promise<PaperAuthors>) | null = null,
): SearchPanel {
  const button = element(
    'button',
    {
      type: 'button',
      class: 'search-open',
      'aria-label': 'Search the texts and views',
      title: 'Search (/)',
    },
    uiIcon('search', 16),
    element('span', { class: 'icon-label' }, 'Search'),
  );
  const input = element('input', {
    type: 'search',
    class: 'search-input',
    placeholder: 'Places, people, animals, missions, or a question…',
    'aria-label': 'Search the texts and views',
    autocomplete: 'off',
    spellcheck: 'false',
  });
  const meaningBox = element('input', { type: 'checkbox', class: 'search-meaning-box' });
  const meaningNote = element(
    'span',
    { class: 'search-meaning-note' },
    'Downloads a 48 MB model once (bge-small, MIT); it runs in your browser, and nothing you type leaves it.',
  );
  const status = element('p', { class: 'famous-intro search-status', role: 'status' });
  const list = element('ul', { class: 'famous-list search-results' });
  const close = element(
    'button',
    { type: 'button', class: 'famous-close', 'aria-label': 'Close' },
    '×',
  );
  const texts = element('button', { type: 'button', class: 'search-anchor' }, 'Views & texts');
  const papers = element('button', { type: 'button', class: 'search-anchor' }, 'Papers');
  const scopes = element('div', { class: 'search-anchors search-scope' }, texts, papers);
  const views = viewMatches(discover, input);
  const people = peopleMatches((name) => {
    input.value = name;
    scope(true);
  });
  const dialog = element(
    'dialog',
    { class: 'famous-dialog search-dialog', 'aria-labelledby': 'search-title' },
    element(
      'header',
      { class: 'famous-header' },
      element('h2', { id: 'search-title' }, 'Search'),
      close,
    ),
    element('div', { class: 'search-box' }, input),
    scopes,
    views.root,
    people.root,
    element(
      'label',
      { class: 'search-meaning' },
      meaningBox,
      element('span', {}, 'Search by meaning too', element('br'), meaningNote),
    ),
    status,
    list,
  );

  let readingPapers = false;
  const bibliography = new BibliographyLoad(loadAuthors, render);
  let index: WordIndex | null = null;
  let loading: Promise<void> | null = null;
  let failed = false;
  let meaning: MeaningSearch | null = null;
  let meaningLoading = false;
  let meaningFailed = false;
  let pause: ReturnType<typeof setTimeout> | null = null;
  meaningBox.checked = remembered();

  const connections = launchConnections(
    dialog,
    base,
    open,
    onOpen,
    () => index?.passages ?? [],
    () => input.value,
    status,
  );
  const reading = new PaperReading(dialog, list, onOpen, () => {
    readingPapers = true;
    render();
  });
  scopes.append(connections.button, connections.resume, reading.button);
  function show(hits: readonly Hit[]): void {
    list.replaceChildren(
      ...hits.map(({ passage, matched }) => {
        const go = (anchor: Anchor) => () => {
          dialog.close();
          onOpen(anchor);
        };
        const [first, ...more] = passage.anchors;
        const title = element(
          'button',
          { type: 'button', class: 'famous-item search-hit' },
          element(
            'span',
            { class: 'famous-text' },
            element('span', { class: 'famous-title' }, passage.title),
            element(
              'span',
              { class: 'famous-meta' },
              inGalaxy(passage.id) ??
                [
                  KINDS[passage.kind],
                  ...(first === undefined || !telling(first) ? [] : [anchorLabel(first)]),
                ].join(' · '),
            ),
            element('span', { class: 'search-snippet' }, snippet(passage, matched)),
          ),
        );
        if (first === undefined) title.disabled = true;
        else title.addEventListener('click', go(first));
        const others = more.map((anchor) => {
          const other = element(
            'button',
            { type: 'button', class: 'search-anchor' },
            anchorLabel(anchor),
          );
          other.addEventListener('click', go(anchor));
          return other;
        });
        return element(
          'li',
          { 'data-passage': passage.id },
          title,
          ...(others.length === 0 ? [] : [element('div', { class: 'search-anchors' }, ...others)]),
        );
      }),
    );
  }

  function counted(hits: readonly Hit[], byMeaning: boolean): string {
    const count = views.count();
    const prefix = count ? String(count) + (count === 1 ? ' view' : ' views') : '';
    if (hits.length === 0) return prefix || 'Nothing found.';
    const total = count
      ? `${prefix} · ${String(hits.length)} matching ${hits.length === 1 ? 'text' : 'texts'}`
      : `${String(hits.length)} found`;
    return total + (byMeaning ? ', by words and meaning' : '');
  }

  function countPapers() {
    const matches = reading.matches(input.value, bibliography.papers?.find);
    papers.textContent = matches.length ? `Papers (${String(matches.length)})` : 'Papers';
    return matches;
  }

  function renderPapers(query: string, matches: ReturnType<typeof countPapers>): void {
    if (reading.keep) return;
    list.replaceChildren();
    if (bibliography.papers === null) {
      status.textContent = bibliography.failed
        ? 'Could not load the papers. Reopen Search to retry.'
        : 'Loading papers…';
      return;
    }
    status.textContent =
      !query.trim() && !matches.length
        ? 'Search by author, year, title or DOI to see where a study appears.'
        : matches.length
          ? String(matches.length) + ' found'
          : 'No matching papers.';
    if (bibliography.authorsFailed)
      status.textContent += ' Could not load every author; reopen Search to retry.';
    bibliography.papers.show(list, matches, reading.visit, connections.enter);
  }

  function wordStatus(words: readonly Hit[], paperCount: number): string {
    if (!words.length && paperCount && !views.count())
      return 'No matching texts. Choose Papers to see matching studies.';
    const summary = counted(words, false);
    if (meaningFailed) return `${summary} Could not load search by meaning.`;
    if (meaningBox.checked && meaning === null) return `${summary} Loading search by meaning…`;
    return summary;
  }

  /** The word results now; the merged ones once the model answers, if the query still stands. */
  function render(): void {
    connections.button.disabled = connections.resume.disabled = index === null;
    const query = input.value;
    if (pause !== null) clearTimeout(pause);
    texts.setAttribute('aria-pressed', String(!readingPapers));
    papers.setAttribute('aria-pressed', String(readingPapers));
    dialog.classList.toggle('show-papers', readingPapers);
    views.show(readingPapers ? '' : query);
    input.placeholder = readingPapers
      ? 'Author, year, title or DOI…'
      : 'Experiences, places, people, or a question…';
    const matches = countPapers();
    // Among the views and texts a name is wanted whole: half of one is any word being typed.
    people.show(bibliography.papers?.find.people(query, readingPapers) ?? []);
    if (readingPapers && !failed) {
      renderPapers(query, matches);
      return;
    }
    if (index === null) {
      status.textContent = failed
        ? 'Could not load the texts. Try again later.'
        : 'Loading the texts…';
      list.replaceChildren();
      return;
    }
    if (query.trim() === '') {
      status.textContent = `Find a view to explore or search ${String(index.passages.length)} texts about moons, eclipse records, landings and animals. Choose Papers to find an author or study.`;
      list.replaceChildren();
      return;
    }
    const words = searchWords(index, query);
    const ask = meaningBox.checked ? meaning : null;
    status.textContent = wordStatus(words, matches.length);
    show(words);
    if (ask === null) return;
    pause = setTimeout(() => {
      ask(query).then(
        (byMeaning) => {
          if (readingPapers || input.value !== query || !meaningBox.checked) return;
          const merged = fused(words, byMeaning);
          status.textContent = counted(merged, true);
          show(merged);
        },
        () => {
          if (readingPapers || input.value !== query || !meaningBox.checked) return;
          status.textContent = `${counted(words, false)} Search by meaning failed.`;
        },
      );
    }, MEANING_PAUSE_MS);
  }

  function startMeaning(): void {
    if (!meaningBox.checked || meaning !== null || meaningLoading) return;
    meaningLoading = true;
    meaningFailed = false;
    loadMeaning().then(
      (loaded) => {
        meaning = loaded;
        meaningLoading = false;
        render();
      },
      () => {
        meaningLoading = false;
        meaningFailed = true;
        render();
      },
    );
  }

  async function loadPapers(loaded: WordIndex): Promise<void> {
    await bibliography.load(loaded.passages);
    if (readingPapers) render();
    else if (countPapers().length && status.textContent === 'Nothing found.') {
      status.textContent = 'No matching texts. Choose Papers to see matching studies.';
    }
  }

  function open(): void {
    if (bibliography.incomplete && index) void loadPapers(index);
    if (!dialog.open) dialog.showModal();
    if (reading.reopen()) return;
    input.focus();
    input.select();
    if (index === null && loading === null) {
      failed = false;
      loading = load().then(
        (loaded) => {
          index = loaded;
          void loadPapers(loaded);
          render();
        },
        () => {
          loading = null;
          failed = true;
          render();
        },
      );
    }
    startMeaning();
    render();
  }

  function scope(choosePapers: boolean) {
    reading.reset();
    readingPapers = choosePapers;
    render();
    input.focus();
  }
  button.addEventListener('click', open);
  texts.addEventListener('click', scope.bind(null, false));
  papers.addEventListener('click', scope.bind(null, true));
  input.addEventListener('input', () => {
    reading.reset();
    render();
  });
  meaningBox.addEventListener('change', () => {
    remember(meaningBox.checked);
    startMeaning();
    render();
  });
  close.addEventListener('click', () => {
    dialog.close();
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  return { button, dialog, open };
}
