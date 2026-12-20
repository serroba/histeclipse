/** Cross-section in a fixed direction. The marker follows the source's comoving
 * coordinate, never the reconstruction of an individual galaxy. */
import { CMB_AGE, expansionAt, HORIZON, TODAY } from '../../astro/expansion';
import { element } from '../../ui/dom';

export interface Emitter {
  id: string;
  name: string;
  ageGyr: number;
  comovingGly: number;
}
export const microwave: Emitter = {
  id: 'cmb',
  name: 'Microwave background',
  ageGyr: CMB_AGE,
  comovingGly: expansionAt(CMB_AGE).comoving,
};

function svg<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number>,
  ...children: (SVGElement | string)[]
) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  node.append(...children);
  return node;
}

// Fixed ruler in both views. Comoving positions are expressed in today's units.
const unit = 218 / HORIZON;
function definitions() {
  const grid = svg(
    'pattern',
    { id: 'cosmic-grid', patternUnits: 'userSpaceOnUse', width: 40, height: 40, x: -20, y: -20 },
    svg('path', { d: 'M20 0V40 M0 20H40', stroke: '#73ceff', opacity: 0.14, fill: 'none' }),
    svg('circle', { cx: 20, cy: 20, r: 1.6, fill: '#b9e8fd', opacity: 0.6 }),
  );
  const glow = svg(
    'radialGradient',
    { id: 'cosmic-sphere' },
    svg('stop', { offset: 0, 'stop-color': '#275b97', 'stop-opacity': 0.32 }),
    svg('stop', { offset: 0.82, 'stop-color': '#3264c4', 'stop-opacity': 0.18 }),
    svg('stop', { offset: 1, 'stop-color': '#598cff', 'stop-opacity': 0.42 }),
  );
  const flash = svg(
    'radialGradient',
    { id: 'cosmic-light' },
    svg('stop', { offset: 0, 'stop-color': '#fff2ad' }),
    svg('stop', { offset: 0.32, 'stop-color': '#ffb441', 'stop-opacity': 0.65 }),
    svg('stop', { offset: 1, 'stop-color': '#ff8d31', 'stop-opacity': 0 }),
  );
  return { grid, defs: svg('defs', {}, glow, flash, grid) };
}

function compass() {
  const ticks = svg('g', { stroke: '#738eb6' });
  for (let i = 0; i < 72; i++) {
    ticks.append(
      svg('path', {
        transform: 'rotate(' + String(i * 5) + ')',
        d: i % 9 === 0 ? 'M0 -223v-9' : 'M0 -223v-3',
      }),
    );
  }
  return svg(
    'g',
    {},
    ticks,
    svg('circle', { r: 218, stroke: '#7897c0', 'stroke-dasharray': '3 6', fill: 'none' }),
    svg('path', { d: 'M-218 0H218 M0 -218V218', stroke: '#95b5cf', opacity: 0.21 }),
  );
}

function diagram() {
  const { grid, defs } = definitions();
  const horizon = svg('circle', {
    fill: 'url(#cosmic-sphere)',
    stroke: '#81adff',
    'stroke-width': 2.5,
  });
  const last = svg('circle', {
    stroke: '#dc9dfb',
    'stroke-dasharray': '8 6',
    fill: 'none',
    'stroke-width': 2,
  });
  const field = svg('rect', {
    x: -240,
    y: -240,
    width: 480,
    height: 480,
    fill: 'url(#cosmic-grid)',
  });
  const ray = svg('line', { stroke: '#7ee5d9', 'stroke-dasharray': '4 5', 'stroke-width': 2 });
  const source = svg('path', {
    d: 'M0 -11L11 0L0 11L-11 0Z',
    fill: '#063b42',
    stroke: '#7ee5d9',
    'stroke-width': 3,
  });
  const photon = svg(
    'g',
    {},
    svg('circle', { r: 21, fill: 'url(#cosmic-light)' }),
    svg('circle', { r: 5, fill: '#ffdc83' }),
  );
  const path = svg('g', { transform: 'rotate(-32)' }, ray, source, photon);
  const root = svg(
    'svg',
    { viewBox: '-240 -240 480 480', 'aria-hidden': 'true', class: 'cosmos-slice' },
    defs,
    horizon,
    field,
    compass(),
    last,
    svg('circle', { r: 7, fill: '#fff' }),
    path,
    svg('text', { y: 32, 'text-anchor': 'middle', fill: '#e2ecff', 'font-size': 20 }, 'Us'),
  );
  return {
    root,
    draw(scale: number, edge: number, region: number, light: number | null) {
      // A texture rather than thousands of animated elements. Fade before aliasing.
      const spacing = scale * unit * 8;
      grid.setAttribute('patternTransform', 'scale(' + String(Math.max(6, spacing) / 40) + ')');
      field.setAttribute('opacity', String(Math.min(1, Math.max(0, (spacing - 6) / 8))));
      horizon.setAttribute('r', String(edge * unit));
      last.setAttribute('r', String(microwave.comovingGly * unit * scale));
      ray.setAttribute('x2', String(region * unit));
      source.setAttribute('transform', 'translate(' + String(region * unit) + ' 0)');
      photon.setAttribute('visibility', light === null ? 'hidden' : 'visible');
      photon.setAttribute('transform', 'translate(' + String((light ?? 0) * unit) + ' 0)');
    },
  };
}

function row(key: string, label: string) {
  const value = element('strong');
  const root = element(
    'div',
    { class: 'cosmos-' + key },
    element('dt', {}, label),
    element('dd', {}, value),
  );
  return {
    root,
    show(distance: number | null) {
      value.textContent =
        distance === null
          ? 'Not emitted'
          : distance === 0
            ? '0'
            : distance.toFixed(distance < 0.01 ? 4 : distance < 1 ? 3 : 1);
    },
  };
}

export function cosmicSlice(): {
  stage: HTMLElement;
  distances: HTMLElement;
  draw: (age: number, item: Emitter, comoving: boolean) => void;
} {
  const plot = diagram();
  const horizon = row('edge', 'Particle horizon');
  const shell = row('shell', 'CMB source shell');
  const source = row('region', 'Source region');
  const photon = row('beam', 'Light reaching us today');
  const heading = element('h3');
  const distances = element(
    'div',
    { class: 'cosmos-values' },
    heading,
    element('dl', {}, source.root, photon.root, horizon.root, shell.root),
  );
  const stage = element(
    'div',
    { class: 'cosmos-stage' },
    plot.root,
    element(
      'span',
      { class: 'cosmos-ruler' },
      'Outer ring · ' + HORIZON.toFixed(1) + ' billion light-years today',
    ),
  );
  return {
    stage,
    distances,
    draw(age: number, item: Emitter, comoving: boolean) {
      const point = expansionAt(age);
      const factor = comoving ? 1 : point.scale;
      const edge = comoving ? point.horizon / point.scale : point.horizon;
      const region = item.comovingGly * factor;
      // Catalogue emission ages are rounded to 0.001 Gyr. Start exactly at the source.
      const light =
        age < item.ageGyr
          ? null
          : age === item.ageGyr
            ? region
            : age >= TODAY
              ? 0
              : comoving
                ? Math.min(item.comovingGly, point.comoving)
                : Math.min(region, point.light);
      plot.draw(factor, edge, region, light);
      heading.textContent =
        (comoving ? 'Comoving' : 'Physical') + ' distance · billion light-years';
      source.show(region);
      photon.show(light);
      horizon.show(edge);
      shell.show(microwave.comovingGly * factor);
    },
  };
}
