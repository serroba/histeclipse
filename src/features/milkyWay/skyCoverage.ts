import { HORIZON } from '../../astro/expansion';
import { loadLandmarks, retryUniverse } from '../../data/scientificSources';
import { loadDeepContext, loadGalaxyContext } from '../../data/survey';
import { KM_PER_MLY, type Projection } from '../../globe/galaxyProjection';
import { EARTH_RADIUS_KM } from '../../globe/spaceFrame';
import { citedParagraph } from '../../ui/citedText';
import { element } from '../../ui/dom';
import type { Fetch } from '../../util/fetchJson';
import { distantNames } from './distantNames';
import { deepClouds, fieldCloud } from './galaxyField';
import type { GalaxyPoints } from './galaxyPoints';
import { observable } from './observable';

type Pen = CanvasRenderingContext2D;
const wide = 'Partial sky coverage';

function guide() {
  const status = element('p', { role: 'status' });
  const distant = element('div');
  const deep = element('p');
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
      'Faint blue dots group galaxies that overlap on screen. Farther out, bright dots in the DESI strip are individually selectable. Choose a region to isolate it.',
    ),
    citedParagraph(
      'The [Planck-based model](planck2018Cosmology) puts the observable horizon ' +
        HORIZON.toFixed(1) +
        ' billion light-years from Earth today. The universe expanded during the light’s journey. The rings measure distance today. The outer ring marks the limit of signals that could have reached us so far.',
    ),
    citedParagraph(
      'We sampled [HECATEv2](hecateV2) using catalogue distances, then [DESI DR1](desiDR1) using redshifts. Both catalogues are CC BY 4.0. Local motions can shift redshifts.',
    ),
    element(
      'a',
      {
        href: 'https://serroba.github.io/histeclipse-universe/desi.html#acknowledgments',
        target: '_blank',
        rel: 'noopener noreferrer',
      },
      'Selection, credits and survey limits ↗',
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

function fieldDescription(local: number, nearby: number) {
  return (
    local.toLocaleString('en-US') +
    ' nearby galaxies across the sky and ' +
    nearby.toLocaleString('en-US') +
    ' in two regions out to 5.2 billion light-years. The sample favours nearby galaxies.'
  );
}
function deepDescription(red: number, quasars: number) {
  return (
    'Beyond them, the salmon dots show ' +
    red.toLocaleString('en-US') +
    ' luminous red galaxies. Violet dots show ' +
    quasars.toLocaleString('en-US') +
    ' quasars.'
  );
}

function reach(distance: number, isolated: boolean) {
  const range = (distance * EARTH_RADIUS_KM) / KM_PER_MLY;
  return { range, here: range >= 1.6, far: range >= 2600 && !isolated };
}

function coverageTitle(isolated: boolean, missing: boolean, deepMissing: boolean) {
  if (isolated) return 'One survey region';
  if (missing) return 'Wider sample unavailable';
  if (deepMissing) return 'Distant sample unavailable';
  return wide;
}

export function skyCoverage(
  notes: HTMLElement,
  fetchJson: Fetch,
  invalidate: () => void,
  root: HTMLElement,
  points: GalaxyPoints,
): {
  draw(ctx: Pen, view: Projection, distance: number, isolated: boolean): void;
  /** Draws the sampled galaxies on the GPU: on every frame, as the globe redraws under them. */
  /** `formed`, 0 to 1, fades the points with the universe's clock (#1950). */
  paint(view: Projection, distance: number, isolated: boolean, formed?: number): void;
  dispose(): void;
} {
  const { detail, title, status, deep, distant } = guide();
  notes.append(detail);
  const pins = element('div', { class: 'distant-pins' });
  root.append(pins);
  let labels: ReturnType<typeof distantNames> | undefined;
  const local = deferred(
    fetchJson,
    status,
    'wider sample',
    () => loadGalaxyContext(fetchJson),
    (data) => {
      points.set('field', fieldCloud(data));
      status.textContent = fieldDescription(data.local.rows.length, data.rows.length);
    },
    invalidate,
  );
  const outer = deferred(
    fetchJson,
    deep,
    'distant sample',
    () => loadDeepContext(fetchJson),
    (data) => {
      const { red, quasars } = deepClouds(data);
      points.set('red', red);
      points.set('quasars', quasars);
      deep.textContent = deepDescription(data.rows.length, data.quasars.rows.length);
    },
    invalidate,
  );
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
    paint(view, distance, isolated, formed = 1) {
      const { here, far, range } = reach(distance, isolated);
      points.draw(view, range, formed, {
        field: here && !isolated,
        red: here && far,
        quasars: here && far,
      });
    },
    draw(ctx, view, distance, isolated) {
      const { here, far, range } = reach(distance, isolated);
      const landmarks = range >= 1460 && !isolated;
      pins.hidden = !landmarks;
      detail.hidden = !here;
      if (!here) return;
      observable(ctx, view, range);
      const missing = local.show(!isolated);
      const deepMissing = outer.show(far);
      names.show(landmarks);
      const summary = coverageTitle(isolated, missing, deepMissing);
      if (title.textContent !== summary) title.textContent = summary;
      if (landmarks) labels?.(view, range);
    },
    dispose() {
      local.dispose();
      outer.dispose();
      names.dispose();
    },
  };
}
