// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import { mountJourney, journeyButton, startBirdJourney, followStop } from './lifeJourney';
import { parseViewState } from '../state/url';
import { feathersFeature } from './feathers';
import { journeyLog, stopAt } from './journeyStops';
import { showJourney } from './journeyView';
it('saves Earth and fossil views and starts a bird journey from the globe', async () => {
  const state = parseViewState('ma=147.1&layers=feathers', new Date()).state;
  const berlin = stopAt(state, 'Berlin specimen', 'feathers:archaeopteryx-berlin');
  const pick = vi.fn(() => true);
  let opened = '';
  const opener = {
    anchor: vi.fn(),
    onPick: vi.fn(),
    query: (change: (q: string) => string) => {
      opened = change('');
    },
  };
  let current = parseViewState('ma=700&scale=eons&layers=snowball', new Date()).state;
  mountJourney({ get: () => current, subscribe: vi.fn() }, opener, [feathersFeature], pick);
  const dialog = () => document.querySelector<HTMLDialogElement>('.journey-page[open]');
  const click = (name: string) =>
    [...document.querySelectorAll<HTMLButtonElement>('.journey-page[open] button')]
      .find((b) => b.textContent.includes(name))
      ?.click();
  // A returning reader can deliberately save a view without choosing a specimen.
  journeyButton().click();
  await vi.waitFor(() => {
    expect(dialog()?.textContent).toContain('Save current view');
  });
  click('Save current view');
  expect(dialog()?.textContent).toContain('Saved Globe · 700 Ma');
  click('Clear journey');
  expect(dialog()?.querySelectorAll('li')).toHaveLength(0);
  expect(dialog()?.textContent).toContain('Back to Earth view');
  click('Save current view');
  dialog()?.querySelector<HTMLButtonElement>('li button')?.click();
  expect(new URLSearchParams(opened).get('ma')).toBe('700');

  current = parseViewState(
    'ma=69.1&scale=all&layers=fossils&finds=dinosaurs:38613&projection=map',
    new Date(),
  ).state;
  journeyButton().click();
  await vi.waitFor(() => {
    expect(dialog()?.textContent).toContain('Save current view');
  });
  click('Save current view');
  const visits = dialog()?.querySelectorAll<HTMLButtonElement>('li button');
  expect(visits).toHaveLength(2);
  visits?.item(1).click();
  expect(new URLSearchParams(opened).get('finds')).toBe('dinosaurs:38613');
  expect(new URLSearchParams(opened).get('projection')).toBe('map');

  current = parseViewState('', new Date()).state;
  startBirdJourney();
  await vi.waitFor(() => {
    expect(new URLSearchParams(opened).get('life')).toBe('birds:39340:99150');
  });
  expect(new URLSearchParams(opened).has('projection')).toBe(false);
  followStop(berlin);
  expect(opened).toBe(berlin.query);
  document.dispatchEvent(new Event('life-follow'));
  expect(opened).toBe(berlin.query);
  journeyButton().click();
  await vi.waitFor(() => {
    expect(dialog()).not.toBeNull();
  });
  expect(dialog()?.textContent).not.toContain('Save current view');
  click('← Back');
});

it('keeps selected moments when saving and drops only visits that leave the list', () => {
  const log = journeyLog(() => sessionStorage);
  log.clear();
  const moment = (age: number) =>
    stopAt(parseViewState('ma=' + String(age), new Date()).state, 'Earth view');
  for (let i = 1; i <= 24; i++) log.record(moment(i), true);
  showJourney(log, [], () => true, false, moment(25));
  const dialog = document.querySelector<HTMLDialogElement>('.journey-page[open]');
  if (!dialog) throw new Error('Missing journey');
  const click = (name: string) =>
    [...dialog.querySelectorAll('button')].find((b) => b.textContent.includes(name))?.click();
  const checks = () => dialog.querySelectorAll<HTMLInputElement>('input[type=checkbox]');
  const link = dialog.querySelector<HTMLInputElement>('[readonly]');
  checks().item(0).click();
  checks().item(2).click();
  click('Create link');
  expect(link?.value).toContain('life-trip');
  click('Latest stop');
  expect(document.activeElement?.textContent).toContain('24 Ma');
  click('Save current view');
  expect(document.activeElement?.textContent).toContain('25 Ma');
  expect(checks()).toHaveLength(24);
  expect(checks().item(1).getAttribute('aria-label')).toContain('3 Ma');
  expect(checks().item(1).checked).toBe(true);
  expect(dialog.querySelector('[role=status]')?.textContent).toContain('1 selected');
  expect(link?.value).toBe('');
  click('Create link');
  const encoded = link?.value.split('#life-trip=')[1] ?? '';
  expect(JSON.parse(decodeURIComponent(encoded))).toEqual([moment(3)]);
  click('Clear journey');
  expect(link?.value).toBe('');
  expect(document.activeElement?.textContent).toContain('Back');
  dialog.close();
});
