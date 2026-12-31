// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { afterEach, expect, it, vi } from 'vitest';
import { by, zero, mark, type Victoria } from '../data/australianFossils';
import { atlasHits, victoriaHits } from './museumRecords';
import { countries, regions, countryOf } from './museumMap';
import { galleryHits } from './fossilGallery';
import { sydneyGallery } from './sydneyGallery';
import { openSawfly } from './sydneyFossils';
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
  expect(fetchJson).toHaveBeenCalledTimes(3);
  expect(fetchJson).toHaveBeenCalledWith('public/data/australian-fossils/illustrated.json');
  expect(one('.au-grid').textContent).toContain('McCurry');
  expect(one('.au-grid').textContent).toContain('Patagotitan');
  expect(one('.au-grid').textContent).toContain('Lucy');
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

it('searches by holder and catalogue number, including Winton dinosaur specimens', async () => {
  openAustralianMuseums(context);
  one('button[title="Western Australian Museum"]').click();
  await vi.waitFor(() => {
    expect(one('article').textContent).toContain('Western Australian Museum');
  });
  change('input', '66.3.65', 'input');
  expect(one('article').textContent).toContain('Potorous');
  expect(one('article a').getAttribute('href')).toMatch(/dr2289$/);
  change('input', '', 'input');
  change('select[aria-label="Museum city"]', 'Winton');
  await vi.waitFor(() => {
    expect(one('article').textContent).toContain('Diamantinasaurus');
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
  expect(one('.au-grid').textContent).toContain('McCurry');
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
    expect(one('[role=status]').textContent).toBe('1–12 of 32');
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
        url.endsWith('museums.json')
          ? { ...header, names: {} }
          : url.endsWith('atlas.json')
            ? { ...header, occurrences: [] }
            : url.includes('world-fossils')
              ? { ...header, records: [] }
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
  change('select[aria-label="Museum city"]', 'Perth');
  change('select[aria-label="Museum city"]', '');
  await vi.waitFor(() => {
    expect(one('article').textContent).toContain('P 7');
  });
  expect(fetchJson).toHaveBeenCalledTimes(4);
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

it('maps collections separately from Gobi localities and preserves each image credit', async () => {
  openAustralianMuseums(context);
  one('.au-regions button:first-child').click();
  await vi.waitFor(
    () => {
      expect(one('.au-grid').textContent).toContain('Linhevenator');
    },
    { timeout: 5000 },
  );
  expect(one('article').textContent).toContain('Inner Mongolia, China');
  expect(one('[role=status]').textContent).toContain('of 28');
  expect(one('article img').getAttribute('src')).toContain('3168428-1.jpg');
  expect(one('article .source-direct').getAttribute('href')).toContain(
    'PMC3168428/#pone-0022916-g001',
  );
  expect(one('article small').textContent).toMatch(/^Xu .*Fig\. 1/);
  one('button[title="American Museum of Natural History"]').click();
  await vi.waitFor(() => {
    expect(one('article').textContent).toContain('Velociraptor');
  });
  expect(one('article').textContent).toContain('AMNH 6515');
  expect(one('article .source-direct').getAttribute('href')).toContain('commons.wikimedia.org');
  change('input', 'PV R 37610', 'input');
  change('select[aria-label="Museum city"]', 'London');
  await vi.waitFor(() => {
    expect(one('article').textContent).toContain('Estesia');
  });
  expect(one('article').textContent).toContain('Mongolia');
  expect(one('article h3 a').getAttribute('href')).toContain('data.nhm.ac.uk/object/');
  one('.au-regions button:first-child').click();
  expect(one('button[title="Australian Museum"]').hidden).toBe(false);
});

it('retains reported image rights and local files for the published plates', () => {
  for (const hit of galleryHits('public/')) {
    const article = hit.render();
    const src = article.querySelector('img')?.getAttribute('src') ?? '';
    if (!src.startsWith('https://')) {
      const bytes = readFileSync(src);
      if (src.endsWith('.webp')) expect(bytes.toString('ascii', 8, 12)).toBe('WEBP');
      else expect(bytes.subarray(0, 2).toString('hex')).toBe('ffd8');
    }
    if (!src.startsWith('https://'))
      expect(article.querySelector('small a')?.getAttribute('href')).toMatch(
        /^https:\/\/doi\.org\/10\./,
      );
    expect(article.querySelector('small a:last-child')?.getAttribute('href')).toContain(
      'creativecommons.org',
    );
    expect(article.querySelector('small')?.textContent).toMatch(/CC BY|CC0|Public domain/);
    expect(article.textContent).not.toContain('undefined');
  }
});

it('opens regional collection sources and distinguishes replicas', async () => {
  openAustralianMuseums(context);
  one('button[title="Age of Fishes Museum"]').click();
  await vi.waitFor(() => {
    expect(one('.au-grid').textContent).toContain('F.96903');
  });
  expect(one('article h3 a').getAttribute('href')).toContain('canowindra-fish-fossils-case');
  one('button[title="Flinders Discovery Centre"]').click();
  await vi.waitFor(() => {
    expect(one('article').textContent).toContain('replica');
  });
  change('select[aria-label="Collection country"]', 'Mongolia');
  expect(one('button[aria-label="Ulaanbaatar"]').hidden).toBe(false);
  expect(one('button[aria-label="Hughenden"]').hidden).toBe(true);
});

it('separates New York photo rights from the two catalogue licences', async () => {
  openAustralianMuseums(context);
  change('select[aria-label="Museum city"]', 'New York');
  change('input', 'Healdia cuneata', 'input');
  await vi.waitFor(() => {
    expect(one('.au-grid').textContent).toContain('CC BY-NC-SA 4.0');
  });
  expect(one('article').textContent).toContain('Data CC0');
  expect(one('article .source-direct').getAttribute('href')).toContain('gbif.org/occurrence/');
  change('input', 'Ammonites Colorado', 'input');
  await vi.waitFor(() => {
    expect(one('.au-grid').textContent).toContain('Data CC BY-NC 4.0');
  });
});

it('filters by collection country and keeps southern hemisphere museums on the world map', async () => {
  const fetchJson = vi.fn(context.fetchJson);
  openAustralianMuseums({ ...context, fetchJson });
  const country = 'select[aria-label="Collection country"]';
  const city = 'select[aria-label="Museum city"]';
  expect(one('button[aria-label="Trelew"]').hidden).toBe(false);
  expect(one('button[aria-label="Sydney"]').hidden).toBe(false);
  change(country, 'Chile');
  expect(one(city).textContent).toContain('Santiago');
  expect(one(city).textContent).not.toContain('Sydney');
  change(city, 'Santiago');
  await vi.waitFor(() => {
    expect(one('.au-grid').textContent).toContain('Atacamatitan');
  });
  expect(one('.au-grid').textContent).toContain('Arackar');
  expect(one('article .source-direct').getAttribute('href')).toContain('Arackar_vetrebrae');
  expect(one('article small').textContent).toContain('Mediabanco Agencia');
  expect(fetchJson).toHaveBeenCalledTimes(3);
  one('.au-regions button:nth-child(2)').click();
  await vi.waitFor(() => {
    expect(one('.au-grid').textContent).toContain('Stegouros');
  });
  expect(one('.au-grid').textContent).toContain('Patagotitan');
  expect(one(city).textContent).toContain('Trelew');
  one('.au-regions button:last-child').click();
  await vi.waitFor(() => {
    expect(one('.au-grid').textContent).toContain('Argentinosaurus');
  });
  expect(one('.au-grid').textContent).toContain('Arackar');
  expect(one('.au-grid').textContent).not.toContain('Stegouros');
  change(country, 'Argentina');
  change(city, 'Trelew');
  await vi.waitFor(() => {
    expect(one('.au-grid').textContent).toContain('MPEF-PV 3400');
  });
  expect(one('article small').textContent).toContain('Gastón Cuello');
});

it('narrows the world browser to European collections and links Oxford fossils to the images and museum', async () => {
  openAustralianMuseums(context);
  const country = 'select[aria-label="Collection country"]';
  const city = 'select[aria-label="Museum city"]';
  change(country, 'Europe');
  expect(one('.au-map').style.backgroundSize).not.toBe('100% auto');
  expect(one(city).textContent).toContain('Berlin');
  expect(one(city).textContent).toContain('London');
  expect(one(city).textContent).not.toContain('Sydney');
  expect(one('button[aria-label="Oxford"]').hidden).toBe(false);
  expect(one('button[aria-label="New York"]').hidden).toBe(true);
  await vi.waitFor(() => {
    expect(one('.au-grid').textContent).toContain('Archaeopteryx');
  });
  change(city, 'Oxford');
  await vi.waitFor(() => {
    expect(one('.au-grid').textContent).toContain('Megalosaurus');
  });
  expect(one('article h3').textContent).toContain('Eustreptospondylus');
  expect(one('article .source-direct').getAttribute('href')).toContain(
    'Eustreptospondylus_skull_fragments',
  );
  expect(one('article small').textContent).toContain('the paleobear');
  expect(one('aside a').getAttribute('href')).toContain('oumnh.ox.ac.uk');
  expect(one('article p a').getAttribute('href')).toContain('oumnh.ox.ac.uk');
  change(country, 'Germany');
  change(city, 'Berlin');
  await vi.waitFor(() => {
    expect(one('.au-grid').textContent).toContain('Giraffatitan');
  });
  expect(one('.au-grid').textContent).toContain('Tanzania');
  expect(one('.au-grid').textContent).not.toContain('Oxford');
});

it('maps every collection country once and resolves gallery holders', () => {
  expect(Object.values(regions).flat().sort()).toEqual(countries);
  for (const hit of galleryHits('public/')) expect(countryOf(hit.code)).not.toBe('');
  expect(countryOf('Kronosaurus Korner')).toBe('Australia');
});

it('shows early hominins and separates Olduvai casts from Tanzanian holdings', async () => {
  openAustralianMuseums(context);
  one('.au-regions button:nth-child(3)').click();
  await vi.waitFor(() => {
    expect(one('.au-grid').textContent).toContain('Lucy');
  });
  expect(one('.au-grid').textContent).toContain('Turkana Boy');
  change('select[aria-label="Collection country"]', 'Tanzania');
  await vi.waitFor(() => {
    expect(one('.au-grid').textContent).toContain('OH 65');
  });
  expect(one('.au-grid').textContent).toContain('Laetoli');
  expect(one('.au-grid').textContent).toContain('skull cast');
  expect(one('.au-grid').textContent).not.toContain('Lucy');
  one('button[aria-label="Arusha"]').click();
  await vi.waitFor(() => {
    expect(one('article h3 a').getAttribute('href')).toBe(
      'https://olduvai-paleo.org/specimen/oh-65/',
    );
  });
  expect(one('article').textContent).toContain('Upper jaw');
});

it('shows credited Life specimens alongside gallery photos in New Haven', async () => {
  openAustralianMuseums(context);
  change('select[aria-label="Museum city"]', 'New Haven');
  await vi.waitFor(() => {
    expect(one('.au-grid .life-museum-held').textContent).toContain('Yale');
  });
  expect(one('.life-museum .source-direct').getAttribute('href')).toMatch(/^https:/);
  expect(one('.life-museum-credit').getAttribute('href')).toContain('creativecommons.org');
  expect(one('.life-museum a[href*="gbif.org/occurrence/"]')).toBeTruthy();
  expect(one('.au-grid').textContent).toContain('Brontosaurus');
});

it.each(['', 'am-f145093-4f', 'am-f145094-5ef', 'am-f145093-5ef-extra'])(
  'does not approximate an unknown evidence key %s',
  (key) => {
    openSawfly(context.base, key);
    expect(one('dialog').textContent).toContain('unavailable');
    expect(document.querySelector('img, a')).toBeNull();
    one('.famous-close').click();
    expect(document.querySelector('dialog[open]')).toBeNull();
  },
);

it('keeps a readable citation and direct source if the plate or clipboard is unavailable', () => {
  vi.stubGlobal('isSecureContext', false);
  try {
    openSawfly(context.base, 'am-f145093-4e');
    expect(one('section').textContent).toContain('Fig. 4E');
    one('button[aria-pressed=false]').click();
    one('section img').dispatchEvent(new Event('error'));
    expect(one('section').textContent).toContain('Image unavailable');
    expect(one('section').textContent).toContain('Fig. 5E–F');
    expect(one('.source-direct').getAttribute('href')).toMatch(/#F5$/);
    expect(one('section > a').getAttribute('href')).toMatch(/#life-evidence=am-f145093-5ef$/);
    expect(document.querySelector('img')).toBeNull();
  } finally {
    vi.unstubAllGlobals();
  }
});
