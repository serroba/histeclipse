// @vitest-environment happy-dom
import { it, expect, vi } from 'vitest';
import { feathersFeature } from './feathers';
import { flightFeature } from './flight';
import { dinosaursFeature } from './dinosaurs';
import { birdGuide, birdJourneyButton } from './birdJourney';
import { mountJourney } from './lifeJourney';
import { parseViewState } from '../state/url';
import { fakeFinds } from './finds.fixture';

it('uses real views for each leg and keeps a map on the return trip', () => {
  const state = parseViewState('ma=0&projection=map', new Date()).state;
  const ages: number[] = [];
  const picks: string[] = [];
  const finds = fakeFinds([]);
  mountJourney(
    { get: () => state, subscribe: vi.fn() },
    {
      anchor: vi.fn(),
      onPick: vi.fn(),
      query(change) {
        const view = parseViewState(change(''), new Date());
        expect(view.warnings).toEqual([]);
        expect(view.state.projection).toBe('map');
        if (view.state.ma !== null) ages.push(view.state.ma);
      },
    },
    [feathersFeature, flightFeature, dinosaursFeature],
    (key) => {
      picks.push(key);
      return true;
    },
    finds,
  );
  birdJourneyButton().click();
  for (const key of [
    'Gallus',
    'feathers:archaeopteryx-berlin',
    'flight:archaeopteryx-flight',
    'dinosaurs:tanis-spring',
    'Waimanu',
  ]) {
    birdGuide(key)[0]?.querySelector<HTMLButtonElement>('button:last-child')?.click();
  }
  birdGuide('Dromaius')[0]?.querySelector('button')?.click();
  birdGuide('Waimanu')[0]?.querySelectorAll('button')[1]?.click();
  expect(ages).toEqual([0, 147.1, 147.1, 66, 60, 0, 60, 0]);
  expect(picks).toEqual([
    'feather:chart:archaeopteryx-berlin',
    'flight:chart:archaeopteryx-flight',
    'dinosaur:chart:tanis-spring',
  ]);
  expect(birdGuide('unrelated')).toEqual([]);
  birdGuide('Gallus')[0]?.querySelector('button')?.click();
  // The guide is there at once, while the find's story loads.
  expect(finds.wait).toHaveBeenLastCalledWith(
    'feathers:archaeopteryx-berlin',
    expect.stringContaining('Berlin'),
    [expect.objectContaining({ tagName: 'NAV' })],
  );
});

it('offers the bat as an optional comparison without counting it as a bird stop', () => {
  const [wings] = birdGuide('flight:archaeopteryx-flight');
  const [bat] = birdGuide('flight:icaronycteris-gunnelli');
  expect(wings?.querySelector('strong')?.textContent).toContain('3 of 6');
  expect(wings?.textContent).toContain('Compare a bat · 51.98 Ma');
  expect(bat?.getAttribute('aria-label')).toBe('Bird and bat');
  expect(bat?.querySelectorAll('a[href]').length).toBe(4);
  expect(bat?.querySelector('button')?.textContent).toContain(
    'Resume the bird journey at 147.1 Ma',
  );
});
