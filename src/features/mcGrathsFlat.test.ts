import { expect, it } from 'vitest';
import type { MarkerCardContent } from '../ui/markerCard';
import { withRainforest } from './mcGrathsFlat';

const card: MarkerCardContent = { title: 'Find', facts: [], links: [] };

it.each([
  ['feathers:mcgraths-flat', 6],
  ['trees:wollemi', 2],
  ['flowers:angimordella', 5],
  ['grasslands:odp-763-northwest-australia', 2],
  ['flight:prosphex-anthophilos', 5],
] as const)('connects %s to five credited plates and back', (key, first) => {
  let shown = card;
  const original = withRainforest(card, key, '/site/', (next) => {
    shown = next;
  });
  original.related?.[0]?.run();
  expect(shown.image?.page).toContain('#F' + String(first));
  const images = new Set<string>();
  for (let index = 0; index < 5; index++) {
    const src = shown.image?.src ?? '';
    expect(src).toMatch(/^\/site\/pictures\/australian-museum\/mcgraths-([2456]\.jpg|3\.png)$/);
    images.add(src);
    expect(shown.image?.credit).toContain('Cantrill and Michael Frese');
    expect(shown.links[0]?.href).toContain('sciadv.abm1406');
    expect(shown.facts.length).toBeGreaterThan(1);
    shown.related?.[0]?.run();
  }
  expect(images.size).toBe(5);
  shown.related?.[1]?.run();
  expect(shown).toBe(original);
});

it('leaves unrelated story cards untouched', () => {
  expect(withRainforest(card, 'dinosaurs:wollemi', '/', () => undefined)).toBe(card);
});
