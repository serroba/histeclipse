// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { afterEach, expect, it, vi } from 'vitest';
import { by, zero, mark, type Victoria } from '../data/australianFossils';
import { atlasHits, victoriaHits } from './museumRecords';
import { sydneyGallery } from './sydneyGallery';
import { openAustralianMuseums } from './australianMuseums';

const context = {
  base: 'public/',
  fetchJson: (url: string) => Promise.resolve(new Response(readFileSync(url, 'utf8'))),
};
const one = (selector: string): HTMLElement => {
  const result = document.querySelector<HTMLElement>(selector);
  if (!result) throw new Error(selector);
  return result;
};
function change(selector: string, value: string, event = 'change'): void {
  const target = one(selector);
  if (target instanceof HTMLInputElement || target instanceof HTMLSelectElement)
    target.value = value;
  target.dispatchEvent(new Event(event));
}
afterEach(() => {
  document.body.replaceChildren();
});

it('requests only the gallery by default and keeps source, record and photo rights together', async () => {
  const fetchJson = vi.fn(context.fetchJson);
  const tell = vi.fn();
  openAustralianMuseums(
    { ...context, fetchJson },
    '',
    Promise.resolve(new Map([['Smilodon', tell]])),
  );
  await vi.waitFor(() => {
    expect(one('[role=status]').textContent).toContain('1–12');
  });
  expect(fetchJson).toHaveBeenCalledTimes(1);
  expect(fetchJson).toHaveBeenCalledWith('public/data/australian-fossils/illustrated.json');
  expect(one('.au-grid').textContent).toContain('McCurry');
  expect(one('.au-grid').textContent).toContain('Queensland State Archives');
  one('nav button:last-child').click();
  expect(one('[role=status]').textContent).toContain('13–24');
  one('nav button:first-of-type').click();
  change('input', 'P 250624', 'input');
  expect(one('article').textContent).toContain('Martin Kundrat');
  expect(one('article small').textContent).toContain('CC0');
  expect(one('figcaption').textContent).toContain('CC BY 4.0');
  expect(one('figure .source-direct').getAttribute('href')).toMatch(/specimens\/2086969$/);
  change('input', 'Smilodon', 'input');
  one('article button').click();
  expect(tell).toHaveBeenCalledOnce();
});

it('searches by holder and catalogue number, with links for cities without indexed records', async () => {
  openAustralianMuseums(context);
  one('button[title="Western Australian Museum"]').click();
  await vi.waitFor(() => {
    expect(one('article').textContent).toContain('Western Australian Museum');
  });
  change('input', '66.3.65', 'input');
  expect(one('article').textContent).toContain('Potorous');
  expect(one('article a').getAttribute('href')).toMatch(/dr2289$/);
  change('select', 'Winton');
  await vi.waitFor(() => {
    expect(one('[role=status]').textContent).toBe('No matching records');
  });
  expect(one('aside a').textContent).toContain('Australian Age of Dinosaurs');
  one('.famous-close').click();
});

it('keeps other sources usable and retries when the museum file is offline', async () => {
  const fetchJson = vi.fn(context.fetchJson).mockRejectedValueOnce(new Error('offline'));
  openAustralianMuseums({ base: 'public/', fetchJson });
  await vi.waitFor(() => {
    expect(one('section > button').hidden).toBe(false);
  });
  expect(one('article').textContent).toContain('McCurry');
  one('section > button').click();
  change('input', 'P250624', 'input');
  await vi.waitFor(() => {
    expect(one('article').textContent).toContain('Martin Kundrat');
  });
  expect(one('section > button').hidden).toBe(true);
});

it('separates Sydney dinosaur exhibits from unidentified ornithopod specimens', async () => {
  openAustralianMuseums(context);
  one('button[title="Australian Museum"]').click();
  change('input', 'dinosaur', 'input');
  await vi.waitFor(() => {
    expect(one('[role=status]').textContent).toBe('1–12 of 28');
  });
  expect(one('article').textContent).toContain('Mounted skull');
  expect(one('article small').textContent).toContain('Matt Martyniuk');
  expect(one('.source-direct').getAttribute('href')).toMatch(
    /File:Muttaburrasaurus_skull_aus.jpg$/,
  );
  change('select:last-child', 'all');
  change('input', 'AM F.127930', 'input');
  await vi.waitFor(() => {
    expect(one('article').textContent).toContain('Opalised');
  });
  expect(one('article a').getAttribute('href')).toBe(
    'https://doi.org/10.1080/03115518.2025.2537025',
  );
  expect(document.querySelector('article img')).toBeNull();
  change('input', 'AM F106298', 'input');
  expect(one('article').textContent).toContain('Partial lower leg');
});

const header = {
  schemaVersion: 1 as const,
  sources: ['museumsVictoriaCollections'],
  credit: 'Museum',
  licence: 'See records',
  accessed: '2026-12-18',
  changes: 'Selected fields',
};
it('distinguishes public domain marks and CC0, keeping unillustrated records linked', () => {
  const image = {
    id: 4,
    credit: 'Photographer',
    alt: '',
    original: 'https://collections.museumsvictoria.com.au/content/media/4-large.jpg',
  };
  const data: Victoria = {
    ...header,
    entries: [
      [7, 'P 7', 0],
      [8, 'P 8', 1],
    ],
    descriptions: [
      ['Skull', '', '', '', 'Specimen', by],
      ['', '', '', '', 'Specimen', zero],
    ],
    media: {
      '7': [
        { ...image, licence: mark },
        { ...image, id: 5, licence: zero },
      ],
    },
  };
  const [first, second] = victoriaHits(data, '/');
  const article = first?.render();
  expect(article?.querySelector('img')?.alt).toBe('Skull');
  expect(article?.querySelector('figcaption a')?.getAttribute('href')).toBe(mark);
  expect(article?.querySelector('details figcaption a')?.getAttribute('href')).toBe(zero);
  const plain = second?.render();
  expect(plain?.querySelector('h3 a')?.textContent).toBe('P 8');
  expect(plain?.querySelector('img')).toBeNull();
  expect(() => victoriaHits({ ...data, descriptions: [] }, '/')).toThrow(
    'Missing catalogue description',
  );
});

it('shows a genus or specimen label when the Atlas has no species name', () => {
  const hits = atlasHits({
    ...header,
    occurrences: [
      ['dr2290', 'id1', 'QVMAG', '1', '', 'Dromornis', 'Tasmania'],
      ['dr2342', 'id2', 'Unknown', '2', '', '', ''],
    ],
  });
  expect(hits.map((hit) => hit.render().querySelector('h3')?.textContent)).toEqual([
    'Dromornis',
    'Fossil specimen',
  ]);
  expect(hits[1]?.render().textContent).toContain('Unknown');
});

it('keeps unillustrated records searchable and caches the full catalogue when switching views', async () => {
  const fetchJson = vi.fn((url: string) =>
    Promise.resolve(
      Response.json(
        url.endsWith('atlas.json')
          ? { ...header, occurrences: [] }
          : {
              ...header,
              entries: [[7, 'P 7', 0]],
              descriptions: [['Skull', '', '', '', 'Specimen', zero]],
              media: {},
            },
      ),
    ),
  );
  openAustralianMuseums({ ...context, fetchJson }, 'P 7');
  await vi.waitFor(() => {
    expect(one('article').textContent).toContain('P 7');
  });
  change('select', 'Perth');
  change('select', '');
  await vi.waitFor(() => {
    expect(one('article').textContent).toContain('P 7');
  });
  expect(fetchJson).toHaveBeenCalledTimes(2);
});

it('links Australian Museum previews, enlarged images and rights to their respective sources', async () => {
  openAustralianMuseums(context);
  one('button[title="Australian Museum"]').click();
  change('input', 'AM F.17743', 'input');
  await vi.waitFor(() => {
    expect(one('article h3').textContent).toContain('Camarasaurus');
  });
  expect(one('article small').textContent).toContain('Stuart Humphreys · © Australian Museum');
  expect(one('article small a').getAttribute('href')).toBe(
    'https://australian.museum/about/organisation/am-images/',
  );
  const page = 'https://australian.museum/learn/dinosaurs/australian-dinosaurs/';
  expect(one('article .source-direct').getAttribute('href')).toBe(page);
  expect(one('article img').getAttribute('src')).toContain('width-600.');
  one('article .source-preview').click();
  expect(one('.source-view img').getAttribute('src')).toContain('width-1600.');
  expect(one('.source-view a').getAttribute('href')).toBe(page);
  one('.source-view button').click();
  change('input', 'Fulgurotherium', 'input');
  expect(document.querySelector('article')).toBeNull();
  change('select:last-child', 'all');
  await vi.waitFor(() => {
    expect(one('article').textContent).toContain('cast of the holotype');
  });
  expect(document.querySelector('article img')).toBeNull();
  change('input', 'AM F.64471', 'input');
  expect(one('article').textContent).toContain('Meiolania');
});

it('retains a unique museum image, creator, rights and source on every Sydney gallery card', () => {
  const previews = new Set<string>();
  for (const hit of sydneyGallery()) {
    const article = hit.render();
    const src = article.querySelector('img')?.src ?? '';
    expect(src).toMatch(/^https:\/\/media\.australian\.museum\/media\/dd\//);
    previews.add(src);
    expect(article.querySelector('small')?.textContent).toMatch(/^.+ · © Australian Museum$/);
    expect(article.querySelector<HTMLAnchorElement>('.source-direct')?.href).toMatch(
      /^https:\/\/australian\.museum\/learn\//,
    );
  }
  expect(previews.size).toBe(67);
});
