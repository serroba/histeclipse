// @vitest-environment happy-dom
import { expect, it } from 'vitest';
import nearby from '../../../public/data/nearby-stars.json';
import names from '../../../public/data/star-names.json';
import type { NearbyStars } from '../../data/nearbyStars';
import { namedStars, type StarNames } from '../../data/starNames';
import { journey } from './journey';
import { besideTheSun, type StarSize } from './starSizes';

const stars = nearby as unknown as NearbyStars;
const named = namedStars(names as unknown as StarNames, stars.stars.length);

/** What the star's own view says of it, come to from the map or from the sky. */
function visit(hip: number, fromSky = false) {
  const trip = journey(document.createElement('div'), stars, named, null, fromSky);
  const star = trip.find(String(hip), 'star');
  if (!star) throw new Error('No such star');
  const sizes = trip.sizes(star);
  const box = document.createElement('div');
  box.append(...besideTheSun(sizes));
  return { star, sizes, box, table: box.querySelector('table') };
}

it('compares both Alpha Centauri stars with the Sun on one scale and identifies the model', () => {
  const { star, table, box } = visit(71683);
  expect(star.name).toBe('Alpha Centauri');
  expect(visit(71683, true).star.name).toBe('Rigil Kentaurus');
  expect(table?.textContent).toContain('Model mass');
  expect(table?.textContent).toContain('Rigil Kentaurus');
  expect(table?.textContent).toContain('Toliman');
  const widths = Array.from(table?.querySelectorAll('i') ?? [], (i) => parseFloat(i.style.width));
  expect(widths[1]).toBeCloseTo(100);
  expect(widths[0]).toBeGreaterThan(widths[2] ?? 100);
  expect(box.textContent).toContain('main-sequence');
  expect(box.querySelectorAll('a')).toHaveLength(3);
});

it('gives the star’s view the width its panel gives', () => {
  const { star, sizes, table } = visit(91262);
  expect(star.modelRadius).toBe(sizes[0]?.radius);
  expect(star.modelRadius).toBeCloseTo(2.6, 1);
  expect(table?.textContent).toContain('≈ 2.6');
});

it('puts a star in words where the Sun beside it would be too small to see', () => {
  const wide: StarSize = { name: 'Wide', radius: 120, mass: null, bv: 1.2 };
  const box = document.createElement('div');
  box.append(...besideTheSun([wide]));
  expect(box.querySelector('table')).toBeNull();
  expect(box.textContent).toContain('Wide: ≈ 120 × as wide as the Sun');
  expect(box.textContent).not.toContain('main-sequence');
});

it('says nothing of a star the model does not hold for', () => {
  expect(besideTheSun([{ name: 'Red', radius: null, mass: null, bv: 1.9 }])).toEqual([]);
  expect(besideTheSun([])).toEqual([]);
});

it('gives a star’s mass only where the model has one', () => {
  const one: StarSize = { name: 'One', radius: 1.1, mass: 1.05, bv: 0.6 };
  const [table] = besideTheSun([one, { name: 'Giant', radius: 9, mass: null, bv: 1 }]);
  expect(table?.textContent).toContain('Model mass');
  expect(table?.textContent).toContain('Not known');
});
