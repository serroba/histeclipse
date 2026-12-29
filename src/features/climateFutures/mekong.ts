/** A fixed, local comparison. Its controls never change the globe, clock or emissions path. */
import { loadMekong } from '../../data/mekong';
import { citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import { valueAt } from '../../util/arrays';
import './mekong.css';

const SIDE = 1800;
const SPACING_M = 30.352793553864597;
const RISES = [0, 20, 50, 100, 200, 500];

const WATER = '#123953';
const REACHED = '#42ddd0';
const LAND = '#e6d8ab';
const BASELINE = '#f7af72';
const UNCERTAIN = '#737984';

function legend() {
  function swatch(colour: string, label: string) {
    const square = element('i', { 'aria-hidden': 'true' });
    square.style.backgroundColor = colour;
    return element('span', {}, square, label);
  }
  return element(
    'div',
    { class: 'mekong-key' },
    swatch(WATER, 'Mapped water'),
    swatch(REACHED, 'Newly connected'),
    swatch(LAND, 'Other land'),
    swatch(BASELINE, 'Connected at 0 cm'),
    swatch(UNCERTAIN, 'Uncertain or missing'),
  );
}

function link(title: string, href: string) {
  return element('a', { href, rel: 'noopener noreferrer', target: '_blank' }, title);
}

function method() {
  return element(
    'details',
    {},
    element('summary', {}, 'Method, sources and licences'),
    element(
      'p',
      {},
      'The full map covers a 54.6 km square in UTM zone 48N. The ring stays at the same pin. The six rises use local mean sea level for 1993 to July 2021. They are independent of the year and path on the globe.',
    ),
    element(
      'p',
      {},
      'Water can move from the sea through rivers and across land below the selected height. Neighbouring cells must share an edge. Lakes, missing terrain and conflicting water classifications block the route. We mark cells as uncertain where changing the size of the surrounding area changes the result. Orange marks mapped land the calculation already connects to the sea at 0 cm.',
    ),
    element(
      'p',
      {},
      'The calculation omits tides, storms, drainage, defences, erosion and future subsidence. It cannot predict flooding at a property or in a particular year.',
    ),
    element(
      'p',
      {},
      ...citedText(
        '[Seeger & Minderhoud (2026)](mekongDeltaDTM) adjusted [Pronk’s DeltaDTM v1.1 (2024)](pronkDeltaDTM) to local mean sea level. We mapped six levels of ocean connectivity from their Mekong terrain under ',
      ),
      link('CC BY-NC-SA 4.0', 'https://creativecommons.org/licenses/by-nc-sa/4.0/'),
      '.',
    ),
    element(
      'p',
      {},
      ...citedText(
        'We reprojected and classified the [Copernicus GLO-30 water mask](copernicusWbm). Keep these notices and the ',
      ),
      link(
        'WorldDEM-30 terms',
        'https://dataspace.copernicus.eu/sites/default/files/media/files/2025-06/copernicus_contributing_mission_data_access_v2_cop_dem_licenses.pdf#page=22',
      ),
      ' with redistributed material. No endorsement is implied.',
    ),
    element(
      'p',
      {},
      'produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.',
    ),
    element(
      'p',
      {},
      'The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM-30.',
    ),
  );
}

// Each code from 8 to 12 records the first nonzero height with a connection.
// Pack RGBA in the canvas's byte order so each cell takes just one write.
function colours(cutoff: number) {
  const keys = [UNCERTAIN, WATER, WATER, WATER, UNCERTAIN, LAND, BASELINE, UNCERTAIN];
  for (let code = 8; code <= 12; code++) keys.push(code <= cutoff ? REACHED : LAND);
  const bytes = new Uint8Array(keys.length * 4);
  keys.forEach((hex, i) => {
    const rgb = Number.parseInt(hex.slice(1), 16);
    bytes.set([rgb >> 16, rgb >> 8, rgb, 255], 4 * i);
  });
  return new Uint32Array(bytes.buffer);
}

function pinNote(code: number, cutoff: number) {
  if (code <= 3) return 'At the pin, the map shows water.';
  if (code === 4 || code === 7) return 'At the pin, the result is uncertain or missing.';
  if (code === 6) return 'At the pin, mapped land connects to the sea even at 0 cm.';
  return code >= 8 && code <= cutoff
    ? 'At the pin, low ground connects to the sea at this height.'
    : 'At the pin, the model finds no connection to the sea at this height.';
}

function render(canvas: HTMLCanvasElement, classes: Uint8Array, status: HTMLElement) {
  if (classes.length !== SIDE * SIDE) throw new Error('Unexpected Mekong grid');
  canvas.width = canvas.height = SIDE;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  const frame = ctx.createImageData(SIDE, SIDE);
  const pixels = new Uint32Array(frame.data.buffer);
  return (cm: number) => {
    const cutoff = 7 + RISES.indexOf(cm);
    const palette = colours(cutoff);
    for (let i = 0; i < classes.length; i++) pixels[i] = valueAt(palette, valueAt(classes, i));
    ctx.putImageData(frame, 0, 0);
    const note = pinNote(valueAt(classes, (SIDE / 2) * SIDE + SIDE / 2), cutoff);
    status.textContent = note;
    canvas.setAttribute(
      'aria-label',
      `Mekong Delta at ${String(cm)} cm of hypothetical rise. ${note}`,
    );
  };
}

function picker(name: string, items: readonly number[], format: (v: number) => string) {
  const select = element(
    'select',
    { 'aria-label': name, disabled: '' },
    ...items.map((v) => element('option', { value: String(v) }, format(v))),
  );
  return { select, root: element('label', {}, name, select) };
}

function comparison(cm: number) {
  const height = picker('Hypothetical rise', RISES, (v) => `${v === 0 ? '' : '+'}${String(v)} cm`);
  height.select.value = String(cm);
  const zoom = picker('View', [1, 2, 4], (v) => (v === 1 ? 'Full coast' : String(v) + '× closer'));
  const canvas = element('canvas', { role: 'img' });
  const scale = element('span', { class: 'mekong-scale' });
  const map = element(
    'div',
    { class: 'mekong-map', hidden: '' },
    canvas,
    element('span', { class: 'mekong-pin', 'aria-hidden': 'true' }),
    scale,
  );
  const key = legend();
  key.hidden = true;
  const status = element('p', { class: 'mekong-status', role: 'status', 'aria-atomic': 'true' });
  const retry = element('button', { type: 'button', class: 'mekong-retry', hidden: '' }, 'Retry');
  const body = element(
    'div',
    { class: 'mekong-body' },
    element('div', { class: 'mekong-controls' }, height.root, zoom.root),
    map,
    status,
    retry,
    key,
    element(
      'p',
      { class: 'mekong-limit' },
      ...citedText(
        'The [local comparison](seeger2026) found a 55 cm root mean square difference at 500 m. Individual 30 m cells can differ by more. A connection does not mean a place will flood.',
      ),
    ),
  );
  function magnify() {
    const factor = Number(zoom.select.value);
    const km = factor === 1 ? 10 : factor === 2 ? 5 : 2;
    canvas.style.transform = `scale(${String(factor)})`;
    scale.style.width = String((km * 100000 * factor) / (SIDE * SPACING_M)) + '%';
    scale.textContent = String(km) + ' km';
  }
  zoom.select.onchange = magnify;
  return {
    body,
    retry,
    loading() {
      retry.hidden = true;
      status.textContent = 'Loading terrain…';
    },
    failed() {
      status.textContent = 'Terrain unavailable. Return to Coasts to keep exploring the globe.';
      retry.hidden = false;
    },
    ready(classes: Uint8Array) {
      const paint = render(canvas, classes, status);
      paint(cm);
      height.select.onchange = () => {
        paint(Number(height.select.value));
      };
      magnify();
      height.select.disabled = zoom.select.disabled = false;
      map.hidden = key.hidden = false;
      body.classList.add('is-ready');
    },
    clear() {
      height.select.onchange = null;
      canvas.width = canvas.height = 0;
    },
  };
}

function open(cm: number, trigger: HTMLButtonElement) {
  const view = comparison(cm);
  const back = element('button', { type: 'button', autofocus: '' }, 'Back to Coasts');
  const dialog = element(
    'dialog',
    { class: 'mekong', 'aria-label': 'Mekong Delta' },
    element('header', {}, element('h2', {}, 'Mekong Delta'), back),
    element('p', { class: 'mekong-location' }, '30 m terrain · 9.35° N, 106° E · North up'),
    view.body,
    method(),
  );
  function leave(restore: boolean) {
    if (!dialog.isConnected) return;
    dialog.close();
    dialog.remove();
    view.clear();
    if (restore) trigger.focus({ preventScroll: true });
  }
  async function load() {
    view.loading();
    try {
      const classes = await loadMekong();
      if (dialog.open) view.ready(classes);
    } catch {
      if (dialog.open) view.failed();
    }
  }
  back.onclick = () => {
    leave(true);
  };
  dialog.oncancel = (event) => {
    event.preventDefault();
    leave(true);
  };
  dialog.onkeydown = (event) => {
    event.stopPropagation();
  };
  view.retry.onclick = () => {
    back.focus({ preventScroll: true });
    void load();
  };
  document.body.append(dialog);
  dialog.showModal();
  back.focus({ preventScroll: true });
  void load();
  return { dialog, leave };
}

export function mekong(): {
  root: HTMLButtonElement;
  update: (cm: number | undefined, active: boolean) => void;
} {
  const root = element(
    'button',
    { type: 'button', class: 'climate-pick mekong-open', 'aria-haspopup': 'dialog' },
    'Mekong Delta · 30 m',
  );
  let current: ReturnType<typeof open> | undefined;
  let cm = 200;
  root.onclick = () => {
    if (current?.dialog.open !== true) current = open(cm, root);
  };
  return {
    root,
    update(amount, active) {
      cm = amount !== undefined && RISES.includes(amount) ? amount : 200;
      if (!active) {
        current?.leave(false);
        current = undefined;
      }
    },
  };
}
