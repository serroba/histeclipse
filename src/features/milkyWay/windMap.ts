/** The same seeded Milky Way as the globe, seen from the north Galactic pole today.
 * A ring marks a radius on this ruler. Keck did not resolve the wind's shape. */
import { galaxyModel, type Population } from '../../astro/galaxyModel';
import { R0_KPC } from '../../astro/milkyWay';
import type { GalaxyWind } from '../../data/galaxyWinds';
import { element } from '../../ui/dom';
import { svg } from './galaxyPanel';
import { lightYears } from './galaxyMap';

const X = 240;
const Y = 164;
const PER_KPC = 22;
const SUN_Y = Y + PER_KPC * R0_KPC;
export const DISC = { x: X, y: Y, sunY: SUN_Y, perKpc: PER_KPC };
const STARS: Record<Population, string> = {
  young: '#77bfff6b',
  thin: '#fff1d74b',
  thick: '#ffc68a3e',
  bulge: '#ffbe7728',
  bar: '#ffb16938',
};

export function galaxyBackground(): HTMLCanvasElement {
  const canvas = element('canvas', { width: '960', height: '800', 'aria-hidden': 'true' });
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.scale(2, 2);
  ctx.globalCompositeOperation = 'lighter';
  // Project the stars onto the plane of the disc, as in galaxyMap.onMap.
  for (const { population, radius, azimuth, height } of galaxyModel().points) {
    const x = X - PER_KPC * radius * Math.sin(azimuth);
    const y = Y + PER_KPC * radius * Math.cos(azimuth);
    const size = population === 'young' ? 1.1 : 0.8;
    ctx.fillStyle = STARS[population];
    ctx.fillRect(x, y, size, size);
    if (population === 'young' && Math.abs(height) < 0.005) {
      ctx.fillStyle = '#659fff16';
      ctx.fillRect(x - 1.5, y - 1.5, 4, 4);
    }
  }
  return canvas;
}

export function windMap(): { figure: HTMLDivElement; show(wind: GalaxyWind): void } {
  const overlay = svg('svg', { viewBox: '0 0 480 400', role: 'img' });
  const figure = element('div', { class: 'wind-map' }, galaxyBackground(), overlay);
  const centre = { cx: String(X), cy: String(Y) };
  const sun = { cx: String(X), cy: String(SUN_Y) };
  const band = svg('circle', { ...centre, class: 'wind-band' });
  const reach = svg('circle', { ...centre, class: 'wind-reach' });
  const leader = svg('path', { class: 'wind-leader' });
  const length = svg('text', { x: '327', y: '73', class: 'wind-length' });
  const name = svg('text', { x: '327', y: '51' });
  overlay.append(
    svg('path', { d: `M${String(X)} ${String(Y)}V${String(SUN_Y)}`, class: 'wind-ruler' }),
    band,
    reach,
    leader,
    name,
    length,
    svg('path', { d: 'M240 164H136', class: 'wind-guide' }),
    svg('circle', { ...centre, r: '3.5', fill: 'white', stroke: '#1b2030', 'stroke-width': '2' }),
    svg('text', { x: '129', y: '159', 'text-anchor': 'end' }, 'Galactic'),
    svg('text', { x: '129', y: '178', 'text-anchor': 'end' }, 'centre'),
    svg('circle', { ...sun, r: '10', class: 'wind-sun-ring' }),
    svg('circle', { ...sun, r: '4', fill: '#ffce74' }),
    svg('text', { x: '259', y: String(SUN_Y - 2), class: 'wind-sun' }, 'Sun'),
    svg('text', { x: '259', y: String(SUN_Y + 20) }, `${lightYears(R0_KPC)} light-years`),
  );
  return {
    figure,
    show(wind: GalaxyWind) {
      const radius = wind.reachKpc * PER_KPC;
      for (const ring of [band, reach]) ring.setAttribute('r', String(radius));
      band.setAttribute('stroke-width', String(2 * wind.reachErrorKpc * PER_KPC));
      const offset = radius / Math.SQRT2;
      leader.setAttribute('d', `M${String(X + offset)} ${String(Y - offset)}L317 58`);
      name.textContent = `${wind.name}’s wind`;
      length.textContent = `${lightYears(wind.reachKpc)} light-years`;
      overlay.setAttribute(
        'aria-label',
        `Milky Way for scale. ${wind.name}’s wind reaches about ${length.textContent} from its centre. The Sun is ${lightYears(R0_KPC)} light-years from ours.`,
      );
    },
  };
}
