import { WorldFossilsSchema } from '../data/worldFossils';
import { worldHits } from './worldRecords';
import { galleryHits, regionalHits } from './fossilGallery';
import { dinosaurDisplays, dinosaurSpecimens } from './sydneyDinosaurs';
import { sydneyGallery, sydneyHoldings } from './sydneyGallery';
import { sydneyFossils } from './sydneyFossils';
import { AustralianAtlasSchema, AustralianFossilsSchema } from '../data/australianFossils';
import { getJson, type Fetch } from '../util/fetchJson';
import { element } from './dom';
import { museumMap, places } from './museumMap';
import { brisbaneTrilobite, atlasHits, fold, victoriaHits, type Hit } from './museumRecords';
import './australianMuseums.css';

interface Context {
  base: string;
  fetchJson: Fetch;
}
const size = 12;

function sydneyRecords(all: boolean): Hit[] {
  const images = sydneyGallery();
  return all ? [...images, ...dinosaurSpecimens(), ...sydneyHoldings()] : images;
}

function control(label: string, action: () => void): HTMLButtonElement {
  const button = element('button', { type: 'button' }, label);
  button.addEventListener('click', action);
  return button;
}

function controls() {
  const search = element('input', {
    type: 'search',
    placeholder: 'Name, place, period or catalogue number',
    'aria-label': 'Search fossil collections',
  });
  const city = element(
    'select',
    { 'aria-label': 'Museum city' },
    element('option', { value: '' }, 'All collections'),
    ...places.map((place) => element('option', { value: place.city }, place.city)),
  );
  const filter = element(
    'select',
    { 'aria-label': 'Records to show' },
    element('option', { value: 'photos' }, 'With images'),
    element('option', { value: 'all' }, 'All records'),
  );
  const status = element('span', { role: 'status' });
  const grid = element('div', { class: 'au-grid' });
  const close = element(
    'button',
    { type: 'button', class: 'famous-close', 'aria-label': 'Close Fossil collections' },
    '×',
  );
  const dialog = element(
    'dialog',
    { class: 'famous-dialog au-museums', 'aria-label': 'Fossil collections' },
    element('header', { class: 'famous-header' }, element('h2', {}, 'Fossil collections'), close),
  );
  close.addEventListener('click', () => {
    dialog.close();
  });
  dialog.addEventListener(
    'close',
    () => {
      dialog.remove();
    },
    { once: true },
  );
  return { dialog, search, city, filter, status, grid };
}

function pages(
  { dialog, search, status, grid }: ReturnType<typeof controls>,
  stories?: Promise<ReadonlyMap<string, () => void>>,
) {
  let available: Hit[] = [];
  let matches: Hit[] = [];
  let start = 0;

  let actions: ReadonlyMap<string, () => void> = new Map();
  const previous = control('Previous', () => {
    start -= size;
    render();
  });
  const next = control('Next', () => {
    start += size;
    render();
  });
  function render(): void {
    previous.disabled = start === 0;
    next.disabled = start + size >= matches.length;
    const count = matches.length;
    status.textContent =
      count === 0
        ? 'No matching records'
        : String(start + 1) +
          '–' +
          String(Math.min(start + size, count)) +
          ' of ' +
          count.toLocaleString('en-AU');
    grid.replaceChildren(
      ...matches.slice(start, start + size).map((hit) => {
        const article = hit.render();
        const tell = actions.get(hit.genus);
        if (tell)
          article.append(
            control('Explore genus ' + hit.genus + ' on globe', () => {
              dialog.close();
              tell();
            }),
          );
        return article;
      }),
    );
    grid.scrollTop = 0;
  }
  function find(): void {
    const term = fold(search.value);
    matches = term ? available.filter((hit) => hit.query.includes(term)) : available;
    start = 0;
    render();
  }
  void stories?.then((found) => {
    actions = found;
    if (dialog.open && available.length) render();
  });

  search.addEventListener('input', find);
  return {
    previous,
    next,
    set: (hits: Hit[]) => {
      available = hits;
      find();
    },
  };
}

function sources(context: Context) {
  const path = context.base + 'data/australian-fossils/';
  const cache = new Map<string, Promise<Hit[]>>();
  function records(file: string): Promise<Hit[]> {
    const cached = cache.get(file);
    if (cached) return cached;
    const world = file.startsWith('world-');
    const url =
      (world ? context.base + 'data/world-fossils/' + file.slice(6) : path + file) + '.json';
    const pending = world
      ? getJson(context.fetchJson, url, WorldFossilsSchema).then(worldHits)
      : file === 'atlas'
        ? getJson(context.fetchJson, url, AustralianAtlasSchema).then(atlasHits)
        : getJson(context.fetchJson, url, AustralianFossilsSchema).then((data) =>
            victoriaHits(data, context.base),
          );
    cache.set(file, pending);
    return pending;
  }

  return { records, cache };
}

function batchesFor(
  base: string,
  place: (typeof places)[number] | undefined,
  all: boolean,
  records: (file: string) => Promise<Hit[]>,
): Promise<Hit[]>[] {
  const include = (code: string): boolean => !place || place.codes.includes(code);
  const batches: Promise<Hit[]>[] = [];
  if (include('AM')) batches.push(Promise.resolve([...sydneyFossils(base), ...dinosaurDisplays()]));
  if (include('QM')) batches.push(Promise.resolve([brisbaneTrilobite()]));
  if (include('AM')) batches.push(Promise.resolve(sydneyRecords(all)));
  batches.push(Promise.resolve(galleryHits(base)));
  if (all && (!place || place.lat < 0))
    batches.push(Promise.resolve(regionalHits()), records('atlas'));
  if (include('NMV')) batches.push(records(all ? 'catalogue' : 'illustrated'));
  if (include('AMNH') || include('NHMUK'))
    batches.push(records(all ? 'world-catalogue' : 'world-illustrated'));
  return batches;
}

/** The full Victoria catalogue is only requested for searches beyond the illustrated records. */
export function openAustralianMuseums(
  context: Context,
  query = '',
  stories?: Promise<ReadonlyMap<string, () => void>>,
): void {
  const ui = controls();
  const { dialog, search, city, filter, status, grid } = ui;
  const { records, cache } = sources(context);
  const { previous, next, set } = pages(ui, stories);
  let generation = 0;
  function load(): void {
    const current = ++generation;
    const place = places.find((p) => p.city === city.value);
    map.show(place);
    const batches = batchesFor(context.base, place, filter.value === 'all', records);
    set([]);
    retry.hidden = true;
    status.textContent = 'Loading collections…';
    void Promise.allSettled(batches).then((results) => {
      if (current !== generation || !dialog.open) return;
      set(
        results.flatMap((result) =>
          result.status === 'fulfilled'
            ? result.value.filter((hit) => !place || place.codes.includes(hit.code))
            : [],
        ),
      );
      if (results.some((result) => result.status === 'rejected')) {
        cache.clear();
        retry.hidden = false;
      }
    });
  }
  const map = museumMap(
    (place) => {
      city.value = place.city;
      if (search.value === 'Gobi Desert') search.value = '';
      filter.value =
        place.codes.includes('NMV') || place.codes.includes('AM') || place.codes.includes('QM')
          ? 'photos'
          : 'all';
      load();
    },
    () => {
      city.value = '';
      search.value = 'Gobi Desert';
      filter.value = 'photos';
      load();
    },
  );
  search.value = query;
  if (query) filter.value = 'all';

  city.addEventListener('change', () => {
    if (search.value === 'Gobi Desert') search.value = '';
    filter.value = 'all';
    load();
  });
  filter.addEventListener('change', load);
  const retry = control('Some records unavailable. Retry', load);
  const main = element(
    'section',
    {},
    element('div', { class: 'au-filters' }, search, city, filter),
    element('nav', { 'aria-label': 'Collection pages' }, status, previous, next),
    retry,
    grid,
  );
  map.root.append(
    element(
      'p',
      {},
      'Records may overlap across sources. Genus links show related finds, not the location of this specimen.',
    ),
  );
  dialog.append(element('div', { class: 'au-layout' }, map.root, main));
  document.body.append(dialog);
  dialog.showModal();
  load();
}
