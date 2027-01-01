// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';

import { SOURCES } from '../../sources/registry';
import credits from '../../../public/data/papers.json';
import { loadPaperAuthors, type PaperAuthors } from '../../data/paperAuthors';
import type { Discover } from '../../explore/discoveries';
import { passagesFile } from '../../util/passagesFile';
import { loadPassages, type Anchor } from '../../text/passages';
import { indexPassages, type Hit, type WordIndex } from '../../text/wordSearch';
import { createSearchPanel, type MeaningSearch } from './searchPanel';

const serve = (body: unknown) => () => Promise.resolve(new Response(JSON.stringify(body)));
const { passages } = await loadPassages('passages.json', serve(passagesFile()));
const index = indexPassages(passages);

/** Let the loads, and what waits on them, settle. */
const settled = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));
/** Search by meaning waits for typing to pause; a little longer than it waits. */
const paused = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 250));

const MEANING_KEY = 'histeclipse.searchByMeaning';

interface Loads {
  readonly discover?: Discover;
  readonly texts?: () => Promise<WordIndex>;
  readonly meaning?: () => Promise<MeaningSearch>;
  readonly authors?: () => Promise<PaperAuthors>;
}

async function opened(loads: Loads = {}) {
  const onOpen = vi.fn<(anchor: Anchor) => void>();
  const panel = createSearchPanel(
    loads.texts ?? (() => Promise.resolve(index)),
    loads.meaning ?? (() => Promise.reject(new Error('not asked'))),
    onOpen,
    './',
    loads.discover,
    loads.authors ?? null,
  );
  document.body.append(panel.button, panel.dialog);
  panel.open();
  await settled();
  const input = panel.dialog.querySelector('input') ?? document.createElement('input');
  const type = async (query: string): Promise<void> => {
    input.value = query;
    input.dispatchEvent(new Event('input'));
    await settled();
  };
  const rows = (): string[] =>
    [...panel.dialog.querySelectorAll('.search-results > li')].map(
      (li) => li.getAttribute('data-passage') ?? '',
    );
  const status = (): string | null | undefined =>
    panel.dialog.querySelector('[role="status"]')?.textContent;
  return { panel, onOpen, type, rows, status };
}

const byId = (id: string): Hit => {
  const passage = passages.find((each) => each.id === id);
  if (passage === undefined) throw new Error(`no ${id}`);
  return { passage, score: 0.9, matched: [] };
};

afterEach(() => {
  document.body.replaceChildren();
  localStorage.clear();
});

it('says of Omega Centauri’s black hole that it is disputed, and of M87’s that it is beyond the Galaxy', async () => {
  const { panel, type, rows } = await opened();
  const meta = () => panel.dialog.querySelector('.search-hit .famous-meta')?.textContent;
  await type('Omega Centauri');
  expect(rows()[0]).toBe('disputed:omega-centauri');
  expect(meta()).toBe('Milky Way · Disputed black hole');
  await type('M87 black hole first picture');
  expect(rows()[0]).toBe('galaxyhole:m87');
  expect(meta()).toContain('Beyond our Galaxy');
});

it('locates stellar black holes in the Milky Way and keeps the text link to the pair', async () => {
  const { panel, type, rows, onOpen } = await opened();
  const meta = () => panel.dialog.querySelector('.search-hit .famous-meta')?.textContent;
  await type('TON 618');
  expect(meta()).toContain('Beyond our Galaxy');
  await type('Gaia BH1');
  expect(meta()).toContain('Milky Way');
  for (const query of [
    'black hole eating a star',
    'black hole eating its orbiting star',
    'stream of gas',
    'black hole feeding on a star',
  ]) {
    await type(query);
    expect(rows()[0], query).toBe('blackhole:v616-mon');
  }
  expect(meta()).toBe('Milky Way · Stellar black hole');
  panel.dialog.querySelector<HTMLButtonElement>('.search-hit')?.click();
  const view = new URLSearchParams(onOpen.mock.lastCall?.[0].view);
  expect(view.get('galactic')).toBe('v616-mon');
  expect(view.has('hole')).toBe(false);
});

describe('Search finds the animals (#1436)', () => {
  it('Given "lion", Then the lion comes first, as an animal’s story, and opening it asks for its story', async () => {
    const { panel, type, rows, onOpen } = await opened();
    await type('lion');
    expect(rows()[0]).toBe('animal:mammals-41066');
    const first = panel.dialog.querySelector<HTMLButtonElement>('.search-hit');
    expect(first?.textContent).toContain('Lion: Panthera');
    expect(first?.textContent).toContain('An animal’s story · Its story from');
    first?.click();
    expect(panel.dialog.open).toBe(false);
    expect(onOpen).toHaveBeenCalledWith(
      expect.objectContaining({
        view: 'life=mammals:41045:41066',
        pick: 'life:mammals-41045-41066',
      }),
    );
  });

  it('Given a scientific name the animal is known by, Then it is found', async () => {
    const { type, rows } = await opened();
    await type('Tyrannosaurus');
    expect(rows()[0]).toMatch(/^animal:dinosaurs-/);
  });

  it('Given a place, Then its text still comes first, not an animal named like it', async () => {
    const { type, rows } = await opened();
    await type('Ugarit');
    expect(rows()[0]).toBe('eclipse:ugarit-1223-bce');
  });

  it('Given an empty box, Then it says what can be searched, the animals among it', async () => {
    const { type, status, rows } = await opened();
    await type('  ');
    expect(status()).toContain('landings and animals');
    expect(rows()).toEqual([]);
  });
});

describe('Search, by words and by meaning', () => {
  it('Given search by meaning on, Then its texts are merged in', async () => {
    localStorage.setItem(MEANING_KEY, 'on');
    const meaning = vi.fn(() => Promise.resolve([byId('eclipse:ugarit-1223-bce')]));
    const { type, rows, status } = await opened({ meaning: () => Promise.resolve(meaning) });
    await type('lion');
    await paused();
    expect(meaning).toHaveBeenCalledWith('lion');
    expect(rows()).toContain('eclipse:ugarit-1223-bce');
    expect(status()).toMatch(/^\d+ found, by words and meaning$/);
  });

  it('Given search by meaning turned on and its model failing to load, Then it says so beside the count', async () => {
    const { panel, type, status } = await opened({
      meaning: () => Promise.reject(new Error('offline')),
    });
    const box = panel.dialog.querySelector<HTMLInputElement>('.search-meaning-box');
    if (box === null) throw new Error('no box');
    box.checked = true;
    box.dispatchEvent(new Event('change'));
    await settled();
    expect(localStorage.getItem(MEANING_KEY)).toBe('on');
    await type('Ugarit');
    expect(status()).toMatch(/^\d+ found Could not load search by meaning\.$/);
    box.checked = false;
    box.dispatchEvent(new Event('change'));
    expect(localStorage.getItem(MEANING_KEY)).toBeNull();
  });

  it('Given search by meaning failing on a query, Then the words’ results stay, and it says so', async () => {
    localStorage.setItem(MEANING_KEY, 'on');
    const { type, rows, status } = await opened({
      meaning: () => Promise.resolve(() => Promise.reject(new Error('worker died'))),
    });
    await type('Ugarit');
    await paused();
    expect(rows()[0]).toBe('eclipse:ugarit-1223-bce');
    expect(status()).toMatch(/^\d+ found Search by meaning failed\.$/);
  });

  it('Given nothing that matches, Then it says nothing was found', async () => {
    const { type, rows, status } = await opened();
    await type('zzxqv');
    expect(rows()).toEqual([]);
    expect(status()).toBe('Nothing found.');
  });

  it('Given the texts fail to load, Then it says so and lists nothing', async () => {
    const { type, rows, status } = await opened({
      texts: () => Promise.reject(new Error('offline')),
    });
    await type('lion');
    expect(status()).toBe('Could not load the texts. Try again later.');
    expect(rows()).toEqual([]);
  });

  it('Given a text and its other places, Then each opens its own anchor, and search closes', async () => {
    const { panel, type, onOpen } = await opened();
    await type('Apollo 11');
    const row = panel.dialog.querySelector('[data-passage="mission:d00273"]');
    const [first, other] = row?.querySelectorAll('button') ?? [];
    first?.click();
    expect(panel.dialog.open).toBe(false);
    panel.open();
    other?.click();
    expect(onOpen).toHaveBeenCalledTimes(2);
    expect(onOpen.mock.calls[0]?.[0]).not.toEqual(onOpen.mock.calls[1]?.[0]);
  });

  it('Given the close button or a tap outside, Then search closes', async () => {
    const { panel } = await opened();
    panel.dialog.querySelector<HTMLButtonElement>('.famous-close')?.click();
    expect(panel.dialog.open).toBe(false);
    panel.button.click();
    expect(panel.dialog.open).toBe(true);
    panel.dialog.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(panel.dialog.open).toBe(false);
  });

  it('Given a text with no anchor, Then it is listed but cannot be opened', async () => {
    const lone = indexPassages([
      {
        id: 'why:lone',
        kind: 'why',
        title: 'Zebrafish',
        text: 'A zebrafish.',
        sources: [],
        anchors: [],
      },
    ]);
    const { panel, type, rows } = await opened({ texts: () => Promise.resolve(lone) });
    await type('zebrafish');
    expect(rows()).toEqual(['why:lone']);
    expect(panel.dialog.querySelector<HTMLButtonElement>('.search-hit')?.disabled).toBe(true);
  });

  it('Given search by meaning still loading, Then the words’ results show and it says it is loading', async () => {
    localStorage.setItem(MEANING_KEY, 'on');
    const { type, status } = await opened({ meaning: () => new Promise(() => undefined) });
    await type('Ugarit');
    expect(status()).toMatch(/^\d+ found Loading search by meaning…$/);
  });

  it('Given typing that goes on, or a query changed before meaning answers, Then only the last query is answered', async () => {
    localStorage.setItem(MEANING_KEY, 'on');
    const answers: ((hits: Hit[]) => void)[] = [];
    const meaning = vi.fn(
      () =>
        new Promise<Hit[]>((resolve) => {
          answers.push(resolve);
        }),
    );
    const { type, rows } = await opened({ meaning: () => Promise.resolve(meaning) });
    await type('Ug');
    await type('Ugarit');
    await paused();
    expect(meaning).toHaveBeenCalledOnce();
    await type('Apollo 11');
    for (const answer of answers) answer([byId('eclipse:ugarit-1223-bce')]);
    await settled();
    expect(rows()).not.toContain('eclipse:ugarit-1223-bce');
  });

  it('Given search opened twice, Then it stays open, the texts asked for once', async () => {
    const texts = vi.fn(() => Promise.resolve(index));
    const { panel } = await opened({ texts });
    panel.open();
    await settled();
    expect(panel.dialog.open).toBe(true);
    expect(texts).toHaveBeenCalledOnce();
  });
});

it('announces the number of matching views and historical texts separately', async () => {
  const { type, status, rows } = await opened({
    discover: () => [
      { label: 'Compare eclipses', open: vi.fn() },
      { label: 'Days to Passover', open: vi.fn() },
    ],
  });
  await type('Herod');
  expect(rows().length).toBeGreaterThan(1);
  expect(status()).toBe(`2 views · ${String(rows().length)} matching texts`);
});

it('counts views apart from records and keeps the selected view when meaning results arrive', async () => {
  localStorage.setItem(MEANING_KEY, 'on');
  const record = byId('eclipse:ugarit-1223-bce');
  const { panel, type, status, rows } = await opened({
    texts: () => Promise.resolve(indexPassages([record.passage])),
    meaning: () => Promise.resolve(() => Promise.resolve([record])),
    discover: (query) =>
      query === 'Ugarit'
        ? [{ label: 'See the eclipse', open: vi.fn() }]
        : [
            { label: 'Compare', open: vi.fn() },
            { label: 'Days', open: vi.fn() },
          ],
  });
  await type('Passover');
  expect(status()).toBe('2 views');
  await type('Ugarit');
  expect(status()).toBe('1 view · 1 matching text');
  const choice = panel.dialog.querySelector<HTMLButtonElement>('.search-views button');
  choice?.focus();
  await paused();
  expect(status()).toContain('by words and meaning');
  expect(document.activeElement).toBe(choice);
  expect(rows()).toEqual([record.passage.id]);
});

describe('Papers in Search', () => {
  it('finds an author and opens the story that cites the paper', async () => {
    const { panel, type, onOpen } = await opened();
    await type('Abbott 2016');
    const papers = panel.dialog.querySelector<HTMLButtonElement>(
      '.search-scope button:nth-child(2)',
    );
    await vi.waitFor(() => {
      expect(papers?.textContent).toMatch(/Papers \(\d+\)/);
    });
    papers?.click();
    const result = panel.dialog.querySelector('.search-paper');
    expect(result?.querySelector('a')?.href).toBe('https://doi.org/10.1103/PhysRevLett.116.061102');
    expect(result?.textContent).toContain('Observation of Gravitational Waves');
    expect(result?.textContent).toContain('Gravitational waves');
    result?.querySelector('button')?.click();
    expect(panel.dialog.open).toBe(false);
    expect(onOpen.mock.calls[0]?.[0].view).toContain('wave=gw150914&chapter=source');
  });

  it('keeps the query when switching, and finds a coauthor, title or DOI', async () => {
    const { panel, type, status } = await opened();
    panel.dialog.querySelector<HTMLButtonElement>('.search-scope button:nth-child(2)')?.click();
    await vi.waitFor(() => {
      expect(status()).toContain('Search by author');
    });
    for (const query of ['Voigt Koll 2011', 'Jormungand global climate', '10.1029/2011JD015927']) {
      await type(query);
      expect(panel.dialog.querySelector('.search-paper')?.textContent).toContain(
        SOURCES.abbot2011.name,
      );
    }
    await type('zzxqv');
    expect(status()).toBe('No matching papers.');
    await type('Ugarit');
    panel.dialog.querySelector<HTMLButtonElement>('.search-scope button')?.click();
    expect(panel.dialog.querySelector('.search-hit')?.textContent).toContain('Ugarit');
  });
});

describe('People in Search', () => {
  const authors = () => loadPaperAuthors('papers.json', serve(credits));
  const chips = (dialog: HTMLElement) =>
    [...dialog.querySelectorAll<HTMLButtonElement>('.search-people button')].map(
      (button) => button.textContent,
    );

  it('Given a co-author’s name, Then finds the person, their papers and the find they describe', async () => {
    const { panel, type, onOpen } = await opened({ authors });
    await type('Berhane Asfaw');
    await vi.waitFor(() => {
      expect(chips(panel.dialog)[0]).toMatch(/^Berhane Asfaw · \d+ papers$/);
    });
    panel.dialog.querySelector<HTMLButtonElement>('.search-people button')?.click();
    expect(panel.dialog.querySelector('input')?.value).toBe('Berhane Asfaw');
    const herto = [...panel.dialog.querySelectorAll('.search-paper')].find(
      (row) => row.querySelector('a')?.href === 'https://doi.org/10.1038/nature01669',
    );
    expect(herto?.textContent).toContain('Pleistocene Homo sapiens from Middle Awash, Ethiopia');
    herto?.querySelector<HTMLButtonElement>('.search-anchor')?.click();
    expect(onOpen.mock.calls[0]?.[0]).toMatchObject({ pick: 'human:herto' });
  });

  it('shows a few of many who share a name, and the rest when asked', async () => {
    const { panel, type } = await opened({ authors });
    await type('Wang');
    await vi.waitFor(() => {
      expect(chips(panel.dialog)).toHaveLength(6);
    });
    panel.dialog.querySelector<HTMLButtonElement>('.search-people button:last-child')?.click();
    expect(chips(panel.dialog).length).toBeGreaterThan(6);
    await type('Ugarit');
    expect(panel.dialog.querySelector<HTMLElement>('.search-people')?.hidden).toBe(true);
  });

  it('Given the authors cannot be had, Then the papers are searched as before, and it says so', async () => {
    const load = vi.fn(authors).mockRejectedValueOnce(new Error('offline'));
    const { panel, type, status } = await opened({ authors: load });
    panel.dialog.querySelector<HTMLButtonElement>('.search-scope button:nth-child(2)')?.click();
    await type('Voigt Koll 2011');
    await vi.waitFor(() => {
      expect(status()).toContain('Could not load every author');
    });
    expect(panel.dialog.querySelector('.search-paper')?.textContent).toContain(
      SOURCES.abbot2011.name,
    );
    panel.dialog.close();
    panel.open();
    await vi.waitFor(() => {
      expect(status()).not.toContain('Could not load');
    });
    expect(load).toHaveBeenCalledTimes(2);
  });
});

it('paginates publication results, expands large reference lists and explores a paper', async () => {
  const { panel, type } = await opened();
  const dialog = panel.dialog;
  dialog.querySelector<HTMLButtonElement>('.search-scope button:nth-child(2)')?.click();
  await type('201');
  await vi.waitFor(() => {
    expect(dialog.querySelectorAll('.search-paper')).toHaveLength(20);
  });
  dialog.querySelector<HTMLButtonElement>('.search-results > li:last-child button')?.click();
  expect(dialog.querySelectorAll('.search-paper')).toHaveLength(40);
  await type('Teng 2023');
  expect(dialog.querySelector('.search-paper details')?.textContent).toContain('more views');
  dialog.querySelector<HTMLButtonElement>('.search-paper .search-graph')?.click();
  await vi.waitFor(
    () => {
      expect(document.querySelector('.cx h2')?.textContent).toContain('Teng');
    },
    { timeout: 3000 },
  );
});

it('shows publication matches even if no passage has those words', async () => {
  const { panel, type, status } = await opened({
    texts: () => Promise.resolve(indexPassages([])),
  });
  await type('Abbott');
  await vi.waitFor(() => {
    expect(status()).toContain('Choose Papers');
  });
  panel.dialog.querySelector<HTMLButtonElement>('.search-scope button:nth-child(2)')?.click();
  await type('Abbo');
  expect(panel.dialog.querySelector('.search-paper')?.textContent).toContain('No linked view');
});

it('keeps a late semantic error from replacing the active publication results', async () => {
  localStorage.setItem(MEANING_KEY, 'on');
  let rejectSearch: () => void = () => {
    throw new Error('no pending query');
  };
  const { panel, type, status } = await opened({
    meaning: () =>
      Promise.resolve(
        () =>
          new Promise<Hit[]>((_, reject) => {
            rejectSearch = () => {
              reject(new Error('offline'));
            };
          }),
      ),
  });
  await type('Abbott');
  await paused();
  panel.dialog.querySelector<HTMLButtonElement>('.search-scope button:nth-child(2)')?.click();
  rejectSearch();
  await settled();
  expect(status()).toMatch(/^\d+ found$/);
});

it('retries the paper index on reopen without losing the search text', async () => {
  const papers = await import('./papers');
  const build = vi.spyOn(papers, 'paperIndex').mockImplementationOnce(() => {
    throw new Error('unavailable');
  });
  try {
    const { panel, type, status } = await opened();
    await type('Abbott');
    panel.dialog.querySelector<HTMLButtonElement>('.search-scope button:nth-child(2)')?.click();
    await vi.waitFor(() => {
      expect(status()).toContain('Could not load the papers');
    });
    panel.dialog.close();
    panel.open();
    expect(status()).toContain('Loading papers');
    await vi.waitFor(() => {
      expect(status()).toMatch(/^\d+ found$/);
    });
    expect(build).toHaveBeenCalledTimes(2);
  } finally {
    build.mockRestore();
  }
});

it('updates a no-results search when paper matches arrive later', async () => {
  const panel = createSearchPanel(
    () => Promise.resolve(indexPassages([])),
    () => Promise.reject(new Error('unused')),
    vi.fn(),
  );
  document.body.append(panel.dialog);
  panel.open();
  const input = panel.dialog.querySelector('input');
  if (!input) throw new Error('expected search input');
  input.value = 'Abbott';
  input.dispatchEvent(new Event('input'));
  await vi.waitFor(() => {
    expect(panel.dialog.querySelector('[role=status]')?.textContent).toContain('Choose Papers');
  });
});
