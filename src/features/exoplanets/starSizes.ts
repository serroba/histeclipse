/**
 * How large a star without listed planets is, and how it looks beside the Sun. Nobody's measured
 * width is on file for it, so this is a rough model from its light and its colour
 * (`astro/stellarSize.ts`), and says so. A star with planets has its published size instead
 * (`profile.ts`).
 */

import { diameterKm, fromLight } from '../../astro/stellarSize';
import { absoluteMagnitude } from '../../data/nearbyStars';
import { SOURCES, type SourceId } from '../../sources/registry';
import { element } from '../../ui/dom';
import type { HipRow } from './profile';
import './starSizes.css';

export interface StarSize {
  readonly name: string;
  /** × the Sun's; null where the model does not hold. */
  readonly radius: number | null;
  readonly mass: number | null;
  /** B−V. */
  readonly bv: number;
}

const SUN: StarSize = { name: 'Sun', radius: 1, mass: 1, bv: 0.65 };
/** The Sun's disc would be under a pixel or so beside a star this many times as wide. */
const TOO_WIDE = 70;

export function starSize(name: string, [, , parallax, vmag, colour]: HipRow): StarSize {
  const bv = colour ?? Number.NaN;
  const model = fromLight(absoluteMagnitude(vmag, parallax), bv);
  return { name, bv, radius: model?.radius ?? null, mass: model?.mass ?? null };
}

function times(star: StarSize, n: number | null): string {
  if (n === null) return 'Not known';
  return star === SUN ? '1' : '≈ ' + String(Number(n.toPrecision(2)));
}

const across = (star: StarSize): string =>
  star.radius === null ? 'Not known' : diameterKm(star.radius, star === SUN ? 6 : 2);

function disc({ name, radius, bv }: StarSize, widest: number): HTMLElement {
  const shape = element('i', { 'aria-hidden': 'true' });
  shape.style.width = String((100 * (radius ?? 0)) / widest) + '%';
  shape.style.setProperty('--tint', bv < 0.3 ? '#97c4ff' : bv > 0.8 ? '#ff9355' : '#ffcf73');
  return element('th', { scope: 'col' }, element('span', {}, shape), name);
}

/** The discs on one scale, over what the model gives. */
function table(stars: readonly StarSize[], widest: number): HTMLElement {
  const all = [SUN, ...stars];
  const row = (title: string, value: (star: StarSize) => string) =>
    element(
      'tbody',
      {},
      element('tr', {}, element('th', { scope: 'rowgroup', colspan: String(all.length) }, title)),
      element('tr', {}, ...all.map((star) => element('td', {}, value(star)))),
    );
  return element(
    'table',
    { class: 'star-diameters', 'aria-label': 'Sizes compared with the Sun' },
    element('thead', {}, element('tr', {}, ...all.map((star) => disc(star, widest)))),
    ...(stars.some(({ mass }) => mass !== null)
      ? [row('Model mass · solar masses', (star) => times(star, star.mass))]
      : []),
    row('Model diameter · × Sun', (star) => times(star, star.radius)),
    row('Diameter · km', across),
  );
}

function credits(): HTMLElement {
  const from: readonly (readonly [SourceId, string])[] = [
    ['iauStarNames', 'IAU names'],
    ['ballesteros2012', SOURCES.ballesteros2012.name],
    ['prsa2016', SOURCES.prsa2016.name],
  ];
  return element(
    'p',
    {},
    ...from.flatMap(([id, name], index) => [
      index === 0 ? '' : ' · ',
      element('a', { href: SOURCES[id].url, target: '_blank', rel: 'noopener noreferrer' }, name),
    ]),
  );
}

/** The stars beside the Sun, and how their sizes were worked out. Nothing where none could be. */
export function besideTheSun(stars: readonly StarSize[]): HTMLElement[] {
  const widest = Math.max(1, ...stars.map(({ radius }) => radius ?? 0));
  if (stars.length === 0 || stars.some(({ radius }) => radius === null)) return [];
  const mass = stars.some((star) => star.mass !== null)
    ? ' The mass estimate assumes a single main-sequence star, with luminosity rising as mass to the fourth power.'
    : '';
  return [
    ...(widest > TOO_WIDE
      ? stars.map((star) =>
          element(
            'p',
            {},
            `${star.name}: ${times(star, star.radius)} × as wide as the Sun, ${across(star)} km`,
          ),
        )
      : [table(stars, widest)]),
    element(
      'p',
      { class: 'exo-note' },
      'Rough model only. Colour gives a temperature. We estimate diameter from that temperature and visible light at the star’s distance.' +
        mass +
        ' Dust, age or a close companion can skew these estimates.',
    ),
    credits(),
  ];
}
