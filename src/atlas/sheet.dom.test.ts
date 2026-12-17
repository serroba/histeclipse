// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import { createStore } from '../state/store';
import { defaultViewState, type ViewState } from '../state/viewState';
import { createMapSheet } from './sheet';
import { mountAtlas } from './index';

const state: ViewState = {
  ...defaultViewState(new Date()),
  ma: 70.5,
  deepScale: 'all',
  mode: 'globe',
};
const first = {
  name: 'Tyrannosaurus',
  id: 'a',
  detail: 'Montana',
  point: { latitude: 30, longitude: -110 },
  inspect: vi.fn(),
  lineage: true,
};
const second = { ...first, id: 'b', detail: 'Alberta', inspect: vi.fn() };

function setup() {
  const store = createStore(state);
  const flyTo = vi.fn();
  let active = false;
  const time = {
    playing: () => active,
    step: vi.fn(),
    held: {
      resume() {
        active = true;
      },
    },
    stopPlay() {
      active = false;
    },
    bar: document.createElement('div'),
  };
  const select = vi.fn();
  const sheet = createMapSheet('/', time, store, { flyTo }, select);
  const { dialog } = sheet;
  document.body.append(dialog);
  dialog.showModal();
  const stage = dialog.querySelector('.atlas-stage');
  if (!stage) throw Error('No stage');
  Object.defineProperties(stage, { clientWidth: { value: 720 }, clientHeight: { value: 360 } });
  const button = (label: string) =>
    dialog.querySelector<HTMLButtonElement>('[aria-label="' + label + '"]')?.click();
  return { store, flyTo, time, sheet, dialog, button, select, stage };
}
it('selects one record in a cluster and returns to its location', async () => {
  const { sheet, dialog, button, select, stage, flyTo } = setup();
  sheet.render(state, [first, second], null);
  expect(dialog.querySelector('output')?.textContent).toBe('70.5 Ma');
  button('Zoom in');
  stage.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
  stage.dispatchEvent(new WheelEvent('wheel', { deltaY: 1 }));
  button('Fit world');
  button('Inspect 2 records near Tyrannosaurus');
  expect(dialog.textContent).toContain('2 here');
  button('All finds');
  const search = dialog.querySelector<HTMLInputElement>('input[type=search]');
  if (!search) throw Error('No search');
  search.value = 'unknown';
  search.dispatchEvent(new Event('input'));
  expect(dialog.textContent).toContain('No matching');
  search.value = 'alberta';
  search.dispatchEvent(new Event('input'));
  dialog.querySelector<HTMLButtonElement>('[data-record="b"]')?.click();
  expect(select).toHaveBeenCalledWith('b');
  expect(second.inspect).toHaveBeenCalledOnce();
  expect(dialog.querySelector('[data-selected=true]')).not.toBeNull();
  button('Return to globe');
  await vi.waitFor(() => {
    expect(flyTo).toHaveBeenCalledWith(second.point);
  });
  dialog.remove();
});

it('shares play and scrub with the globe even without geography', () => {
  const { sheet, dialog, button, store, time } = setup();
  sheet.render({ ...state, ma: 3000, deepScale: 'eons' }, [], null);
  expect(dialog.textContent).toContain('No reconstructed geography');
  expect(dialog.textContent).toContain('No finds');
  button('Play');
  expect(time.playing()).toBe(true);
  button('Pause');
  expect(time.playing()).toBe(false);
  const input = dialog.querySelector<HTMLInputElement>('input[type=range]');
  if (!input) throw Error('No slider');
  input.value = '-151.5';
  input.dispatchEvent(new Event('input'));
  expect(store.get().ma).toBe(151.5);
  sheet.render(state, [first], first.id);
  dialog.querySelector<HTMLButtonElement>('.atlas-pin')?.click();
  expect(first.inspect).toHaveBeenCalled();
  dialog.remove();
});

it('opens lazily, marks a globe selection and withdraws the last layer', async () => {
  const { store, time, flyTo, dialog } = setup();
  dialog.remove();
  time.bar.innerHTML = '<div class="deep-controls"></div>';
  const atlas = mountAtlas(store, time, { flyTo }, '/');
  const read = vi.fn(() => [first]);
  atlas.offer('fossils', read);
  atlas.select(first.id);
  await Promise.resolve();
  expect(read).not.toHaveBeenCalled();
  time.bar.querySelector('button')?.click();
  await vi.waitFor(() => {
    expect(document.querySelector('[data-record="a"][aria-pressed=true]')).not.toBeNull();
  });
  atlas.offer('fossils', null);
  await Promise.resolve();
  expect(time.bar.querySelector('button')?.hidden).toBe(true);
  expect(document.querySelector('dialog')?.open).toBe(false);
  document.querySelector('dialog')?.remove();
});
