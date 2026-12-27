import { expect, it, vi } from 'vitest';

import file from '../../../public/data/thames-areas.json';
import { defaultViewState, type ViewState } from '../../state/viewState';
import type { FeatureContext } from '../feature';
import { thamesGlobe } from './thamesGlobe';
import { STEPS } from './thamesModel';
import { wholeThames } from './thamesRisk';

const far = defaultViewState(new Date('2016-10-01T12:00:00Z'));
const over: ViewState = { ...far, camera: wholeThames(true) };

function setup(response: () => Promise<Response>) {
  const update = vi.fn();
  const refresh = vi.fn();
  const notify = vi.fn();
  const fetchJson = vi.fn(response);
  const setCamera = vi.fn();
  const globe = thamesGlobe({
    base: '/',
    fetchJson,
    refresh,
    notify,
    camera: { setCamera },
    globe: { addLayer: () => ({ update }) },
  } as unknown as FeatureContext<'camera'>);
  return { ...globe, update, refresh, notify, fetchJson, setCamera };
}

it('fetches the areas when the row is opened, and draws them only over the Thames', async () => {
  const {
    asks,
    show,
    file: loaded,
    update,
    refresh,
    fetchJson,
  } = setup(() => Promise.resolve(new Response(JSON.stringify(file))));
  expect(show(far, true)).toBe(false);
  expect(fetchJson).not.toHaveBeenCalled();
  asks.opened(true);
  asks.opened(true);
  expect(refresh).toHaveBeenCalledOnce();
  expect(show(far, true)).toBe(false);
  await vi.waitFor(() => {
    expect(loaded().plan?.areas).toHaveLength(23);
  });
  expect(show(far, true)).toBe(false);
  expect(update).toHaveBeenLastCalledWith(null);
  expect(show(over, true)).toBe(true);
  expect(update).toHaveBeenLastCalledWith({
    plan: loaded().plan,
    first: null,
    step: null,
    asked: null,
  });
  const picked = loaded().plan?.areas[3];
  asks.go(wholeThames(true), picked);
  show(over, true);
  expect(update).toHaveBeenLastCalledWith({
    plan: loaded().plan,
    first: picked,
    step: null,
    asked: null,
  });
  // Another page of the panel, or the row shut: the climate's own map is back.
  expect(show(over, false)).toBe(false);
  asks.opened(false);
  expect(show(over, true)).toBe(false);
  expect(fetchJson).toHaveBeenCalledOnce();
});

it('fetches the areas for a place beside them, for its card’s picture, and draws nothing (#2394)', async () => {
  const {
    show,
    file: loaded,
    update,
    fetchJson,
  } = setup(() => Promise.resolve(new Response(JSON.stringify(file))));
  const pinned: ViewState = { ...far, location: { latitude: 51.5, longitude: 0.1 } };
  // Another page of the panel tells nothing of the place.
  expect(show(pinned, false)).toBe(false);
  expect(show({ ...far, location: { latitude: 48.9, longitude: 2.3 } }, true)).toBe(false);
  // Cambridge is in the south-east of England, and not by the Thames.
  expect(show({ ...far, location: { latitude: 52.2, longitude: 0.12 } }, true)).toBe(false);
  expect(fetchJson).not.toHaveBeenCalled();
  expect(show(pinned, true)).toBe(false);
  expect(fetchJson).toHaveBeenCalledOnce();
  await vi.waitFor(() => {
    expect(loaded().plan?.areas).toHaveLength(23);
  });
  // The row is shut: the globe keeps the climate's own map, even from over the Thames.
  expect(show({ ...over, location: pinned.location }, true)).toBe(false);
  expect(update).toHaveBeenLastCalledWith(null);
  // With nothing pinned, the place is the middle of the view.
  expect(show(over, true)).toBe(false);
  expect(fetchJson).toHaveBeenCalledOnce();
});

it('draws the areas while the plan is followed on the estuary, with its row shut (#2395)', async () => {
  const {
    show,
    file: loaded,
    update,
    fetchJson,
  } = setup(() => Promise.resolve(new Response(JSON.stringify(file))));
  const followed: ViewState = { ...over, planStep: 2 };
  expect(show(followed, true)).toBe(false);
  expect(fetchJson).toHaveBeenCalledOnce();
  await vi.waitFor(() => {
    expect(loaded().plan?.areas).toHaveLength(23);
  });
  expect(show(followed, true)).toBe(true);
  // The step followed goes to the layer: it says which areas stand out (#2396).
  expect(update).toHaveBeenLastCalledWith({
    plan: loaded().plan,
    first: null,
    step: STEPS[2],
    asked: null,
  });
  // An area a tap asked about goes to the layer too (#2398), with the pin it is named at.
  const area = loaded().plan?.areas[19];
  if (area === undefined) throw new Error('No area');
  const asked = { area, pin: { latitude: 51.524, longitude: 0.567 } };
  show(followed, true, asked);
  expect(update).toHaveBeenLastCalledWith({
    plan: loaded().plan,
    first: null,
    step: STEPS[2],
    asked,
  });
  // On the way there the camera is still far: nothing yet.
  expect(show({ ...far, planStep: 2 }, true)).toBe(false);
  // Left, the climate's own map is back.
  expect(show(over, true)).toBe(false);
  expect(update).toHaveBeenLastCalledWith(null);
});

it('takes the camera there, and offers another try when the areas do not come', async () => {
  const {
    asks,
    show,
    file: loaded,
    notify,
    setCamera,
  } = setup(() => Promise.reject(new Error('offline')));
  asks.go(wholeThames(true));
  expect(setCamera).toHaveBeenCalledExactlyOnceWith(wholeThames(true));
  asks.opened(true);
  expect(show(over, true)).toBe(false);
  await vi.waitFor(() => {
    expect(loaded()).toEqual({ plan: null, failed: true });
  });
  expect(notify).toHaveBeenCalledWith(
    expect.stringContaining('London’s plan'),
    expect.any(Function),
  );
});
