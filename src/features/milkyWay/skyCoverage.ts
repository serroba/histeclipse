import { HORIZON } from '../../astro/expansion';
import { loadLandmarks, retryUniverse } from '../../data/scientificSources';
import { loadGalaxyContext } from '../../data/survey';
import { KM_PER_MLY, type Projection } from '../../globe/galaxyProjection';
import { EARTH_RADIUS_KM } from '../../globe/spaceFrame';
import { citedParagraph } from '../../ui/citedText';
import { element } from '../../ui/dom';
import type { Fetch } from '../../util/fetchJson';
import { distantNames } from './distantNames';
import { localCloud } from './galaxyField';
import type { GalaxyPoints } from './galaxyPoints';
import { observable } from './observable';
import { TILES_FROM_MLY, tileField, type TileField } from './tileField';

type Pen = CanvasRenderingContext2D;
const wide = 'Partial sky coverage';

function guide() {
  const status = element('p', { role: 'status' });
  const distant = element('div');
  const deep = element('p', { class: 'desi-tiles' });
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
      'Nearby galaxies are a sample of [HECATEv2](hecateV2), placed by catalogue distance. The rest are every target in four [DESI DR1](desiDR1) catalogues, placed by redshift. Both are CC BY 4.0. Local motions shift redshifts too, so clusters look stretched along the line of sight.',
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
  return { detail, title, status, deep, distant };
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

function coverageTitle(isolated: boolean, missing: boolean, desiMissing: boolean) {
  if (isolated) return 'One survey region';
  if (missing) return 'Nearby galaxies unavailable';
  if (desiMissing) return 'DESI galaxies unavailable';
  return wide;
}

/** The note on DESI's galaxies: their count once known, or a retry after an outage. Returns
 * whether they are unavailable. */
function desiNote(deep: HTMLElement, tiles: TileField, fetchJson: Fetch, invalidate: () => void) {
  let described = false;
  return () => {
    if (tiles.failed) {
      const retry = element('button', { type: 'button' }, 'Retry DESI galaxies');
      retry.onclick = () => {
        retryUniverse(fetchJson);
        tiles.retry();
        deep.replaceChildren('Loading DESI galaxies…');
        described = false;
        invalidate();
      };
      if (!deep.querySelector('button')) deep.replaceChildren('DESI galaxies unavailable. ', retry);
      return true;
    }
    if (!described && tiles.totals) {
      deep.textContent = tilesDescription(tiles.totals);
      described = true;
    }
    return false;
  };
}

interface Coverage {
  /** Draws for a camera `distance` away; the distant objects only from `ageGyr` on (#1952). */
  draw(
    ctx: Pen,
    view: Projection,
    distance: number,
    isolated: boolean,
    ageGyr?: number,
    selected?: string,
  ): void;
  /** Draws the galaxies on the GPU, choosing DESI's tiles: on every frame, as the globe redraws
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
): Coverage {
  const { detail, title, status, deep, distant } = guide();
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
  // Keep the same DESI sample through the journey. While pulling back,
  // finer tiles would arrive after the camera had already passed them.
  const story = root.ownerDocument.querySelector<HTMLDialogElement>('.cosmic-story');
  story?.addEventListener('close', invalidate);
  const tiles = tileField(fetchJson, points, invalidate);
  const describeTiles = desiNote(deep, tiles, fetchJson, invalidate);
  const names = deferred(
    fetchJson,
    distant,
    'distant objects',
    () => loadLandmarks(fetchJson, 'automatic'),
    (data) => {
      labels = distantNames(data.records, pins, detail, distant);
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
    draw(ctx, view, distance, isolated, ageGyr, selected) {
      const { here, range } = reach(distance);
      const landmarks = range >= 1460 && !isolated;
      pins.hidden = !landmarks;
      detail.hidden = !here;
      if (!here) return;
      observable(ctx, view, range);
      const missing = local.show(!isolated);
      deep.hidden = isolated || range < TILES_FROM_MLY;
      const desiMissing = !deep.hidden && describeTiles();
      names.show(landmarks);
      const summary = coverageTitle(isolated, missing, desiMissing);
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
