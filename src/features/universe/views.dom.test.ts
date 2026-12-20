// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import { createStore } from '../../state/store';
import { parseViewState } from '../../state/url';
import { mountCosmos } from './views';
import { createExpansion } from './expansion';

vi.mock('./expansion', () => ({ createExpansion: vi.fn() }));

it('preserves Earth, shares the latest clock value and restores previous views without echoing playback', async () => {
  const start = parseViewState('ma=70&cam=1,2,5&layers=milkyWay', new Date()).state;
  const store = createStore(start);
  const stop = vi.fn();
  const snapshot = { cosmos: 'cmb', ageGyr: 0.000371793928, cosmicScale: 'comoving' as const };
  const viewer = { render: vi.fn(), dispose: vi.fn(), snapshot: () => snapshot };
  vi.mocked(createExpansion).mockReturnValue(viewer);
  const part = mountCosmos({ store, fetchJson: vi.fn() }, stop);
  document.body.replaceChildren(...part.elements);
  store.subscribe(part.render);
  part.render(start);
  expect(createExpansion).not.toHaveBeenCalled();
  part.open();
  await vi.waitFor(() => {
    expect(viewer.render).toHaveBeenCalledWith('jades-gs-z14-0', null, 'physical');
  });
  expect(stop).toHaveBeenCalledOnce();
  const choose = vi.mocked(createExpansion).mock.calls[0]?.[2];
  choose?.({ ...snapshot, cosmos: 'jades-gs-z14-0' });
  expect(viewer.render).toHaveBeenCalledOnce();
  const copy = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
  document.querySelector<HTMLButtonElement>('.cosmos header button')?.click();
  const url = new URL(copy.mock.calls[0]?.[0] ?? '');
  expect(parseViewState(url.search, new Date()).state).toEqual({
    ...start,
    ...snapshot,
  });
  store.set({ ...start, cosmos: '3c-273', ageGyr: 2 });
  expect(viewer.render).toHaveBeenLastCalledWith('3c-273', 2, 'physical');
  document.querySelector('dialog')?.dispatchEvent(new Event('cancel'));
  expect(viewer.dispose).toHaveBeenCalledOnce();
  choose?.({ ...snapshot, cosmos: 'late' });
  expect(store.get()).toEqual(start);
  expect(document.querySelector('dialog')?.open).toBe(false);
  copy.mockRestore();
  document.body.replaceChildren();
});

it('cancels an import on immediate close and can retry an interrupted setup', async () => {
  const store = createStore(parseViewState('', new Date()).state);
  const part = mountCosmos({ store, fetchJson: vi.fn() }, vi.fn());
  document.body.replaceChildren(...part.elements);
  store.subscribe(part.render);
  const close = () =>
    document.querySelector<HTMLButtonElement>('.cosmos header button:last-child')?.click();
  vi.mocked(createExpansion)
    .mockClear()
    .mockImplementationOnce(() => {
      throw new Error('setup failed');
    });
  const snapshot = { cosmos: 'cmb', ageGyr: 0.000371793928, cosmicScale: 'comoving' as const };
  const viewer = { render: vi.fn(), dispose: vi.fn(), snapshot: () => snapshot };
  vi.mocked(createExpansion).mockReturnValue(viewer);
  part.open();
  close();
  await vi.dynamicImportSettled();
  expect(createExpansion).not.toHaveBeenCalled();
  part.open();
  await vi.waitFor(() => {
    expect(document.querySelector('.cosmos [role=alert]')).toBeTruthy();
  });
  document.querySelector<HTMLButtonElement>('.cosmos-host button')?.click();
  await vi.waitFor(() => {
    expect(viewer.render).toHaveBeenCalledOnce();
  });
  close();
  expect(viewer.dispose).toHaveBeenCalledOnce();
  document.body.replaceChildren();
});

it('leaves the modal for a survey destination and keeps galaxy links on the globe', async () => {
  const store = createStore(parseViewState('ma=70', new Date()).state);
  const part = mountCosmos({ store, fetchJson: vi.fn() }, vi.fn());
  document.body.replaceChildren(...part.elements);
  store.subscribe(part.render);
  part.open();
  const dialog = document.querySelector('dialog');
  expect(dialog?.open).toBe(true);
  part.open('desi');
  expect(store.get()).toMatchObject({ cosmos: 'desi', ma: null, mode: 'globe', focus: 'earth' });
  expect(dialog?.open).toBe(false);
  store.set((s) => ({ ...s, cosmos: 'galaxy-m31' }));
  await vi.dynamicImportSettled();
  expect(dialog?.open).toBe(false);
  document.body.replaceChildren();
});
