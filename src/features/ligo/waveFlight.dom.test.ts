// @vitest-environment happy-dom
import { Group, PerspectiveCamera, Scene } from 'three';
import { expect, it, vi } from 'vitest';
import { cameraPosition } from '../../globe/geo';
import type { LayerCore } from '../../globe/layerHost';
import { sceneFromKm } from '../../globe/spaceFrame';
import type { GlobeCamera } from '../../state/viewState';
import { journeyParts } from './journey';
import { GW150914_TRIP, GW170817_TRIP, type Trip } from './trips';
import { flightLayer, waveFlight } from './waveFlight';

function mount(trip: Trip) {
  const container = document.createElement('div');
  Object.defineProperties(container, { clientWidth: { value: 390 }, clientHeight: { value: 844 } });
  const camera = new PerspectiveCamera(64, 390 / 844);
  const onEarth = new Group();
  const arrival = new Group();
  new Scene().add(arrival);
  const frames: (() => void)[] = [];
  const layer = flightLayer({
    container,
    camera,
    onEarth,
    requestRender: vi.fn(),
    spaceToScene: () => sceneFromKm,
    afterRender: (draw: () => void) => frames.push(draw),
  } as unknown as LayerCore);
  const render = () => {
    camera.updateMatrixWorld();
    for (const frame of frames) frame();
  };
  const setCamera = vi.fn((pose: GlobeCamera) => {
    camera.position.set(...cameraPosition(pose));
    camera.lookAt(0, 0, 0);
  });
  const flight = waveFlight(container, trip, arrival, { layer, globe: { setCamera } });
  const show = (share: number) => {
    flight.show(share * journeyParts(trip).travel);
    render();
  };
  const track = container.querySelector<HTMLElement>('.flight-track');
  const label = container.querySelector<HTMLElement>('.flight-site');
  return { track, label, camera, render, arrival, onEarth, show, flight, container, setCamera };
}

it.each([GW170817_TRIP, GW150914_TRIP])(
  'projects the route through the globe camera and releases the detector layer',
  (trip) => {
    const { track, label, arrival, onEarth, show, flight, container, setCamera } = mount(trip);
    show(0);
    expect(arrival.parent).toBe(onEarth);
    expect(arrival.visible).toBe(false);
    expect(track?.hidden).toBe(false);
    expect(label?.textContent).toBe(trip.source?.galaxy ?? 'Possible direction');
    expect(track?.dataset['known']).toBe(String(trip.source !== null));
    expect(Number.parseFloat(track?.style.width ?? '')).toBeGreaterThan(60);
    show(0.3);
    expect(label?.textContent).toBe('Wavefront');
    show(0.5);
    expect(label?.hidden).toBe(true);
    show(0.84);
    expect(container.textContent).toContain('Through the Solar System');
    show(0.95);
    expect(arrival.visible).toBe(true);
    expect(Number(track?.style.opacity)).toBeGreaterThan(0);
    expect(Number(track?.style.opacity)).toBeLessThan(1);
    show(1);
    expect(arrival.visible).toBe(true);
    expect(track?.hidden).toBe(true);
    expect(setCamera.mock.calls.at(-1)?.[0].distance).toBeCloseTo(4.7);
    const count = setCamera.mock.calls.length;
    show(1.2);
    expect(setCamera).toHaveBeenCalledTimes(count);
    show(0.5);
    expect(setCamera).toHaveBeenCalledTimes(count + 1);
    flight.dispose();
    expect(onEarth.children).toHaveLength(0);
    expect(container.children).toHaveLength(0);
  },
);

it('eases back from a pinch and turn without losing the route or missing a stop', () => {
  const { camera, show, flight } = mount(GW170817_TRIP);
  show(0.42);
  camera.position.multiplyScalar(2);
  camera.position.x *= -1;
  const taken = camera.position.clone();
  flight.resume(0.45 * journeyParts(GW170817_TRIP).travel);
  show(0.42001);
  expect(camera.position.distanceTo(taken) / taken.length()).toBeLessThan(0.001);
  show(0.45);
  const stop = camera.position.clone();
  show(0.44);
  show(0.45);
  expect(camera.position.distanceTo(stop)).toBeLessThan(1);
  flight.dispose();
});

it('reprojects when paused, clearing the track when it passes behind the eye', () => {
  const { show, render, camera, track, flight, setCamera } = mount(GW170817_TRIP);
  render();
  show(0);
  const before = track?.style.transform;
  camera.position.y += camera.position.length() * 0.2;
  camera.lookAt(0, 0, 0);
  render();
  expect(track?.style.transform).not.toBe(before);
  camera.rotateY(Math.PI);
  render();
  expect(track?.hidden).toBe(true);
  show(0);
  expect(setCamera).toHaveBeenCalledOnce();
  flight.dispose();
  render();
});
