// @vitest-environment happy-dom
import { it, expect, vi } from 'vitest';
import { journeyLog, stopAt, readStops, describeStop } from './journeyStops';
import { parseViewState } from '../state/url';
import { showJourney } from './journeyView';

const state = (query: string) => parseViewState(query, new Date()).state;
const tree = stopAt(state('lineages=globe:3d:mammals:40675@10~0&loc=45,15'), 'Lasiurus');
const specimen = stopAt(state('ma=147.1&layers=feathers&scale=all'), 'Berlin', 'feather:berlin');
it('keeps both dinosaur stops shareable without carrying unrelated destinations or locations', () => {
  for (const id of ['tyrannosaurus', 'chicxulub']) {
    const stop = stopAt(state('ma=66&loc=4,7&explore=' + id), id);
    expect(stop.query).toContain('explore=' + id);
    expect(stop.query).not.toContain('loc');
    expect(readStops(JSON.stringify([stop]), 1)).toEqual([stop]);
  }
  expect(stopAt(state('ma=66&explore=moon-landings'), 'Moon').query).not.toContain('explore');
  const other = { ...specimen, query: 'ma=66&explore=chicxulub&explore=moon-landings' };
  expect(readStops(JSON.stringify([other]), 1)).toEqual([]);
});
it('keeps only Life context, combines age changes and survives storage failure', () => {
  const log = journeyLog(() => {
    throw new Error('storage blocked');
  });
  log.record(tree);
  log.record(tree);
  expect(tree.query).not.toContain('loc');
  expect(describeStop(tree)).toContain('3D tree · Globe · 10 Ma');
  log.record(stopAt(state('lineages=globe:3d:mammals:40675@14~0'), 'Lasiurus'));
  expect(log.list()).toHaveLength(1);
  log.record(specimen);
  expect(log.list()).toHaveLength(2);
  log.clear();
  expect(log.list()).toHaveLength(0);
});
it('validates shared and stored stops and rejects unrelated settings', () => {
  const items = JSON.stringify([
    null,
    {},
    tree,
    specimen,
    { ...tree, query: 'ma=4&loc=52,3' },
    { ...tree, query: 'ma=sun' },
    { ...tree, title: '' },
    { ...tree, find: 'unknown' },
  ]);
  expect(readStops(items, 12)).toEqual([tree, specimen]);
  for (const invalid of ['{', '{}', '!'.repeat(60001)]) expect(readStops(invalid, 6)).toEqual([]);
  const log = journeyLog(() => sessionStorage);
  for (let n = 0; n < 30; n++)
    log.record({ ...tree, title: String(n), query: tree.query + '&ma=' + String(n) });
  expect(journeyLog(() => sessionStorage).list()).toHaveLength(24);
  log.clear();
  expect(journeyLog(() => sessionStorage).list()).toHaveLength(0);
});
it('explains invalid stops and keeps shared visits separate from personal choices', () => {
  const restore = vi.fn(() => false);
  const log = journeyLog(() => sessionStorage);
  log.record(tree);
  log.record(specimen);
  showJourney(log, [tree], restore, true);
  const dialog = document.querySelector('dialog');
  if (!dialog) throw new Error('No journey');
  const button = (name: string) =>
    [...dialog.querySelectorAll('button')].find((b) => b.textContent.includes(name))?.click();
  button('Lasiurus');
  expect(dialog.textContent).toContain('stop is unavailable');
  const check = dialog.querySelector('input[type=checkbox]');
  if (!(check instanceof HTMLInputElement)) throw new Error('Missing checkbox');
  check.click();
  check.click();
  check.click();
  button('Create link');
  const url = dialog.querySelector<HTMLInputElement>('[readonly]')?.value;
  expect(url).toContain('Lasiurus');
  expect(url).not.toContain('Berlin');
  button('Clear journey');
  expect(log.list()).toHaveLength(0);
  restore.mockReturnValue(true);
  button('Lasiurus');
  expect(dialog.open).toBe(false);
});
it('describes map, timeline and globe views and keeps distinct visits', () => {
  const log = journeyLog(() => sessionStorage);
  log.clear();
  expect(describeStop(stopAt(state('lineages=mammals'), 'Mammals'))).toContain('2D fan · Map');
  expect(describeStop(stopAt(state('ma=0'), 'Present'))).toContain('Today');
  expect(describeStop(stopAt(state('ma=10&compare=horses,grasslands'), 'Pair'))).toContain(
    'Shared timeline',
  );
  for (const age of [688, 689]) log.record(stopAt(state('ma=' + String(age)), 'Ice'));
  expect(log.list()).toHaveLength(1);
  log.record({ ...specimen, title: 'Ice' });
  expect(log.list()).toHaveLength(2);
  log.clear();
});
it('limits sharing to six and keeps the link selectable when clipboard writes fail', async () => {
  const log = journeyLog(() => sessionStorage);
  log.clear();
  showJourney(log, [], () => false, false);
  const opened = () => document.querySelector<HTMLDialogElement>('dialog[open]');
  expect(opened()?.textContent).toContain('follow a family tree');
  opened()?.querySelector('button')?.click();
  for (let i = 0; i < 7; i++) log.record(stopAt(state('ma=' + String(i)), String(i)));
  showJourney(log, [], () => false, false);
  const dialog = opened();
  if (!dialog) throw new Error('Missing dialog');
  const checks = dialog.querySelectorAll<HTMLInputElement>('input[type=checkbox]');
  for (const check of checks) check.click();
  const create = dialog.querySelector<HTMLButtonElement>('footer button');
  expect(create?.disabled).toBe(true);
  expect(dialog.textContent).toContain('up to six');
  checks.item(0).click();
  vi.stubGlobal('isSecureContext', true);
  const write = vi
    .spyOn(navigator.clipboard, 'writeText')
    .mockRejectedValueOnce(new Error('denied'))
    .mockResolvedValueOnce();
  try {
    create?.click();
    await Promise.resolve();
    expect(dialog.querySelector<HTMLInputElement>('[readonly]')?.hidden).toBe(false);
    create?.click();
    await vi.waitFor(() => {
      expect(dialog.textContent).toContain('Journey link copied');
    });
    expect(write).toHaveBeenCalledTimes(2);
  } finally {
    write.mockRestore();
    vi.unstubAllGlobals();
    dialog.close();
    log.clear();
  }
});

it('round-trips the projection, site and camera while older stops default to the globe', () => {
  const source = state(
    'ma=69.1&scale=all&layers=fossils&cam=53,-77.8,3&finds=dinosaurs:38613~0&projection=map&loc=11,12',
  );
  const map = stopAt(source, 'Fossil view');
  const [shared] = readStops(JSON.stringify([map]), 6);
  expect(shared).toEqual(map);
  expect(map.query).not.toContain('loc=');
  expect(describeStop(map)).toContain('Map · 69.1 Ma');
  expect(state(shared?.query ?? '')).toMatchObject({
    camera: source.camera,
    projection: 'map',
    ma: 69.1,
    finds: source.finds,
  });
  expect(state(specimen.query).projection).toBe('globe');
  const log = journeyLog(() => sessionStorage);
  log.clear();
  log.record(map, true);
  log.record(
    stopAt(
      state('ma=70&cam=45,10,4&projection=map&layers=fossils&finds=dinosaurs:38613~0'),
      'Fossil view',
    ),
    true,
  );
  expect(log.list()).toHaveLength(2);
  log.clear();
});
