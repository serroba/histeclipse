// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import type { Survey } from '../../data/survey';
import { surveyModule } from '../universe';
import { surveySky } from './surveySky';

vi.mock('../universe', () => ({ surveyModule: vi.fn() }));
type Module = Awaited<ReturnType<typeof surveyModule>>;
const target = 'desi-4-2-39627854840859337';

function setup() {
  const root = document.createElement('section');
  const fetchJson = vi.fn();
  const select = vi.fn();
  const invalidate = vi.fn();
  const viewer = {
    draw: vi.fn(),
    hit: vi.fn(),
    selectedGalaxy: vi.fn(),
    render: vi.fn(),
    snapshot: vi.fn(),
    dispose: vi.fn(),
  };
  const data: Survey = {
    total: 1,
    rows: [['39627854840859337', 219, 2.8, 0.38]],
    tiles: [],
    load: vi.fn(),
  };
  const loadSurvey = vi.fn<Module['loadSurvey']>().mockResolvedValue(data);
  const createSurvey = vi.fn<Module['createSurvey']>().mockReturnValue(viewer);
  vi.mocked(surveyModule).mockResolvedValue({ loadSurvey, createSurvey });
  const fly = vi.fn();
  const sky = surveySky(root, fetchJson, select, invalidate, fly);
  const controls = root.querySelector('details');
  if (!controls) throw new Error('Missing survey controls');
  return {
    sky,
    fly,
    controls,
    createSurvey,
    loadSurvey,
    viewer,
    select,
    invalidate,
    fetchJson,
    data,
  };
}

afterEach(() => {
  vi.resetAllMocks();
});

it('loads on first use, tracks the latest selection and leaves ordinary camera frames alone', async () => {
  const { sky, fly, controls, loadSurvey, createSurvey, viewer, fetchJson, invalidate, select } =
    setup();
  expect(controls.hidden).toBe(true);
  expect(surveyModule).not.toHaveBeenCalled();
  expect(sky.update(null)).toBeUndefined();
  expect(controls.textContent).toContain('Loading');
  expect(sky.hit(10, 25)).toBe(false);
  sky.update(target);
  expect(controls.open).toBe(true);
  await vi.waitFor(() => {
    expect(viewer.render).toHaveBeenCalledWith(target);
  });
  expect(loadSurvey).toHaveBeenCalledWith(fetchJson);
  expect(invalidate).toHaveBeenCalledOnce();
  expect(sky.update(target)).toBe(viewer);
  expect(viewer.render).toHaveBeenCalledOnce();
  sky.update('galaxy-m31');
  expect(viewer.render).toHaveBeenLastCalledWith('desi');
  expect(sky.hit(10, 25)).toBe(false);
  expect(controls.open).toBe(false);
  viewer.hit.mockReturnValueOnce(true);
  viewer.selectedGalaxy.mockReturnValueOnce(['39627854840859337', 219, 2.8, 0.38]);
  expect(sky.hit(20, 80)).toBe(true);
  expect(fly).toHaveBeenCalledWith(expect.objectContaining({ ra: 219, dec: 2.8 }));
  expect(viewer.hit).toHaveBeenLastCalledWith(20, 80);
  expect(controls.open).toBe(true);
  const choose = createSurvey.mock.calls[0]?.[2];
  choose?.({ cosmos: target, ageGyr: null, cosmicScale: 'physical' });
  expect(select).toHaveBeenCalledWith(target);
  sky.update(target);
  expect(viewer.render).toHaveBeenCalledTimes(2);
  expect(surveyModule).toHaveBeenCalledOnce();
  expect(loadSurvey).toHaveBeenCalledOnce();
});

it('releases the inspector when zooming in but keeps the overview for the next zoom out', async () => {
  const { sky, controls, loadSurvey, createSurvey, viewer, data } = setup();
  sky.update(target);
  await vi.waitFor(() => {
    expect(viewer.render).toHaveBeenCalledOnce();
  });
  sky.hide();
  sky.hide();
  expect(viewer.dispose).toHaveBeenCalledOnce();
  expect(controls.hidden).toBe(true);
  expect(sky.hit(5, 7)).toBe(false);
  sky.update(null);
  await vi.waitFor(() => {
    expect(createSurvey).toHaveBeenCalledTimes(2);
  });
  expect(createSurvey.mock.calls[1]?.[1]).toBe(data);
  expect(viewer.render).toHaveBeenLastCalledWith('desi');
  expect(loadSurvey).toHaveBeenCalledOnce();
  expect(controls.open).toBe(false);
});

it('cancels before a late module import can start an overview request', async () => {
  const { sky, loadSurvey } = setup();
  sky.update(null);
  sky.hide();
  await Promise.resolve();
  expect(loadSurvey).not.toHaveBeenCalled();
});

it('shares a pending overview across a quick zoom reversal and renders only the new target', async () => {
  const { sky, loadSurvey, viewer, data } = setup();
  let finish: () => void = vi.fn();
  loadSurvey.mockReturnValueOnce(
    new Promise<Survey>((resolve) => {
      finish = () => {
        resolve(data);
      };
    }),
  );
  sky.update(null);
  await Promise.resolve();
  expect(loadSurvey).toHaveBeenCalledOnce();
  sky.hide();
  sky.update(target);
  await Promise.resolve();
  finish();
  await vi.waitFor(() => {
    expect(viewer.render).toHaveBeenCalledWith(target);
  });
  expect(viewer.render).toHaveBeenCalledOnce();
  expect(loadSurvey).toHaveBeenCalledOnce();
});

it('offers a retry after a failed request without refetching on each frame', async () => {
  const { sky, controls, loadSurvey, viewer } = setup();
  loadSurvey.mockRejectedValueOnce(new Error('Offline'));
  sky.update(null);
  await vi.waitFor(() => {
    expect(controls.querySelector('[role=alert]')).not.toBeNull();
  });
  expect(controls.open).toBe(true);
  sky.update(target);
  expect(surveyModule).toHaveBeenCalledOnce();
  controls.querySelector('button')?.click();
  expect(controls.querySelector('[role=alert]')).toBeNull();
  await vi.waitFor(() => {
    expect(viewer.render).toHaveBeenCalledWith(target);
  });
  expect(loadSurvey).toHaveBeenCalledTimes(2);
});

it('drops a late error while hidden and allows a new request on return', async () => {
  const { sky, controls, loadSurvey, viewer } = setup();
  loadSurvey.mockRejectedValueOnce(new Error('Offline'));
  sky.update(null);
  await Promise.resolve();
  sky.hide();
  await Promise.resolve();
  await Promise.resolve();
  expect(controls.querySelector('[role=alert]')).toBeNull();
  expect(controls.open).toBe(false);
  sky.update(null);
  await vi.waitFor(() => {
    expect(viewer.render).toHaveBeenCalledWith('desi');
  });
  expect(loadSurvey).toHaveBeenCalledTimes(2);
});
