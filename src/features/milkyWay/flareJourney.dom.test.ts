// @vitest-environment happy-dom
import { Scene, Vector3 } from 'three';
import { afterEach, expect, it, vi } from 'vitest';
import sea from '../../../public/data/sealevel/index.json' with { type: 'json' };
import type { LayerHost } from '../../globe/layerHost';
import { defaultViewState } from '../../state/viewState';
import { isStep } from '../../state/urlSync';
import { parseViewState, serializeViewState } from '../../state/url';
import { flareJourney } from './flareJourney';
import { DIRECT, DISTANCE, ECHO, flareMoment, LOCAL, MOON, STOPS } from './flareTime';

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  document.body.replaceChildren();
});

it('travels one light-year per year through the BCE boundary and slows to seconds', () => {
  expect(DISTANCE).toBe(28400);
  let last = 0;
  for (let t = 0; t < LOCAL; t++) {
    const m = flareMoment(t);
    expect(m.travelled).toBeGreaterThanOrEqual(last);
    expect(m.travelled * DISTANCE).toBeCloseTo(DISTANCE - 2004 + m.year);
    expect(m.when).not.toMatch(/^0 /);
    last = m.travelled;
  }
  expect(flareMoment(540)).toMatchObject({ when: '1969 CE', readout: '35 light-years to Earth' });
  expect([LOCAL, DIRECT, MOON, ECHO].map((t) => flareMoment(t).when)).toEqual([
    '-0.240 s',
    '0.00 s',
    '+1.40 s',
    '+2.80 s',
  ]);
  for (const stop of STOPS.slice(1))
    expect(flareMoment(flareMoment(stop.tick).previous).next).toBe(stop.tick);
});

const now = new Date('2026-06-01T00:00:00Z');
it('shares a paused position without a history entry at each stop', () => {
  const base = defaultViewState(now);
  const open = { ...base, flare: 0 };
  const echo = { ...base, flare: ECHO };
  expect(isStep(base, open)).toBe(true);
  expect(isStep(open, echo)).toBe(false);
  expect(isStep(echo, base)).toBe(true);
  const shared = parseViewState(serializeViewState(echo), now).state;
  expect(shared).toMatchObject({ flare: ECHO, galactic: 'flare' });
  expect(shared.camera.distance).toBe(7);
  const rotated = { ...shared, camera: { target: { latitude: 5, longitude: 12 }, distance: 13 } };
  expect(parseViewState(serializeViewState(rotated), now).state.camera).toEqual(rotated.camera);
  expect(parseViewState('?flare=1001', now).state.flare).toBeNull();
});

function visit(available = true) {
  const fetchJson = vi.fn(() =>
    Promise.resolve(new Response(JSON.stringify(available ? sea : {}))),
  );
  const base = defaultViewState(now);
  let tick: number | null = null;
  const zoomTo = vi.fn(() => () => false);
  const container = document.createElement('div');
  const scene = new Scene();
  const holdPoint = vi.fn();
  const layer = flareJourney(
    {
      camera: { zoomTo, setCamera: vi.fn(), onCameraChange: vi.fn() },
      overPage: {
        add: (node) => {
          document.body.append(node);
        },
      },
      base: '/',
      fetchJson,
      globe: { addLayer: vi.fn() },
      notify: vi.fn(),
      refresh: vi.fn(),
      change(update) {
        tick = update({ ...base, flare: tick }).flare;
        layer.update(tick);
      },
    },
    () => {
      tick = null;
      layer.update(null);
    },
  )({
    container,
    scene,
    holdPoint,
    bodyFrame: () => ({ shown: true, position: new Vector3(50, 10, 30) }),
    spaceToScene: () => () => [-1, 0, 0],
    afterRender: vi.fn(),
    requestRender: vi.fn(),
  } as unknown as LayerHost<'holdPoint'>);
  layer.update(null);
  expect(fetchJson).not.toHaveBeenCalled();
  layer.update(0);
  const journey = document.querySelector<HTMLElement>('.flare-journey');
  const slider = journey?.querySelector('input');
  if (!journey || !slider) throw new Error('Missing flare controls');
  const click = (name: string) =>
    [...journey.querySelectorAll('button')]
      .find((b) => (b.getAttribute('aria-label') ?? b.textContent) === name)
      ?.click();
  return { scene, holdPoint, layer, journey, click, slider, zoomTo, saved: () => tick };
}

it('steps from the star to a shareable pulse and preserves the original Galaxy stop', () => {
  const { journey, layer, slider, click, saved, zoomTo } = visit();
  click('Star');
  expect(saved()).toBe(-180);
  expect(zoomTo).toHaveBeenCalledOnce();
  expect(journey.querySelector('.flare-jumps [aria-pressed="true"]')?.textContent).toBe('Star');
  expect(slider.getAttribute('aria-valuetext')).toContain('SGR 1806−20');
  click('Next stop');
  expect(slider.getAttribute('aria-valuetext')).toContain('0.2 s pulse');
  const pulse = { ...defaultViewState(now), flare: saved() };
  expect(parseViewState(serializeViewState(pulse), now).state.flare).toBe(-100);
  expect(parseViewState('?flare=-181', now).state.flare).toBeNull();
  click('Next stop');
  expect(saved()).toBe(0);
  expect(journey.textContent).toContain('Chauvet');
  expect(zoomTo).toHaveBeenLastCalledWith(1.98e14);
  click('Previous stop');
  expect(saved()).toBe(-100);
  click('Galaxy');
  expect(saved()).toBe(0);
  layer.dispose?.();
});

it('steps from the ice age through the pulse to the echo, opens the evidence and exits', async () => {
  const { scene, holdPoint, layer, journey, click, slider, saved } = visit();
  expect(journey.hidden).toBe(false);
  expect(journey.querySelector('.flare-star, .flare-galaxy')).toBeNull();
  await vi.waitFor(() => {
    expect(journey.textContent).toContain('m below today');
  });
  click('Next stop');
  expect(journey.textContent).toContain('Siberia');
  expect(scene.getObjectByName('flare-arrival')).toBeUndefined();
  click('Atmosphere');
  expect(slider.getAttribute('aria-valuetext')).toContain('0.00 s');
  expect(journey.querySelector('.flare-local')).toBeNull();
  expect(scene.getObjectByName('flare-arrival')?.visible).toBe(true);
  click('Moon');
  expect(saved()).toBe(MOON);
  slider.value = '930';
  slider.dispatchEvent(new Event('input'));
  expect(holdPoint.mock.lastCall?.[1]).toBeInstanceOf(Vector3);
  click('Echo');
  expect(saved()).toBe(ECHO);
  click('Sources');
  // Read in the journey's own panel: nothing opens over the flash.
  const evidence = journey.querySelector<HTMLElement>('.flare-sources');
  if (!evidence) throw new Error('Missing evidence');
  const open = () => evidence.hidden === false;
  expect(open()).toBe(true);
  expect(document.activeElement).toBe(evidence);
  expect(evidence.textContent).toContain('A magnetar: a neutron star');
  expect(evidence.querySelector('a[href*="doi.org"]')).not.toBeNull();
  click('Sources');
  expect(open()).toBe(false);
  // Moving on goes back to the story of the moment.
  click('Sources');
  click('Previous stop');
  expect(open()).toBe(false);
  expect(saved()).toBe(MOON);
  // Escape puts the sources away first, and then leaves the flare.
  click('Sources');
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
  expect(open()).toBe(false);
  expect(saved()).toBe(MOON);
  layer.update(null);
  expect(journey.hidden).toBe(true);
  expect(scene.getObjectByName('flare-arrival')).toBeUndefined();
  expect(holdPoint).toHaveBeenLastCalledWith('galactic:arrival', null);
  layer.update(DIRECT);
  expect(slider.value).toBe(String(DIRECT));
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
  expect(saved()).toBeNull();
  layer.dispose?.();
  expect(journey.isConnected).toBe(false);
});

it('plays without the sea curve, pauses, ends, replays and cancels the frame on close', async () => {
  const { journey, layer, click, slider } = visit(false);
  await vi.waitFor(() => {
    expect(journey.textContent).toContain('Sea level unavailable');
  });
  vi.useFakeTimers();
  click('Play');
  vi.advanceTimersByTime(1400);
  click('Pause');
  const held = slider.value;
  expect(Number(held)).toBeGreaterThan(20);
  vi.advanceTimersByTime(500);
  expect(slider.value).toBe(held);
  layer.update(999);
  click('Play');
  vi.advanceTimersByTime(200);
  expect(slider.value).toBe('1000');
  click('Replay');
  expect(slider.value).toBe('-180');
  layer.dispose?.();
  vi.advanceTimersByTime(200);
  expect(slider.value).toBe('-180');
});
