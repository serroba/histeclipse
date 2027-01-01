// @vitest-environment happy-dom
import { expect, it } from 'vitest';
import { CENTRAL_BLACK_HOLES } from './centralBlackHoles';
import { nearbyPicture, nearbyPictureLicence } from './nearbyPictures';
import { neighbourCard } from './neighbourCard';
import { NEIGHBOURS, RC3 } from './neighbours';

it.each(NEIGHBOURS)('shows $name inline with a route to each measurement', (item) => {
  const card = neighbourCard(item);
  expect(card.querySelector('dialog')).toBeNull();
  for (const text of [item.type, item.group, item.detail, item.method]) {
    expect(card.textContent).toContain(text);
  }
  const links = Array.from(card.querySelectorAll('a'), (a) => a.href);
  expect(links).toEqual(expect.arrayContaining([item.source, item.distanceSource, RC3]));
  const picture = nearbyPicture(item.id);
  if (picture) {
    expect(links).toContain(picture.page);
    expect(links).toContain(nearbyPictureLicence.href);
    expect(card.querySelector('figcaption')?.textContent).toContain(picture.credit);
  } else {
    expect(links).not.toContain(nearbyPictureLicence.href);
    expect(card.querySelector('figure')).toBeNull();
  }
});

it('gives every mass of M87’s black hole with who found it, and the other galaxies none', () => {
  const galaxy = NEIGHBOURS.find((item) => item.id === 'm87');
  const hole = CENTRAL_BLACK_HOLES['m87'];
  if (!galaxy || !hole) throw new Error('Missing M87');
  const section = neighbourCard(galaxy).querySelector('.neighbour-black-hole');
  expect(section?.textContent).toContain(hole.question);
  const items = [...(section?.querySelectorAll('li') ?? [])];
  expect(items).toHaveLength(hole.mass.values.length);
  for (const [index, { value }] of hole.mass.values.entries()) {
    expect(items[index]?.textContent).toContain(value);
    expect(items[index]?.querySelector('a')?.href).toMatch(/^https:\/\/doi\.org\//);
  }
  expect(section?.textContent).toContain('estimates differ');
  const others = NEIGHBOURS.filter(({ id }) => id !== 'm87');
  for (const item of others)
    expect(neighbourCard(item).querySelector('.neighbour-black-hole')).toBeNull();
});

it('retains small uncertainties when switching from millions to individual light-years', () => {
  const cloud = NEIGHBOURS.find((item) => item.id === 'lmc');
  if (!cloud) throw new Error('Missing the Large Magellanic Cloud');
  const sample = { ...cloud, distanceMly: 0.162913, uncertaintyMly: 0.001785, diameterKly: 30.506 };
  expect(neighbourCard(sample).textContent).toContain('About 31,000 light-years across');
  expect(neighbourCard(sample).textContent).toContain('162,900 ± 1,800 light-years away');
  expect(
    neighbourCard({ ...sample, distanceMly: 2.53989, uncertaintyMly: 0.07219 }).textContent,
  ).toContain('2.54 ± 0.072 million light-years away');
});
