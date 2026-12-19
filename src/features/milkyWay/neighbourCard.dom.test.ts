// @vitest-environment happy-dom
import { expect, it } from 'vitest';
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
