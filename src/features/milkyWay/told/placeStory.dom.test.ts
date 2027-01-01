// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';

import type { MarkerCardContent } from '../../../ui/markerCard';
import { placeFold, placeStory } from './placeStory';

const run = vi.fn<(label: string) => void>();
const step = (label: string) => ({
  label,
  explain: `About ${label}`,
  run: () => {
    run(label);
  },
});
const TOLD: MarkerCardContent = {
  title: 'Gaia BH1',
  facts: [
    ['What', 'A black hole with a star ([Reid et al. 2019](reid2019)).'],
    ['How far', '473 parsecs.'],
  ],
  links: [{ label: 'Its paper', href: 'https://doi.org/10.1093/mnras/stac3140' }],
  note: 'It gives off no X-rays.',
  related: ['One', 'Two', 'Three'].map(step),
};

it('says what a place is first, with the rest of what is known folded under it', () => {
  const story = placeStory(TOLD);
  const [lead] = story.querySelectorAll('.heart-body > p');
  expect(lead?.textContent).toMatch(/^A black hole with a star \(/);
  expect(lead?.querySelector('a')?.href).toMatch(/^https:\/\/doi\.org\//);
  const [how, next] = story.querySelectorAll('details');
  expect(how?.open).toBe(false);
  expect(how?.textContent).toContain('473 parsecs.');
  expect(how?.textContent).toContain('It gives off no X-rays.');
  expect(how?.querySelector<HTMLAnchorElement>('.marker-card-links a')?.href).toBe(
    'https://doi.org/10.1093/mnras/stac3140',
  );
  // Two ways on at once, the others a fold away, each saying where it goes.
  const first = [...story.querySelectorAll<HTMLButtonElement>('.sky-actions button')];
  expect(first.map(({ textContent }) => textContent)).toEqual(['One', 'Two']);
  expect(next?.textContent).toContain('About Three');
  next?.querySelector('button')?.click();
  expect(run).toHaveBeenCalledExactlyOnceWith('Three');
});

it('names what it opens with, unless that says what the place is, and leaves out what it has not', () => {
  const story = placeStory({ title: 'Norma arm', facts: [['Where', 'Far in.']], links: [] });
  expect(story.querySelector('.heart-body > p')?.textContent).toBe('Where Far in.');
  expect(story.querySelector('.sky-actions')).toBeNull();
  expect(story.querySelectorAll('details')).toHaveLength(1);
});

it('folds the same under its name where there is little room', () => {
  const fold = placeFold(TOLD) as HTMLDetailsElement;
  expect(fold.open).toBe(false);
  expect(fold.querySelector('summary')?.textContent).toBe('Gaia BH1');
  expect(fold.querySelector('.heart-body')?.innerHTML).toBe(
    placeStory(TOLD).querySelector('.heart-body')?.innerHTML,
  );
});
