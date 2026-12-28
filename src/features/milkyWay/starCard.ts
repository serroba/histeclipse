import { Vector3 } from 'three';
import { diameterKm, fromLight } from '../../astro/stellarSize';
import type { Planet } from '../../data/planetarySystems';
import type { NamedStar } from '../../data/starNames';
import { SOURCES, type SourceId } from '../../sources/registry';
import { element } from '../../ui/dom';
import type { MarkerCardContent } from '../../ui/markerCard';
import type { FeatureContext } from '../feature';
import { openSystem } from './nearbyLayer';
import type { ChartedStars, StarFile } from './starFile';
import './starCard.css';

type Fact = readonly [string, string];

interface Body {
  name: string;
  label: string;
  radius: number | null;
  mass: number | null;
  bv: number;
  estimated: boolean;
}

function body(star: NamedStar, stars: ChartedStars, host?: Planet): Body {
  const bv = stars.bv[star.index] ?? Number.NaN;
  const estimate = fromLight(stars.absolute[star.index] ?? Number.NaN, bv);
  const listed =
    host !== undefined && (host.stellarMass !== null || host.stellarRadius !== undefined);
  return {
    name: star.name,
    label: star.bayer ?? 'HIP ' + String(star.hip),
    bv,
    estimated: !listed && estimate !== null,
    radius: listed ? (host.stellarRadius ?? null) : (estimate?.radius ?? null),
    mass: listed ? host.stellarMass : (estimate?.mass ?? null),
  };
}

function quantity(n: number | null, estimated: boolean): string {
  if (n === null) return 'Not listed';
  return estimated ? '≈ ' + String(Number(n.toPrecision(2))) : String(n);
}

function sizes({ mass, radius, estimated }: Body): Fact[] {
  const weight =
    mass === null
      ? 'Not listed'
      : quantity(mass, estimated) + (mass === 1 ? ' solar mass' : ' solar masses');
  const width =
    radius === null
      ? 'Not listed'
      : quantity(radius, estimated) + ' × Sun · ' + diameterKm(radius, estimated ? 2 : 3) + ' km';
  return [
    [estimated && mass !== null ? 'Model mass' : 'Mass', weight],
    [estimated ? 'Model diameter' : 'Diameter', width],
  ];
}

function discFor({ name, radius, bv }: Body, largest: number) {
  const disc = element('i', { 'aria-hidden': 'true' });
  disc.style.width = String((100 * (radius ?? 0)) / largest) + '%';
  disc.style.setProperty('--tint', bv < 0.3 ? '#97c4ff' : bv > 0.8 ? '#ff9355' : '#ffcf73');
  return element('th', { scope: 'col' }, element('span', {}, disc), name);
}

/** One scale for the discs. Fall back to text when the Sun would be subpixel. */
function comparison(bodies: readonly Body[]): HTMLElement[] {
  if (bodies.some((b) => b.radius === null)) return [];
  const sun: Body = { name: 'Sun', label: 'Sun', mass: 1, radius: 1, bv: 0.65, estimated: false };
  const all = [sun, ...bodies];
  const largest = Math.max(...all.map((b) => b.radius ?? 0));
  if (largest > 70) return [];
  const row = (title: string, value: (b: Body) => string) =>
    element(
      'tbody',
      {},
      element('tr', {}, element('th', { scope: 'rowgroup', colspan: String(all.length) }, title)),
      element('tr', {}, ...all.map((b) => element('td', {}, value(b)))),
    );
  const model = bodies.some((b) => b.estimated);
  return [
    element(
      'table',
      { class: 'star-diameters', 'aria-label': 'Sizes compared with the Sun' },
      element('thead', {}, element('tr', {}, ...all.map((b) => discFor(b, largest)))),
      row(
        model && bodies.some((b) => b.mass !== null)
          ? 'Model mass · solar masses'
          : 'Mass · solar masses',
        (b) => quantity(b.mass, b.estimated),
      ),
      row(model ? 'Model diameter · × Sun' : 'Diameter · × Sun', (b) =>
        quantity(b.radius, b.estimated),
      ),
      row('Diameter · km', (b) =>
        b.radius === null
          ? 'Not listed'
          : diameterKm(b.radius, b === sun ? 6 : b.estimated ? 2 : 3),
      ),
    ),
  ];
}

function links(ids: SourceId[]): MarkerCardContent['links'] {
  const short: Partial<Record<SourceId, string>> = {
    iauStarNames: 'IAU names',
    nasaExoplanetArchive: 'NASA Exoplanet Archive',
  };
  return ids.map((id) => ({ label: short[id] ?? SOURCES[id].name, href: SOURCES[id].url }));
}

function explanation(bodies: Body[]): string {
  if (!bodies.some((b) => b.estimated))
    return 'The size of a point on the map depends on its light.';
  const mass = bodies.some((b) => b.estimated && b.mass !== null)
    ? ' The mass estimate assumes a single main-sequence star, with luminosity rising as mass to the fourth power.'
    : '';
  return (
    'Rough model only. Colour gives a temperature. We estimate diameter from that temperature and visible light at the star’s distance.' +
    mass +
    ' Dust, age or a close companion can skew these estimates.'
  );
}

function measurements(star: NamedStar, bodies: Body[], distance: number) {
  const hip = star.hip;
  const guide = comparison(bodies);
  const facts: Fact[] = [
    ['From the Sun', Number(distance.toPrecision(3)).toLocaleString('en') + ' light-years'],
  ];
  for (const b of bodies) {
    if (bodies.length > 1) facts.push([b.label, b.name]);
    if (guide.length === 0) facts.push(...sizes(b));
  }
  if (bodies.length === 1)
    facts.push(['Catalogue', [star.bayer, 'HIP ' + String(hip)].filter(Boolean).join(' · ')]);
  return { guide, facts };
}

/** Names and positions come from the same two files that put this label on screen. */
export async function showStar(
  context: FeatureContext<'cards'>,
  file: StarFile,
  hip: number,
): Promise<void> {
  const stars = await file.charted();
  if (stars === null) return;
  const names = await file.names(stars.count).catch(() => []);
  const star = names.find((n) => n.hip === hip && n.shown !== null);
  if (star === undefined || star.index >= stars.count) return;
  const distance = new Vector3().fromArray(stars.positions, star.index * 3).length();
  const { systems, hostSolution } = await import('../../data/planetarySystems');
  const system = systems.find(
    (s) =>
      s.hip === hip &&
      s.index === star.index &&
      Math.abs(distance * s.parallax - 3261.563777) < 0.001,
  );
  const bodies = [body(star, stars, system && hostSolution(system))];
  const second = hip === 71683 ? names.find((n) => n.hip === 71681) : undefined;
  if (second !== undefined && second.index < stars.count) bodies.push(body(second, stars));
  const sources: SourceId[] = ['hipparcos', 'iauStarNames', 'prsa2016'];
  if (bodies.some((b) => b.estimated)) sources.push('ballesteros2012');
  if (system) sources.unshift('nasaExoplanetArchive');
  context.cards.show({
    title: star.shown ?? star.name,
    ...measurements(star, bodies, distance),
    links: links(sources),
    note: explanation(bodies),
    ...(system
      ? {
          action: {
            label: 'Explore its planets',
            run: () => {
              openSystem(context, String(hip));
            },
          },
        }
      : {}),
  });
}
