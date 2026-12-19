import { CMB_AGE, TODAY, expansionAt } from '../../astro/expansion';
import { loadLandmarks } from '../../data/scientificSources';
import type { DisplayState } from '../../state/slices/display';
import { element } from '../../ui/dom';
import { citedParagraph } from '../../ui/citedText';
import type { Fetch } from '../../util/fetchJson';
import { clock, elapsed } from './clock';
import { cosmicSlice, microwave, type Emitter } from './slice';
import './expansion.css';

type Catalogue = Awaited<ReturnType<typeof loadLandmarks>>;
type Scale = DisplayState['cosmicScale'];
interface Position {
  cosmos: string;
  ageGyr: number;
  cosmicScale: Scale;
}
type Choose = (position: Position) => void;
interface ExpansionViewer {
  render: (id: string, ageGyr: number | null, scale: Scale) => void;
  snapshot: () => Position;
  dispose: () => void;
}

function explanation() {
  return element(
    'details',
    { class: 'cosmos-notes' },
    element('summary', {}, 'How the model works & sources'),
    element(
      'p',
      {},
      'This slice follows one line of sight. “Us” marks our location through time. Every observer has their own horizon. The blue circle shows how far a signal could have come since the start of the model. Space can continue beyond it.',
    ),
    citedParagraph(
      'The dashed violet ring follows the matter where the cosmic microwave background (CMB) we see today last scattered. The universe became transparent gradually. We use one representative redshift, 1089.8, from [Planck](planck2018Cosmology). See [NASA’s explanation](nasaWebbBigBang).',
    ),
    citedParagraph(
      'In physical distances the grid expands. In comoving distances the grid stays fixed at today’s spacing. Light always moves locally towards us at light speed, even when the distance to it grows as space expands. See [Davis & Lineweaver 2004](davis2004Horizons) and [Hogg 1999](hogg1999Distances).',
    ),
    element(
      'p',
      {},
      'The grid marks regions of space. The markers are symbolic, with an illustrative direction. Bound systems such as galaxies do not expand with the grid. We cannot see the present appearance of a distant galaxy.',
    ),
    element(
      'p',
      {},
      'Flat ΛCDM · H₀ 67.66 km/s/Mpc · matter 0.3111 · effective radiation 0.0000914. Results depend on the cosmology and redshift. This approximation omits local motion and detailed neutrino physics. Rounding does not represent the measurement uncertainty.',
    ),
    element(
      'a',
      {
        href: 'https://github.com/serroba/histeclipse/blob/main/docs/cosmic-expansion.md',
        target: '_blank',
        rel: 'noopener noreferrer',
      },
      'Calculations and checks ↗',
    ),
  );
}

function discovery(item: Emitter, data: Catalogue | undefined) {
  const record = data?.records.find((entry) => entry.id === item.id);
  if (!record)
    return citedParagraph(
      'The [cosmic microwave background](nasaWebbBigBang) reaches us from every direction. Follow one ray from the violet shell.',
    );
  return element(
    'p',
    {},
    element(
      'a',
      { href: record.reference, target: '_blank', rel: 'noopener noreferrer' },
      'Measured z = ' + String(record.redshift) + ' ↗',
    ),
    ' · Light left at ',
    elapsed(record.ageGyr),
    ' and travelled for about ',
    record.lookbackGyr.toFixed(2),
    ' billion years.',
  );
}

function moment(age: number, item: Emitter, todayGrid: boolean) {
  if (age === TODAY)
    return (
      'The light arrives here today. The source region is now about ' +
      item.comovingGly.toFixed(1) +
      ' billion light-years away.'
    );
  if (!todayGrid && age < 0.1)
    return 'At this age the markers overlap. Choose Comoving to see the same regions on today’s grid.';
  if (age < item.ageGyr)
    return 'Before emission. The diamond tracks the source region. The galaxy may not yet exist.';
  if (age === item.ageGyr) return 'Emission. Move forward in time to follow this light towards us.';
  if (todayGrid)
    return 'The grid holds still at today’s spacing. The light moves towards us across it.';
  return 'The source region moves farther away as space expands. Even light travelling towards us can get farther away at first.';
}

function scene() {
  const slice = cosmicSlice();
  const select = element(
    'select',
    { 'aria-label': 'Source of the light' },
    element('option', { value: 'cmb' }, microwave.name),
  );
  const evidence = element('div', { class: 'cosmos-evidence' });
  const notice = element('div', { role: 'status', class: 'cosmos-notice' });
  const caption = element('p', { class: 'cosmos-moment' });
  const physical = element('button', { type: 'button' }, 'Physical');
  const comoving = element('button', { type: 'button' }, 'Comoving');
  const mode = element(
    'div',
    { class: 'cosmos-mode', role: 'group', 'aria-label': 'Distance scale' },
    physical,
    comoving,
  );
  const description = explanation();
  const extra = element('div');
  description.append(extra);
  const info = element(
    'section',
    { class: 'cosmos-info' },
    mode,
    slice.distances,
    caption,
    description,
  );
  const source = element(
    'div',
    { class: 'cosmos-source' },
    element('label', {}, 'Follow the light from', select),
    evidence,
    notice,
  );
  function draw(age: number, item: Emitter, todayGrid: boolean) {
    physical.setAttribute('aria-pressed', String(!todayGrid));
    comoving.setAttribute('aria-pressed', String(todayGrid));
    slice.draw(age, item, todayGrid);
    const text = moment(age, item, todayGrid);
    if (caption.textContent !== text) caption.textContent = text;
  }
  const scale = element('span', { class: 'cosmos-scale' });
  slice.stage.append(scale);
  return {
    info,
    source,
    stage: slice.stage,
    select,
    notice,
    extra,
    evidence,
    onMode(change: (scale: Scale) => void) {
      physical.onclick = () => {
        change('physical');
      };
      comoving.onclick = () => {
        change('comoving');
      };
    },
    draw(age: number, item: Emitter, scaleMode: Scale) {
      draw(age, item, scaleMode === 'comoving');
      scale.textContent = 'Scale factor ' + expansionAt(age).scale.toFixed(4);
    },
  };
}

function epochs(change: Choose, ui: ReturnType<typeof scene>) {
  let age = 7;
  let cosmicScale: Scale = 'physical';
  let wanted = 'jades-gs-z14-0';
  let source = microwave;
  let data: Catalogue | undefined;
  const time = clock({ age: () => age, update }, () => source.ageGyr);
  function update(next: number, commit: boolean) {
    age = Math.max(CMB_AGE, Math.min(TODAY, next));
    time.draw();
    ui.draw(age, source, cosmicScale);
    if (commit) change({ cosmos: wanted, ageGyr: age, cosmicScale });
  }
  function show() {
    source = data?.records.find((item) => item.id === wanted) ?? microwave;
    if (data) {
      const missing = source.id !== wanted;
      if (missing) wanted = source.id;
      ui.notice.replaceChildren(
        ...(missing ? ['Unknown source. Showing the microwave background.'] : []),
      );
    }
    ui.select.value = source.id;
    ui.evidence.replaceChildren(discovery(source, data));
  }
  ui.onMode((mode) => {
    cosmicScale = mode;
    update(age, true);
  });
  ui.select.onchange = () => {
    time.stop();
    wanted = ui.select.value;
    show();
    update(source.ageGyr, true);
  };
  return {
    time,
    // The URL keeps the requested galaxy for retry. Share the visible ray even during an outage.
    snapshot: () => ({ cosmos: source.id, ageGyr: age, cosmicScale }),
    render: (id: string, at: number | null, mode: Scale) => {
      cosmicScale = mode;
      time.stop();
      wanted = id;
      show();
      update(at ?? 7, false);
    },
    ready(catalogue: Catalogue) {
      data = catalogue;
      const records = data.records.toSorted((a, b) => b.redshift - a.redshift);
      ui.select.replaceChildren(
        ...[...records, microwave].map((item) => element('option', { value: item.id }, item.name)),
      );
      ui.extra.replaceChildren(
        citedParagraph(data.credit),
        element('p', {}, 'Catalogue accessed ', data.accessed, ' · Licence · ', data.licence),
      );
      show();
      update(age, false);
    },
  };
}

/** No network dependency for the horizon, CMB or timeline. Only the measured
 * objects come from the pinned release. Late resolutions cannot reopen the view. */
export function createExpansion(
  host: HTMLElement,
  fetchJson: Fetch,
  choose: Choose,
): ExpansionViewer {
  const ui = scene();
  const controls = epochs(choose, ui);
  let disposed = false;
  host.replaceChildren(ui.source, ui.stage, controls.time.root, ui.info);
  async function load() {
    ui.notice.replaceChildren('Loading galaxy observations…');
    try {
      const data = await loadLandmarks(fetchJson);
      if (disposed) return;
      controls.ready(data);
    } catch {
      if (disposed) return;
      const retry = element('button', { type: 'button' }, 'Retry catalogue');
      retry.onclick = () => {
        void load();
      };
      ui.notice.replaceChildren(
        'Galaxy data unavailable. Showing the microwave background. ',
        retry,
      );
    }
  }
  const copy = host.closest('dialog')?.querySelector('header');
  copy?.addEventListener('click', controls.time.pause, true);
  void load();
  return {
    render: controls.render,
    snapshot: controls.snapshot,
    dispose() {
      disposed = true;
      copy?.removeEventListener('click', controls.time.pause, true);
      controls.time.dispose();
    },
  };
}
