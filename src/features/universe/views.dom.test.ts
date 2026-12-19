// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import type { Galaxy } from '../../data/survey';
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

it('switches between the survey and expansion, cancelling pending data on exit', async () => {
  const start = parseViewState('cam=1,2,5', new Date()).state;
  const store = createStore(start);
  const fetchJson = vi.fn();
  const part = mountCosmos({ store, fetchJson }, vi.fn());
  document.body.replaceChildren(...part.elements);
  store.subscribe(part.render);
  const dialog = document.querySelector('dialog');
  if (!dialog) throw new Error('Missing cosmic dialog');
  let finish: (response: Response) => void = vi.fn();
  fetchJson.mockReturnValueOnce(
    new Promise<Response>((resolve) => {
      finish = resolve;
    }),
  );
  part.open('desi');
  await vi.waitFor(() => {
    expect(fetchJson).toHaveBeenCalledOnce();
  });
  expect(dialog.getAttribute('aria-label')).toBe('The cosmic web');
  const expansion = {
    render: vi.fn(),
    dispose: vi.fn(),
    snapshot: () => ({ cosmos: 'cmb', ageGyr: 7, cosmicScale: 'physical' as const }),
  };
  vi.mocked(createExpansion).mockReturnValue(expansion);
  part.open();
  finish(new Response('offline', { status: 404 }));
  await vi.waitFor(() => {
    expect(expansion.render).toHaveBeenCalledOnce();
  });
  expect(dialog.getAttribute('aria-label')).toBe('Cosmic expansion');
  expect(dialog.querySelector('[role=alert]')).toBeNull();
  fetchJson.mockResolvedValue(new Response('offline', { status: 404 }));
  part.open('desi');
  await vi.waitFor(() => {
    expect(dialog.querySelector('[role=alert]')?.textContent).toContain('DESI');
  });
  expect(expansion.dispose).toHaveBeenCalledOnce();
  dialog.dispatchEvent(new Event('cancel'));
  expect(store.get()).toEqual(start);
  document.body.replaceChildren();
});

it('renders a verified survey and closes it while a second load is pending', async () => {
  const source = await import('../../data/survey');
  const load = vi.spyOn(source, 'loadSurvey');
  const position = {
    total: 1,
    rows: [['39627854840859337', 219, 0, 0.384] as Galaxy],
    tiles: [{ id: 'sky-4-2', sky: 4, depth: 2, count: 1 }],
    load: vi.fn(),
  };
  load.mockResolvedValueOnce(position);
  const store = createStore(parseViewState('', new Date()).state);
  const part = mountCosmos({ store, fetchJson: vi.fn() }, vi.fn());
  document.body.replaceChildren(...part.elements);
  store.subscribe(part.render);
  const close = () => document.querySelector('dialog')?.dispatchEvent(new Event('cancel'));
  part.open('desi');
  await vi.waitFor(() => {
    expect(document.querySelector('.web-id')?.textContent).toContain('39627854840859337');
  });
  close();
  load.mockImplementationOnce(() => {
    close();
    return Promise.resolve(position);
  });
  part.open('desi');
  await vi.waitFor(() => {
    expect(load).toHaveBeenCalledTimes(2);
  });
  expect(document.querySelector('.web-id')).toBeNull();
  load.mockRestore();
  document.body.replaceChildren();
});
