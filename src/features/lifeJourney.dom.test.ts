// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import { mountJourney, visitLife, journeyButton } from './lifeJourney';
import { parseViewState } from '../state/url';
import { feathersFeature } from './feathers';
import { stopAt } from './journeyStops';
it('opens a shared stop with an empty tab and records a local visit separately', async () => {
  const state = parseViewState('ma=147.1&layers=feathers', new Date()).state;
  const berlin = stopAt(state, 'Berlin specimen', 'feathers:archaeopteryx-berlin');
  location.hash =
    'life-trip=' +
    encodeURIComponent(
      JSON.stringify([berlin, { ...berlin, find: 'gone:missing', title: 'Unavailable' }]),
    );
  const pick = vi.fn(() => true);
  let opened = '';
  const opener = {
    anchor: vi.fn(),
    onPick: vi.fn(),
    query: (change: (q: string) => string) => {
      opened = change('');
    },
  };
  let current = state;
  mountJourney({ get: () => current, subscribe: vi.fn() }, opener, [feathersFeature], pick);
  const dialog = () => document.querySelector<HTMLDialogElement>('.journey-page[open]');
  const click = (name: string) =>
    [...document.querySelectorAll<HTMLButtonElement>('.journey-page[open] button')]
      .find((b) => b.textContent.includes(name))
      ?.click();
  await vi.waitFor(() => {
    expect(dialog()?.textContent).toContain('Berlin specimen');
  });
  expect(location.hash).toBe('');
  click('Unavailable');
  expect(dialog()?.textContent).toContain('stop is unavailable');
  click('Berlin specimen');
  expect(pick).toHaveBeenCalledWith('feather:chart:archaeopteryx-berlin');
  expect(opened).toBe(berlin.query);
  expect(dialog()).toBeNull();
  current = parseViewState('lineages=3d:mammals:40675@30', new Date()).state;
  visitLife('Lasiurus', '', 10);
  visitLife('Lasiurus', '', 10);
  journeyButton().click();
  await vi.waitFor(() => {
    expect(dialog()?.textContent).toContain('10 Ma');
  });
  click('Lasiurus');
  expect(new URLSearchParams(opened).get('lineages')).toBe('3d:mammals:40675@10');
  expect(dialog()).toBeNull();
});
