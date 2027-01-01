import { HORIZON } from '../../astro/expansion';
import { loadLandmarks, retryUniverse } from '../../data/scientificSources';
import { loadGalaxyContext } from '../../data/survey';
import { KM_PER_MLY, type Projection } from '../../globe/galaxyProjection';
import { EARTH_RADIUS_KM } from '../../globe/spaceFrame';
import { citedParagraph } from '../../ui/citedText';
import { element } from '../../ui/dom';
import type { Fetch } from '../../util/fetchJson';
import type { Target } from './galaxyViews';
import { distantNames } from './distantNames';
import type { Landmark } from './distantReading';
import { localCloud } from './galaxyField';
import type { GalaxyPoints } from './galaxyPoints';
import { observable } from './observable';
import { SOUTH } from '../../data/skyTiles';
import { TILES_FROM_MLY, tileField, type TileField } from './tileField';

type Pen = CanvasRenderingContext2D;
const wide = 'Partial sky coverage';

function guide() {
  const status = element('p', { role: 'status' });
  const distant = element('div');
  const deep = element('p', { class: 'desi-tiles' });
  const south = element('p', { class: 'south-tiles' });
  const title = element('summary', {}, wide);
  const detail = element(
    'details',
    { class: 'sky-coverage', hidden: '' },
    title,
    distant,
    element(
      'p',
      {},
      'Blank space can mean missing observations or sampling. You can’t identify a cosmic void from this view alone.',
    ),
    status,
    deep,
    south,
    element(
      'p',
      {},
      'Where dots overlap, their light adds up. Bright dots in the DESI strip are individually selectable. Choose a region to isolate it.',
    ),
    citedParagraph(
      'The [Planck-based model](planck2018Cosmology) puts the observable horizon ' +
        HORIZON.toFixed(1) +
        ' billion light-years from Earth today. The universe expanded during the light’s journey. The rings measure distance today. The outer ring marks the limit of signals that could have reached us so far.',
    ),
    citedParagraph(
      'Nearby galaxies are a sample of [HECATEv2](hecateV2), placed by catalogue distance. The rest are every target in four [DESI DR1](desiDR1) catalogues and, in the southern sky, the [6dF Galaxy Survey](sixdfgsDR3), placed by redshift. HECATEv2 and DESI are CC BY 4.0; the 6dF Galaxy Survey states no licence and is credited to its papers. Local motions shift redshifts too, so clusters look stretched along the line of sight.',
    ),
    element(
      'a',
      {
        href: 'https://serroba.github.io/histeclipse-universe/desi.html#acknowledgments',
        target: '_blank',
        rel: 'noopener noreferrer',
      },
      'DESI acknowledgements, selection and limits ↗',
    ),
  );
  return { detail, title, status, deep, south, distant };
}

/** Start once on reaching a layer, share the result across zoom reversals
 * and offer an explicit retry on failure. Never retry on every frame. */
function deferred<T>(
  fetchJson: Fetch,
  status: HTMLElement,
  name: string,
  fetchData: () => Promise<T>,
  apply: (data: T) => void,
  invalidate: () => void,
) {
  let state: 'idle' | 'loading' | 'ready' | 'failed' | 'disposed' = 'idle';
  async function load() {
    state = 'loading';
    status.textContent = 'Loading ' + name + '…';
    try {
      const data = await fetchData();
      if (stateDisposed()) return;
      status.replaceChildren();
      apply(data);
      state = 'ready';
    } catch {
      if (stateDisposed()) return;
      const retry = element('button', { type: 'button' }, 'Retry ' + name);
      retry.onclick = () => {
        retryUniverse(fetchJson);
        void load();
      };
      status.replaceChildren(name + ' unavailable. ', retry);
      state = 'failed';
    }
    invalidate();
  }
  function stateDisposed() {
    return state === 'disposed';
  }
  return {
    show(visible: boolean) {
      status.hidden = !visible;
      if (visible && state === 'idle') void load();
      return visible && state === 'failed';
    },
    dispose() {
      state = 'disposed';
    },
  };
}

function fieldDescription(local: number) {
  return (
    local.toLocaleString('en-US') +
    ' nearby galaxies across the sky. The sample favours the nearest.'
  );
}
/** Level 0 holds 1 in 256 of every catalogue: its totals give the whole to within a few hundred. */
function tilesDescription(level0: readonly number[]) {
  const millions = (level0.reduce((sum, n) => sum + n, 0) * 256) / 1e6;
  return (
    'Beyond them, every galaxy and quasar in four DESI catalogues, about ' +
    millions.toFixed(1) +
    ' million: blue bright galaxies, salmon red galaxies, green star-forming galaxies and violet quasars. From afar you see 1 in 256 of them, the same share everywhere. Closer in, the rest fill in where you look.'
  );
}

function reach(distance: number) {
  const range = (distance * EARTH_RADIUS_KM) / KM_PER_MLY;
  return { range, here: range >= 1.6 };
}

/** The 6dF Galaxy Survey's level 0 holds 1 in 256 of its galaxies, as DESI's does. */
function southDescription(level0: readonly number[]) {
  const thousands = (level0.reduce((sum, n) => sum + n, 0) * 256) / 1000;
  return (
    'In the southern sky, which DESI hardly reaches, about ' +
    String(Math.round(thousands / 5) * 5) +
    ',000 yellow galaxies from the 6dF Galaxy Survey, mostly within 1.4 billion light-years. It looked only more than 10° from the Milky Way’s plane, so the band of the Milky Way stays empty. A galaxy both surveys measured is drawn once, as DESI’s.'
  );
}

function coverageTitle(isolated: boolean, missing: boolean, desiMissing: string | null) {
  if (isolated) return 'One survey region';
  if (missing) return 'Nearby galaxies unavailable';
  if (desiMissing !== null) return desiMissing + ' galaxies unavailable';
  return wide;
}

/** The note on a survey's tiled galaxies: their count once known, or a retry after an outage.
 * Returns whether they are unavailable. */
function tilesNote(
  note: HTMLElement,
  tiles: TileField,
  survey: string,
  describe: (level0: readonly number[]) => string,
  fetchJson: Fetch,
  invalidate: () => void,
) {
  let described = false;
  return () => {
    if (tiles.failed) {
      const retry = element('button', { type: 'button' }, 'Retry ' + survey + ' galaxies');
      retry.onclick = () => {
        retryUniverse(fetchJson);
        tiles.retry();
        note.replaceChildren('Loading ' + survey + ' galaxies…');
        described = false;
        invalidate();
      };
      if (!note.querySelector('button'))
        note.replaceChildren(survey + ' galaxies unavailable. ', retry);
      return true;
    }
    if (!described && tiles.totals) {
      note.textContent = describe(tiles.totals);
      described = true;
    }
    return false;
  };
}

/** DESI's tiles and the 6dF Galaxy Survey's, each with its note: fetched and faded together. */
function surveys(
  deep: HTMLElement,
  south: HTMLElement,
  fetchJson: Fetch,
  points: GalaxyPoints,
  invalidate: () => void,
) {
  // DESI keeps the device's whole budget, as before the south was filled. 6dFGS has about
  // 1 point for every 86 of DESI's: an eighth more holds all of it on a computer, and its
  // coarser levels on a phone.
  const desi = tileField(fetchJson, points, invalidate);
  const sixdf = tileField(fetchJson, points, invalidate, SOUTH, 1 / 8);
  const desiNote = tilesNote(deep, desi, 'DESI', tilesDescription, fetchJson, invalidate);
  const southNote = tilesNote(
    south,
    sixdf,
    '6dF Galaxy Survey',
    southDescription,
    fetchJson,
    invalidate,
  );
  return {
    /** Whether either field is still fading: both update every frame, never one alone. */
    update(view: Projection, range: number, now: number, overviewOnly: boolean) {
      const fadingDesi = desi.update(view, range, now, overviewOnly);
      return sixdf.update(view, range, now, overviewOnly) || fadingDesi;
    },
    opacity(key: string, now: number) {
      return key.startsWith(SOUTH.id + '/') ? sixdf.opacity(key, now) : desi.opacity(key, now);
    },
    /** Describes both, returning the survey whose galaxies are unavailable, if any. */
    describe(): string | null {
      if (deep.hidden !== false) return null;
      // Both notes, always: each shows its own count or retry.
      const desiMissing = desiNote();
      const southMissing = southNote();
      if (desiMissing) return 'DESI';
      return southMissing ? '6dF Galaxy Survey' : null;
    },
    dispose() {
      desi.dispose();
      sixdf.dispose();
    },
  };
}

interface Coverage {
  /** Draws for a camera `distance` away; the distant objects only from `ageGyr` on (#1952). While a
   * light is followed (`light/`) the horizon is drawn with it, and the objects rest. */
  draw(
    ctx: Pen,
    view: Projection,
    distance: number,
    isolated: boolean,
    ageGyr?: number,
    selected?: string,
    following?: boolean,
  ): void;
  /** Draws the galaxies on the GPU, choosing both surveys' tiles on every frame as the globe redraws
   * under them. `formed`, 0 to 1, fades the points with the universe's clock (#1950). */
  paint(
    view: Projection,
    distance: number,
    isolated: boolean,
    formed?: number,
    shellMly?: number,
  ): void;
  dispose(): void;
}

export function skyCoverage(
  notes: HTMLElement,
  fetchJson: Fetch,
  invalidate: () => void,
  root: HTMLElement,
  points: GalaxyPoints,
  requestFrame: () => void,
  fly?: (target: Target) => void,
  follow?: (source: Landmark) => void,
): Coverage {
  const { detail, title, status, deep, south, distant } = guide();
  notes.append(detail);
  const pins = element('div', { class: 'distant-pins' });
  root.append(pins);
  let labels: ReturnType<typeof distantNames> | undefined;
  const local = deferred(
    fetchJson,
    status,
    'nearby galaxies',
    () => loadGalaxyContext(fetchJson),
    (data) => {
      points.put('local', localCloud(data));
      status.textContent = fieldDescription(data.local.rows.length);
    },
    invalidate,
  );
  // Keep both surveys at their overview level through the journey. While pulling back,
  // finer tiles would arrive after the camera had already passed them.
  const story = root.ownerDocument.querySelector<HTMLDialogElement>('.cosmic-story');
  story?.addEventListener('close', invalidate);
  const tiles = surveys(deep, south, fetchJson, points, invalidate);
  const names = deferred(
    fetchJson,
    distant,
    'distant objects',
    () => loadLandmarks(fetchJson, 'automatic'),
    (data) => {
      labels = distantNames(data, pins, detail, distant, fly, follow);
    },
    invalidate,
  );
  return {
    paint(view, distance, isolated, formed = 1, shellMly) {
      const { here, range } = reach(distance);
      const shown = here && !isolated;
      const now = performance.now();
      if (shown && tiles.update(view, range, now, story?.open === true)) requestFrame();
      const opacity = (key: string) => {
        if (!shown) return 0;
        return key === 'local' ? 1 : tiles.opacity(key, now);
      };
      points.draw(view, range, formed, opacity, shellMly);
    },
    draw(ctx, view, distance, isolated, ageGyr, selected, following = false) {
      const { here, range } = reach(distance);
      const landmarks = range >= 1460 && !isolated && !following;
      pins.hidden = !landmarks;
      detail.hidden = !here;
      if (!here) return;
      if (!following) observable(ctx, view, range);
      const missing = local.show(!isolated);
      deep.hidden = isolated || range < TILES_FROM_MLY;
      south.hidden = deep.hidden;
      names.show(landmarks);
      const summary = coverageTitle(isolated, missing, tiles.describe());
      if (title.textContent !== summary) title.textContent = summary;
      if (landmarks) labels?.(view, range, ageGyr, selected);
    },
    dispose() {
      story?.removeEventListener('close', invalidate);
      local.dispose();
      tiles.dispose();
      names.dispose();
    },
  };
}
