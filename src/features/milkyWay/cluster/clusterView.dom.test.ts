// @vitest-environment happy-dom
import { beforeEach, expect, it, vi } from 'vitest';
import { type ClusterStars, loadClusterStars } from '../../../data/clusterStars';
import type { LayerHost } from '../../../globe/layerHost';
import type { AnimationScheduler } from '../../../util/animationLoop';
import type { FeatureContext } from '../../feature';
import { type ClusterInput, clusterLayer } from './clusterLayer';
import { clusterView } from './clusterView';
import { CLUSTER_WAY_IN, clusterStop } from './clusterWayIn';
import { holdsWithin } from './fastStars';

vi.mock('../../../data/clusterStars', () => ({ loadClusterStars: vi.fn() }));
vi.mock('./clusterLayer', () => ({ clusterLayer: vi.fn() }));

const SUN_KM = [1.2e8, -8e7, -3.5e7] as const;
const STARS = { count: 1 } as ClusterStars;
const update = vi.fn<(input: ClusterInput | null) => void>();
let seen: (lightYears: number | null) => void = () => undefined;
let still = false;

beforeEach(() => {
  update.mockReset();
  still = false;
  vi.mocked(loadClusterStars).mockReset().mockResolvedValue(STARS);
  vi.mocked(clusterLayer).mockImplementation((tell) => {
    seen = tell;
    return () => ({ update });
  });
  vi.stubGlobal('matchMedia', () => ({ matches: still }));
});

function mounted() {
  let now = 0;
  let waiting: ((now: number) => void) | null = null;
  const scheduler: AnimationScheduler = {
    now: () => now,
    request: (callback) => {
      waiting = callback;
      return 1;
    },
    cancel: () => {
      waiting = null;
    },
  };
  const container = document.createElement('div');
  const zoomTo = vi.fn();
  const notify = vi.fn();
  const smallHole = vi.fn();
  const context = {
    fetchJson: vi.fn(),
    notify,
    camera: { zoomTo },
    globe: {
      addLayer: (factory: (host: LayerHost) => unknown) =>
        factory({ container } as unknown as LayerHost),
    },
  } as unknown as FeatureContext<'camera'>;
  const view = clusterView(context, smallHole, scheduler);
  const tick = (ms: number) => {
    now += ms;
    const run = waiting;
    waiting = null;
    run?.(now);
  };
  const button = (text: string) => {
    const found = [...container.querySelectorAll('button')].find((each) =>
      each.textContent.includes(text),
    );
    if (!found) throw new Error(`No button ${text}`);
    return found;
  };
  const running = () => waiting !== null;
  return { view, container, zoomTo, notify, smallHole, tick, running, button };
}

it('fetches the stars once, and draws the cluster before and after they are here', async () => {
  const { view } = mounted();
  expect(loadClusterStars).not.toHaveBeenCalled();
  view.show(SUN_KM);
  expect(update.mock.lastCall?.[0]).toMatchObject({ stars: null, sunKm: SUN_KM, phase: 0.5 });
  await vi.waitFor(() => {
    expect(update.mock.lastCall?.[0]?.stars).toBe(STARS);
  });
  view.show(SUN_KM);
  expect(loadClusterStars).toHaveBeenCalledOnce();
});

it('tells its story in the page only while it is there to tell', () => {
  const { view, container, zoomTo, smallHole, button } = mounted();
  view.show(SUN_KM);
  expect(container.querySelector('section')).toBeNull();
  seen(5);
  const corner = container.querySelector('section');
  expect(corner?.getAttribute('aria-label')).toBe('Omega Centauri');
  expect(corner?.textContent).toContain('1 second here is about 200 years');
  button('See it close up').click();
  expect(smallHole).toHaveBeenCalledOnce();
  button('Fast stars').click();
  const fast = CLUSTER_WAY_IN.at(-1);
  expect(zoomTo).toHaveBeenCalledWith(fast && clusterStop(fast));
  seen(2000);
  expect(container.querySelector('section')).toBeNull();
  seen(5);
  seen(null);
  expect(container.querySelector('section')).toBeNull();
});

it('draws a circle for each mass a pick gives, and none for none', () => {
  const { view, button } = mounted();
  view.show(SUN_KM);
  seen(0.66);
  button('8,200').click();
  expect(update.mock.lastCall?.[0]?.rings).toEqual([holdsWithin(8200, 113)]);
  button('none needed').click();
  expect(update.mock.lastCall?.[0]?.rings).toEqual([]);
  button('13,000').click();
  expect(update.mock.lastCall?.[0]?.rings).toHaveLength(2);
});

it('keeps the stars moving while it is gone to, round and round', () => {
  const { view, tick, running } = mounted();
  view.show(SUN_KM);
  tick(0);
  tick(1400);
  const moved = update.mock.lastCall?.[0]?.phase ?? 0;
  expect(moved).toBeGreaterThan(0.5);
  for (let frame = 0; frame < 200; frame += 1) tick(100);
  expect(update.mock.lastCall?.[0]?.phase).toBeLessThan(1);
  view.show(null);
  expect(update).toHaveBeenLastCalledWith(null);
  expect(running()).toBe(false);
  update.mockClear();
  view.show(null);
  expect(update).not.toHaveBeenCalled();
  view.show(SUN_KM);
  expect(update.mock.lastCall?.[0]?.phase).toBe(0.5);
});

it('holds the stars still, as measured, for a reader who asks for less motion', () => {
  still = true;
  const { view, container, running } = mounted();
  view.show(SUN_KM);
  seen(5);
  expect(running()).toBe(false);
  expect(container.textContent).not.toContain('1 second here');
});

it('says in the story, and not over it, that the stars could not be had', async () => {
  vi.mocked(loadClusterStars).mockRejectedValueOnce(new Error('offline'));
  const { view, container, notify, button } = mounted();
  view.show(SUN_KM);
  seen(62);
  expect(container.textContent).toContain('on their way');
  await vi.waitFor(() => {
    expect(container.textContent).toContain('could not load');
  });
  expect(notify).not.toHaveBeenCalled();
  button('Try again').click();
  await vi.waitFor(() => {
    expect(update.mock.lastCall?.[0]?.stars).toBe(STARS);
  });
});
