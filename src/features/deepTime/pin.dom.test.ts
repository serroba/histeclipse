// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import { defaultViewState, type ViewState } from '../../state/viewState';
import { createDeepPin } from './pin';

it('keeps a fixed pin in the ice ages and offers the calendar place from a reconstruction', () => {
  const location = { latitude: -33.87, longitude: 151.21 };
  let state: ViewState = {
    ...defaultViewState(new Date('2024-06-05T12:00:00Z')),
    location,
    ma: 0.021,
    deepScale: 'ice',
  };
  const globe = { flyTo: vi.fn(), zoomTo: vi.fn() };
  const leave = vi.fn();
  const pin = createDeepPin(globe, () => state, leave);
  pin.render(state);
  const go = pin.root.querySelector('button');
  expect(pin.root.textContent).toContain('fixed at 33.9°S 151.2°E');
  state = { ...state, ma: 66, deepScale: 'all' };
  pin.render(state);
  expect(pin.root.textContent).toContain('Pin hidden. We can’t trace its plate.');
  expect(go?.textContent).toBe('Show pin in 2024 CE · 33.9°S 151.2°E');
  state = { ...state, camera: { ...state.camera, distance: 8 } };
  go?.click();
  expect(leave).toHaveBeenCalledOnce();
  expect(globe.flyTo).toHaveBeenCalledWith(location);
  expect(globe.zoomTo).toHaveBeenCalledWith(4.5);

  state = { ...state, ma: 0.001, deepScale: 'ice', camera: { ...state.camera, distance: 2 } };
  pin.render(state);
  expect(go?.textContent).toBe('Show pin in 950 CE');
  go?.click();
  expect(globe.zoomTo).toHaveBeenCalledOnce();
  pin.render(null);
  expect(pin.root.hidden).toBe(true);
  go?.click();
  expect(leave).toHaveBeenCalledTimes(2);
  pin.render({ ...state, location: null });
  expect(pin.root.hidden).toBe(true);
});
