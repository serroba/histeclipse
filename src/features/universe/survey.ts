import { comovingDistance } from '../../astro/expansion';
import type { Galaxy, Survey } from '../../data/survey';
import { element } from '../../ui/dom';
import { citedParagraph } from '../../ui/citedText';
import type { ViewState } from '../../state/viewState';
import { plot, type Tile } from './webPlot';
import './survey.css';

export { loadSurvey } from '../../data/survey';

/** What of the survey is selected, as the address keeps it. */
interface Position {
  cosmos: string;
  ageGyr: number | null;
  cosmicScale: ViewState['cosmicScale'];
}

const count = (value: number) => value.toLocaleString('en-US');
function button(text: string, click: () => void) {
  const node = element('button', { type: 'button' }, text);
  node.addEventListener('click', click);
  return node;
}
function skyLabel(sky: number) {
  return String(130 + 20 * sky) + '–' + String(150 + 20 * sky) + '°';
}
function depthLabel(depth: number) {
  return String((depth + 1) / 10) + '–' + String((depth + 2) / 10);
}
function link(tile?: Tile, id?: string): Position {
  const region = tile ? '-' + String(tile.sky) + '-' + String(tile.depth) : '';
  return {
    cosmos: 'desi' + region + (id !== undefined ? '-' + id : ''),
    ageGyr: null,
    cosmicScale: 'physical',
  };
}

function guide() {
  return element(
    'details',
    { class: 'web-guide' },
    element('summary', {}, 'Survey limits, methods and credits'),
    element(
      'p',
      {},
      'Each bright dot marks one galaxy in the interactive strip. We use right ascension (RA), declination (−5° to +5°) and distance inferred from redshift (z). The ring marks your selection. Sizes are symbolic.',
    ),
    element(
      'p',
      {},
      'The interactive strip covers RA 130° to 230° and z 0.1 to 0.4 in the North Galactic Cap catalogue. Fainter dots sample the wider Bright Galaxy Survey in both Galactic caps. Within it, gaps can reflect survey coverage, selection or sampling. Blank areas alone do not identify cosmic voids.',
    ),
    element(
      'p',
      {},
      'The overview samples 4,096 targets by a stable ordering of their IDs. Each window includes every selected galaxy in its bounds. A phone shows up to 2,048 at once. Use Next batch to see more.',
    ),
    citedParagraph(
      'Distances today are estimates in the [Planck](planck2018Cosmology) flat ΛCDM approximation used in Cosmic expansion. A galaxy’s own motion can shift its measured redshift.',
    ),
    citedParagraph(
      'Adapted from the [DESI Collaboration, DR1](desiDR1) Bright Galaxy Survey, CC BY 4.0. Histeclipse selected a strip, sampled the overview and calculated distances.',
    ),
    element(
      'a',
      {
        href: 'https://serroba.github.io/histeclipse-universe/desi.html#acknowledgments',
        target: '_blank',
        rel: 'noopener noreferrer',
      },
      'DESI acknowledgements and data selection ↗',
    ),
  );
}

function windows(tiles: Tile[], open: (tile?: Tile) => void) {
  const sky = element('select', { 'aria-label': 'Right ascension' });
  const depth = element('select', { 'aria-label': 'Redshift range' });
  for (let i = 0; i < 5; i++) sky.append(element('option', { value: String(i) }, skyLabel(i)));
  for (let i = 0; i < 3; i++) depth.append(element('option', { value: String(i) }, depthLabel(i)));
  const current = () =>
    tiles.find((t) => t.sky === Number(sky.value) && t.depth === Number(depth.value));
  const go = button('Explore region', () => {
    open(current());
  });
  const back = button('Overview', () => {
    open();
  });
  const heading = element('h3');
  let active: Tile | undefined;
  let busy = false;
  const root = element(
    'section',
    { class: 'web-window' },
    heading,
    element(
      'div',
      { class: 'web-options' },
      element('label', {}, 'Right ascension', sky),
      element('label', {}, 'Redshift', depth),
    ),
    element('div', { class: 'web-options' }, go, back),
  );
  function update() {
    const tile = current();
    go.disabled = busy || tile === active;
    if (tile)
      go.textContent =
        tile === active ? 'Current region' : 'View ' + count(tile.count) + ' galaxies';
  }
  sky.onchange = depth.onchange = update;
  return {
    root,
    loading(value: boolean) {
      busy = value;
      back.disabled = !active && !busy;
      update();
    },
    focus(ra: number, z: number, tile?: Tile) {
      active = tile;
      back.disabled = !active && !busy;
      heading.textContent = active ? 'Switch regions' : 'Explore a smaller region';
      sky.value = String(Math.floor((ra - 130) / 20));
      depth.value = String(z < 0.2 ? 0 : z < 0.3 ? 1 : 2);
      update();
    },
  };
}

function selection(step: (n: number) => void) {
  const id = element('strong');
  const redshift = element('strong');
  const coords = element('strong');
  const inferred = element('strong');
  const index = element('span');
  const previous = button('‹', () => {
    step(-1);
  });
  const next = button('›', () => {
    step(1);
  });
  previous.setAttribute('aria-label', 'Previous galaxy');
  next.setAttribute('aria-label', 'Next galaxy');
  const pager = element('div', { class: 'web-pager' }, previous, index, next);
  const body = element(
    'div',
    { 'aria-live': 'polite' },
    element('div', { class: 'web-id' }, 'DESI ', id),
    element(
      'dl',
      {},
      element('dt', {}, 'RA, Dec'),
      element('dd', {}, coords),
      element('dt', {}, 'Measured z'),
      element('dd', {}, redshift),
      element('dt', {}, 'Distance today'),
      element('dd', {}, inferred),
    ),
    element('small', {}, 'Model estimate in billion light-years'),
  );
  return {
    root: element('section', { class: 'web-target' }, pager, body),
    show(row: Galaxy, i: number, length: number) {
      const [key, ra, dec, z] = row;
      index.textContent = 'Galaxy ' + count(i + 1) + ' of ' + count(length);
      id.textContent = key;
      redshift.textContent = z.toFixed(6);
      coords.textContent = ra.toFixed(3) + '°, ' + dec.toFixed(3) + '°';
      inferred.textContent = '≈ ' + comovingDistance(z).toFixed(2);
    },
  };
}

function layout(
  host: HTMLElement,
  data: Survey,
  open: (tile?: Tile) => void,
  pick: (i: number) => void,
  step: (n: number) => void,
  invalidate: () => void,
) {
  const chart = plot(pick, invalidate);
  const target = selection(step);
  const menu = windows(data.tiles, open);
  const title = element('strong');
  const subtitle = element('span');
  const status = element('div', { role: 'status', class: 'web-status' });
  const legend = element(
    'div',
    { class: 'web-key' },
    'Redshift',
    ...[0, 1, 2].map((d) => element('span', {}, depthLabel(d))),
  );
  const batch = button('Next batch', () => {
    step(0);
  });
  const caption = element('p', { class: 'web-caption' });
  const region = element('div', { class: 'web-stage' }, legend);
  const head = element('div', { class: 'web-intro' }, element('div', {}, title, subtitle), batch);
  target.root.tabIndex = 0;
  target.root.setAttribute('aria-label', 'Selected galaxy. Browse with left and right arrow keys.');
  target.root.onkeydown = (event) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.stopPropagation();
      event.preventDefault();
      step(event.key === 'ArrowRight' ? 1 : -1);
    }
  };
  host.replaceChildren(
    element('div', { class: 'web-main' }, head, region, caption),
    element('div', { class: 'web-side' }, target.root, menu.root, status),
    guide(),
  );
  return { chart, menu, target, status, title, subtitle, batch, caption };
}

function display(
  ui: ReturnType<typeof layout>,
  total: number,
  active: Tile | undefined,
  rows: Galaxy[],
  index: number,
  limit: number,
) {
  const row = rows[index];
  if (!row) return;
  ui.batch.hidden = rows.length <= limit;
  const start = Math.floor(index / limit) * limit;
  const page = rows.slice(start, start + limit);
  ui.chart.show(page, index - start);
  ui.target.show(row, index, rows.length);
  ui.menu.focus(row[1], row[3], active);
  const scope = active
    ? 'RA ' + skyLabel(active.sky) + ' · z ' + depthLabel(active.depth)
    : 'DESI DR1 · Bright Galaxy Survey';
  ui.title.textContent = scope;
  ui.caption.textContent = active
    ? 'The survey is filtered to this region. Drag to turn it or zoom to change scale.'
    : 'Pick a galaxy to explore its region. Gaps can reflect survey coverage.';
  ui.subtitle.textContent = active
    ? (page.length === rows.length
        ? ''
        : count(start + 1) + '–' + count(start + page.length) + ' of ') +
      count(rows.length) +
      ' galaxies'
    : count(page.length) + ' shown · ' + count(total) + ' in the strip';
}

function requested(key: string, tiles: Tile[]) {
  const match = /^desi(?:-([0-4])-([0-2]))?(?:-([0-9]{17}))?$/.exec(key);
  const tile = tiles.find((t) => t.sky === Number(match?.[1]) && t.depth === Number(match?.[2]));
  return { tile, id: match?.[3] };
}

function keepTarget(tile: Tile | undefined, row: Galaxy | undefined, overview: Galaxy[]) {
  if (!row) return undefined;
  const [id, ra, , z] = row;
  if (!tile) return overview.some((point) => point[0] === id) ? id : undefined;
  return Math.floor((ra - 130) / 20) === tile.sky &&
    z >= (tile.depth + 1) / 10 &&
    z < (tile.depth + 2) / 10
    ? id
    : undefined;
}

function advance(selected: number, delta: number, size: number, limit: number) {
  if (delta !== 0) return (selected + delta + size) % size;
  const next = (Math.floor(selected / limit) + 1) * limit;
  return next >= size ? 0 : next;
}

export function createSurvey(
  host: HTMLElement,
  data: Survey,
  choose: (position: Position) => void,
  invalidate: () => void,
): Pick<ReturnType<typeof plot>, 'draw' | 'hit'> & {
  render(key: string): void;
  snapshot(): Position;
  selectedGalaxy(): Galaxy | undefined;
  dispose(): void;
} {
  const limit = window.matchMedia('(max-width: 740px)').matches ? 2048 : 6000;
  let request = 0;
  let active: Tile | undefined;
  let rows = data.rows;
  let selected = 0;
  const ui = layout(
    host,
    data,
    (tile) => {
      void open(tile, keepTarget(tile, rows[selected], data.rows));
    },
    (index) => {
      pick(Math.floor(selected / limit) * limit + index);
    },
    (delta) => {
      pick(advance(selected, delta, rows.length, limit));
    },
    invalidate,
  );

  function snapshot() {
    return link(active, rows[selected]?.[0]);
  }
  function pick(index: number, commit = true) {
    selected = index;
    display(ui, data.total, active, rows, index, limit);
    if (commit) choose(snapshot());
  }
  async function open(tile?: Tile, id?: string, commit = true) {
    const token = ++request;
    ui.menu.loading(!!tile);
    ui.status.textContent = tile ? 'Loading this region…' : '';
    try {
      const next = tile ? await data.load(tile.id) : data.rows;
      if (token !== request) return;
      active = tile;
      rows = next;
      const index = id !== undefined ? rows.findIndex((row) => row[0] === id) : 0;
      ui.status.textContent =
        index < 0 ? 'Target outside this region. Showing its first galaxy.' : '';
      ui.menu.loading(false);
      pick(Math.max(0, index), commit);
    } catch {
      if (token !== request) return;
      ui.menu.loading(false);
      const retry = button('Retry region', () => {
        void open(tile, id);
      });
      ui.status.replaceChildren('Region unavailable. Still showing the previous view. ', retry);
    }
  }
  return {
    draw: ui.chart.draw,
    hit: ui.chart.hit,
    render(key: string) {
      const { tile, id } = requested(key, data.tiles);
      if (tile) pick(0, false);
      void open(tile, id, false);
    },
    snapshot,
    selectedGalaxy: () => rows[selected],
    dispose() {
      request++;
    },
  };
}
