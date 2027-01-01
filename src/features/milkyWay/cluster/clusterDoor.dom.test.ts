// @vitest-environment happy-dom
import { beforeEach, expect, it, vi } from 'vitest';
import { defaultViewState, type ViewState } from '../../../state/viewState';
import type { FeatureContext } from '../../feature';
import { clusterDoor, clusterOn } from './clusterDoor';
import { clusterView } from './clusterView';
import { CLUSTER_WAY_IN, clusterStop } from './clusterWayIn';

vi.mock('./clusterView', () => ({ clusterView: vi.fn() }));

const SUN_KM = [1, 2, 3] as const;
const off = defaultViewState(new Date('2027-01-01T00:00:00Z'));
const there: ViewState = { ...off, mode: 'globe', galactic: 'omega-centauri' };
const shown = vi.fn();
beforeEach(() => {
  shown.mockReset();
  vi.mocked(clusterView).mockReset().mockReturnValue({ show: shown });
});

function mounted() {
  const zoomTo = vi.fn();
  const notify = vi.fn();
  const context = { camera: { zoomTo }, notify } as unknown as FeatureContext<'camera'>;
  return { door: clusterDoor(context, vi.fn()), zoomTo, notify };
}

it('is open at the cluster alone, today', () => {
  expect(clusterOn(there)).toBe(true);
  expect(clusterOn(off)).toBe(false);
  expect(clusterOn({ ...there, galactic: 'gaia-bh1' })).toBe(false);
  expect(clusterOn({ ...there, hole: 'omega-centauri-bh2' })).toBe(false);
  expect(clusterOn({ ...there, mode: 'sky' })).toBe(false);
  expect(clusterOn({ ...there, ma: 66 })).toBe(false);
});

it('loads the cluster on the first visit, once, and shows it from then on', async () => {
  const { door } = mounted();
  door.show(off, SUN_KM);
  expect(clusterView).not.toHaveBeenCalled();
  door.show(there, SUN_KM);
  await vi.waitFor(() => {
    expect(shown).toHaveBeenLastCalledWith(SUN_KM);
  });
  door.show(off, SUN_KM);
  expect(shown).toHaveBeenLastCalledWith(null);
  door.show(there, SUN_KM);
  expect(shown).toHaveBeenLastCalledWith(SUN_KM);
  expect(clusterView).toHaveBeenCalledOnce();
});

it('shows nothing when the reader has gone before it is here', async () => {
  const { door } = mounted();
  door.show(there, SUN_KM);
  door.show(off, SUN_KM);
  await vi.waitFor(() => {
    expect(shown).toHaveBeenCalledWith(null);
  });
  expect(shown).not.toHaveBeenCalledWith(SUN_KM);
});

it('says so when it cannot load, and asks again at the next visit', async () => {
  vi.mocked(clusterView).mockImplementationOnce(() => {
    throw new Error('offline');
  });
  const { door, notify } = mounted();
  door.show(there, SUN_KM);
  await vi.waitFor(() => {
    expect(notify).toHaveBeenCalledWith(expect.stringContaining('could not load'));
  });
  door.show(off, SUN_KM);
  door.show(there, SUN_KM);
  await vi.waitFor(() => {
    expect(shown).toHaveBeenLastCalledWith(SUN_KM);
  });
});

it('goes in as far as the fast stars', () => {
  const { door, zoomTo } = mounted();
  door.goIn();
  const fast = CLUSTER_WAY_IN.at(-1);
  expect(zoomTo).toHaveBeenCalledWith(fast && clusterStop(fast));
});
