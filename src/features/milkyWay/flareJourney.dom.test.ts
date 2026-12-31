// @vitest-environment happy-dom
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
  expect(shared.camera.distance).toBe(1.98e14);
  const rotated = { ...shared, camera: { target: { latitude: 5, longitude: 12 }, distance: 9e13 } };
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
  )({ container, afterRender: vi.fn(), requestRender: vi.fn() } as unknown as LayerHost);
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
  return { layer, journey, click, slider, zoomTo, saved: () => tick };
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
  const { layer, journey, click, slider, saved } = visit();
  expect(journey.hidden).toBe(false);
  expect(journey.querySelector('.flare-star, .flare-galaxy')).toBeNull();
  await vi.waitFor(() => {
    expect(journey.textContent).toContain('m below today');
  });
  click('Next stop');
  expect(journey.textContent).toContain('Siberia');
  expect(journey.querySelector<HTMLElement>('.flare-local')?.hidden).toBe(true);
  click('Atmosphere');
  expect(slider.getAttribute('aria-valuetext')).toContain('0.00 s');
  expect(journey.querySelector<HTMLElement>('.flare-local')?.hidden).toBe(false);
  click('Moon');
  expect(saved()).toBe(MOON);
  slider.value = '930';
  slider.dispatchEvent(new Event('input'));
  const radius = () => Number(journey.querySelector('.flare-echo')?.getAttribute('r'));
  expect(radius()).toBeCloseTo(158.6, 1);
  click('Echo');
  expect(radius()).toBeCloseTo(317.2, 1);
  click('Sources');
  const evidence = document.querySelector<HTMLDialogElement>('.flare-sources');
  if (!evidence) throw new Error('Missing evidence');
  expect(evidence.open).toBe(true);
  expect(evidence.querySelector('a')?.href).toContain('doi.org');
  evidence.querySelector('button')?.click();
  click('Previous stop');
  expect(saved()).toBe(MOON);
  layer.update(null);
  expect(journey.hidden).toBe(true);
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

it('shades both globes from the incoming side and leaves the corners transparent', () => {
  const maps: HTMLImageElement[] = [];
  vi.spyOn(HTMLImageElement.prototype, 'src', 'set').mockImplementation(function (
    this: HTMLImageElement,
  ) {
    maps.push(this);
  });
  const { layer, click, slider, journey } = visit();
  click('Atmosphere');
  const rendered: Uint8ClampedArray[] = [];
  const context = {
    drawImage: vi.fn(),
    getImageData: () => ({ data: new Uint8ClampedArray(1024 * 512 * 4).fill(180) }),
    createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    putImageData: ({ data }: { data: Uint8ClampedArray }) => {
      rendered.push(data);
    },
  };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    context as unknown as RenderingContext,
  );
  for (const map of maps) map.dispatchEvent(new Event('load'));
  expect(rendered).toHaveLength(2);
  for (const pixels of rendered) {
    expect(pixels[3]).toBe(0);
    const left = 4 * (160 * 320 + 60);
    const right = 4 * (160 * 320 + 259);
    expect(pixels[left + 3]).toBe(255);
    expect(pixels[left]).toBeGreaterThan(pixels[right] ?? 0);
  }
  const rim = journey.querySelector('.flare-air');
  const arc = () => Number(rim?.getAttribute('stroke-dasharray')?.split(' ')[0]);
  expect(arc()).toBeCloseTo(0);
  slider.value = String(DIRECT + 15);
  slider.dispatchEvent(new Event('input'));
  const partial = arc();
  expect(partial).toBeGreaterThan(0);
  click('Moon');
  expect(arc()).toBeGreaterThan(partial);
  layer.dispose?.();
});
