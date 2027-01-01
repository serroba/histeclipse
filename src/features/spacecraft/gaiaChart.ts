import { eccentricAnomaly } from '../../astro/moonOrbits';
import hosts from '../../data/gaiaHosts.json' with { type: 'json' };
import type { NearbyStars } from '../../data/nearbyStars';
import { gaiaField } from '../../models/gaiaField';
import { atmosphere } from '../../models/gaiaGiant';
import { element } from '../../ui/dom';
import './gaiaChart.css';

// NASA Planetary Systems default solutions, 18 December 2026. See docs/gaia.md.
interface Companion {
  name: string;
  host: string;
  days: number;
  e: number;
  mass: number;
  kelvin?: number;
}
const featured = new Map<number, Companion>([
  [19793, { name: 'Gaia-7 b', host: 'HD 26736', days: 1446, e: 0.28, mass: 3.6, kelvin: 163 }],
  [103896, { name: 'Gaia-8 b', host: 'HD 200297', days: 1651, e: 0.19, mass: 1.4, kelvin: 148 }],
  [67371, { name: 'Gaia-10 b', host: 'HD 120056', days: 324.5, e: 0.3, mass: 10, kelvin: 398 }],
  [50503, { name: 'Gaia-11 b', host: 'HD 89703', days: 457, e: 0.52, mass: 16 }],
  [72927, { name: 'Gaia-13 b', host: 'HD 131724', days: 539, e: 0, mass: 19 }],
  [72, { name: 'Gaia-14 AB b', host: 'HD 224810 AB', days: 1344, e: 0.421, mass: 20.3 }],
]);

function svg<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attributes: Record<string, string | number>,
) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value));
  return node;
}

function orbit(body: Companion) {
  const { e, days } = body;
  const view = svg('svg', {
    viewBox: '0 0 320 170',
    role: 'img',
    'aria-label': 'Orbit seen face on',
  });
  const b = 75 * Math.sqrt(1 - e * e);
  const point = svg('circle', { r: 5, fill: '#94dfff' });
  view.append(
    svg('ellipse', { cx: 160, cy: 85, rx: 75, ry: b, stroke: '#7088a6', fill: 'none' }),
    svg('circle', { cx: 160 + 75 * e, cy: 85, r: 8, fill: '#ffcf83' }),
    point,
  );
  const slider = element('input', {
    type: 'range',
    min: '0',
    max: '1000',
    value: '0',
    'aria-label': 'Elapsed time in orbit',
  });
  const time = element('output');
  function draw() {
    const fraction = Number(slider.value) / 1000;
    const angle = eccentricAnomaly(2 * Math.PI * fraction, e);
    point.setAttribute('cx', String(160 + 75 * Math.cos(angle)));
    point.setAttribute('cy', String(85 - b * Math.sin(angle)));
    time.textContent = (days * fraction).toFixed(1) + ' days into one orbit';
    slider.setAttribute('aria-valuetext', time.textContent);
  }
  slider.addEventListener('input', draw);
  draw();
  return element(
    'div',
    {},
    view,
    slider,
    time,
    element(
      'p',
      {},
      'Face on, with sizes exaggerated. ' +
        (e === 0 ? 'The starting point is arbitrary.' : 'Day zero is closest approach.') +
        (body.name === 'Gaia-14 AB b' ? ' Gold marks the centre of mass of the two stars.' : ''),
    ),
  );
}

function systems(stars: NearbyStars) {
  return hosts.map(([hip, index, id, evidence]) => {
    if (typeof hip !== 'number' || typeof index !== 'number' || typeof id !== 'string')
      throw new Error('Invalid Gaia host');
    const star = stars.stars[index];
    if (!star) throw new Error('Missing Hipparcos star');
    const [ra, dec, parallax] = star;
    return { hip, id, evidence, body: featured.get(hip), ra, dec, ly: 3261.563777 / parallax };
  });
}

type System = ReturnType<typeof systems>[number];
function plot(
  sky: SVGSVGElement,
  visible: System[],
  chosen: System,
  choose: (hip: number) => void,
) {
  const { ra, dec } = chosen;
  sky.replaceChildren();
  for (let x = 0; x <= 360; x += 60)
    sky.append(svg('path', { d: 'M' + String(x) + ' 0v180', stroke: '#232f45' }));
  for (let y = 0; y <= 180; y += 30)
    sky.append(svg('path', { d: 'M0 ' + String(y) + 'h360', stroke: '#232f45' }));
  for (const row of visible) {
    const dot = svg('circle', {
      cx: 360 - row.ra,
      cy: 90 - row.dec,
      r: row.body ? 3 : 1.7,
      fill: row.body ? '#ffcc84' : '#99b4cf',
    });
    dot.addEventListener('click', () => {
      choose(row.hip);
    });
    sky.append(dot);
  }
  sky.append(
    svg('circle', {
      cx: 360 - ra,
      cy: 90 - dec,
      r: 6,
      stroke: '#fff',
      fill: 'none',
      'pointer-events': 'none',
    }),
  );
}
function describe(detail: HTMLElement, chosen: System): (() => void) | undefined {
  const { hip, body, id, evidence, ra, dec, ly } = chosen;
  detail.replaceChildren(
    element('strong', {}, 'HIP ' + String(hip) + ' · ' + ly.toFixed(1) + ' light-years'),
    element('p', {}, 'RA ' + ra.toFixed(3) + '° · Dec ' + dec.toFixed(3) + '° · ' + id),
  );
  if (!body) {
    const status =
      evidence === 'conflict'
        ? 'Distance conflict. The host identification is doubtful.'
        : evidence === 'probable'
          ? 'Probable catalogue match.'
          : 'Positional match only. The host needs verification.';
    detail.append(
      element(
        'p',
        {},
        status +
          ' This signal may be a known companion or a candidate. Its planetary status is not established here.',
      ),
    );
    return;
  }
  detail.append(
    element(
      'p',
      {},
      'Confirmed companion · ' +
        String(body.mass) +
        ' Jupiter masses · ' +
        String(body.days) +
        ' days · eccentricity ' +
        String(body.e),
    ),
    orbit(body),
  );
  const temperature = body.kelvin;
  if (temperature === undefined) {
    detail.append(
      element(
        'p',
        {},
        'This mass overlaps the brown dwarf range. The atmospheric appearance is uncertain.',
      ),
    );
    return;
  }
  const globe = element('div', {
    role: 'img',
    'aria-label': 'Modelled atmosphere of ' + body.name,
  });
  detail.append(
    globe,
    element(
      'p',
      {},
      'Modelled atmosphere · ' +
        String(temperature) +
        ' K estimated at the orbital semimajor axis, assuming 30% reflection and even heating. Internal heat is omitted. Colours and cloud bands are illustrative. Drag to rotate.',
    ),
  );
  return atmosphere(hip, temperature).mount(globe);
}

function starMap(
  map: HTMLElement,
  space: boolean,
  sky: SVGSVGElement,
  visible: System[],
  chosen: System,
  choose: (hip: number) => void,
): (() => void) | undefined {
  if (!space) {
    plot(sky, visible, chosen, choose);
    map.replaceChildren(
      sky,
      element('p', {}, 'Tap a star to select it. Gold marks the six featured systems.'),
    );
    return;
  }
  const field = element('div', { role: 'img', 'aria-label': 'Gaia stars in 3D' });
  map.replaceChildren(
    field,
    element(
      'p',
      {},
      'The Sun is gold. The selected star is cyan. Distances are to scale and stars are enlarged. Drag to rotate or scroll to zoom.',
    ),
  );
  return gaiaField(visible, chosen).mount(field);
}

export function mountChart(
  host: HTMLElement,
  stars: NearbyStars,
  visit: (hip: number) => void,
): () => void {
  const all = systems(stars);
  const select = element('select', { 'aria-label': 'Choose a Gaia system' });
  const include = element('input', { type: 'checkbox' });
  const sky = svg('svg', {
    viewBox: '0 0 360 180',
    role: 'img',
    'aria-label': 'All-sky chart, north up and right ascension increasing to the left',
  });
  const space = element('input', { type: 'checkbox' });
  const map = element('div');
  const detail = element('div', { 'aria-live': 'polite' });
  const count = element('span');
  const enter = element(
    'button',
    { class: 'marker-card-action', type: 'button' },
    'Explore this system',
  );
  enter.addEventListener('click', () => {
    host.closest('dialog')?.close();
    visit(Number(select.value));
  });
  const root = element(
    'div',
    { class: 'gaia-chart' },
    element('label', {}, include, ' Show wider catalogue'),
    count,
    select,
    element('label', {}, space, ' View stars in 3D'),
    map,
    enter,
    detail,
  );
  host.replaceChildren(root);
  let stop: (() => void) | undefined;
  let visible = all;
  function draw() {
    stop?.();
    stop = undefined;
    const chosen = visible.find((row) => String(row.hip) === select.value);
    if (!chosen) return;
    const endMap = starMap(map, space.checked, sky, visible, chosen, (hip) => {
      select.value = String(hip);
      draw();
    });
    enter.hidden = chosen.body === undefined;
    const endDetail = describe(detail, chosen);
    stop = () => {
      endMap?.();
      endDetail?.();
    };
  }
  function list() {
    const previous = select.value;
    visible = all
      .filter((row) => include.checked || row.body !== undefined)
      .sort((a, b) => (a.body?.days ?? Infinity) - (b.body?.days ?? Infinity) || a.hip - b.hip);
    count.textContent = String(visible.length) + ' systems';
    select.replaceChildren(
      ...visible.map(({ hip, body, id }) =>
        element(
          'option',
          { value: String(hip) },
          body ? body.name + ' · ' + body.host : 'HIP ' + String(hip) + ' · ' + id,
        ),
      ),
    );
    select.value = visible.some((row) => String(row.hip) === previous) ? previous : '19793';
    draw();
  }
  space.addEventListener('change', draw);
  include.addEventListener('change', list);
  select.addEventListener('change', draw);
  list();
  return () => stop?.();
}
