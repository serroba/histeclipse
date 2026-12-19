// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import type { Galaxy, Survey } from '../../data/survey';
import { createSurvey } from './survey';
import { plot } from './webPlot';

vi.mock('./webPlot', () => ({ plot: vi.fn() }));
const first: Galaxy = [
  '39627854840859337',
  219.1184458200907,
  2.8157617304445903,
  0.38464126581956937,
];
const second: Galaxy = ['39627872565986161', 192.4, 0.5, 0.178];
const extra: Galaxy = ['39627691787292848', 218.25, -0.52, 0.351];
const content = (selector: string) => document.querySelector(selector)?.textContent;
function click(label: string) {
  const node = [...document.querySelectorAll('button')].find(
    (b) => b.textContent === label || b.getAttribute('aria-label') === label,
  );
  if (!node) throw new Error('Missing ' + label);
  node.click();
}

function setup(key = 'desi', rows: Galaxy[] = [first, second]) {
  const load = vi.fn<Survey['load']>().mockResolvedValue([extra, first]);
  const data = {
    total: 3,
    rows,
    tiles: [
      { id: 'sky-4-2', sky: 4, depth: 2, count: 2 },
      { id: 'sky-3-0', sky: 3, depth: 0, count: 1 },
    ],
    load,
  };
  const choose = vi.fn();
  const chart = { canvas: document.createElement('canvas'), show: vi.fn(), dispose: vi.fn() };
  vi.mocked(plot).mockReturnValue(chart);
  const viewer = createSurvey(document.body, data, choose);
  viewer.render(key, null, 'physical');
  const pick = vi.mocked(plot).mock.calls[0]?.[0];
  return { load, viewer, choose, chart, pick };
}

afterEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

it('preserves long IDs while picking and following a target across the seam to its region', async () => {
  const { load, viewer, choose, chart, pick } = setup();
  expect(load).not.toHaveBeenCalled();
  expect(content('.web-id')).toContain(first[0]);
  expect(content('dl')).toContain('0.384641');
  expect(content('.web-guide')).toContain('CC BY 4.0');
  pick?.(1);
  expect(choose).toHaveBeenLastCalledWith(expect.objectContaining({ cosmos: 'desi-' + second[0] }));
  chart.canvas.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
  expect(content('.web-id')).toContain(first[0]);
  click('View 2 galaxies');
  expect(load).toHaveBeenCalledWith('sky-4-2');
  await Promise.resolve();
  expect(viewer.snapshot().cosmos).toBe('desi-4-2-' + first[0]);
  expect(content('.web-intro')).toContain('RA 210–230°');
  click('Next galaxy');
  expect(content('.web-id')).toContain(extra[0]);
  click('Previous galaxy');
  click('Overview');
  expect(viewer.snapshot().cosmos).toBe('desi-' + first[0]);
  expect(load).toHaveBeenCalledOnce();
  viewer.dispose();
  expect(chart.dispose).toHaveBeenCalledOnce();
});

it('restores a shared ID, retries missing data without replacing the previous picture and drops late loads', async () => {
  const { load, viewer, chart } = setup('desi-4-2-' + extra[0]);
  await Promise.resolve();
  expect(content('.web-id')).toContain(extra[0]);
  click('Overview');
  load.mockRejectedValueOnce(new Error('offline'));
  click('View 2 galaxies');
  await vi.waitFor(() => {
    expect(content('.web-status')).toContain('unavailable');
  });
  expect(content('.web-id')).toContain(first[0]);
  click('Retry region');
  await Promise.resolve();
  expect(content('.web-window')).toContain('Current region');
  click('Overview');
  click('View 2 galaxies');
  click('Overview');
  await Promise.resolve();
  expect(viewer.snapshot().cosmos).toBe('desi-' + first[0]);
  load.mockRejectedValueOnce(new Error('late'));
  click('View 2 galaxies');
  viewer.dispose();
  await Promise.resolve();
  expect(chart.dispose).toHaveBeenCalledOnce();
  expect(content('.web-status')).not.toContain('unavailable');
});

it('allows an independent sky and depth choice, rejecting an ID outside the chosen window', async () => {
  const { load, viewer, chart } = setup('desi-00000000000000000');
  expect(content('.web-status')).toContain('outside');
  const fields = document.querySelectorAll('select');
  for (const [i, field] of fields.entries()) {
    field.value = i === 0 ? '3' : '0';
    field.dispatchEvent(new Event('change'));
  }
  load.mockResolvedValueOnce([second]);
  click('View 1 galaxies');
  await Promise.resolve();
  expect(viewer.snapshot().cosmos).toBe('desi-3-0-' + second[0]);
  click('Overview');
  chart.canvas.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
  expect(content('.web-id')).toContain(first[0]);
  viewer.dispose();
});

it('keeps mobile batches bounded and reaches every galaxy without more requests', () => {
  const media = window.matchMedia('(max-width: 740px)');
  vi.spyOn(window, 'matchMedia').mockReturnValue(media);
  vi.spyOn(media, 'matches', 'get').mockReturnValue(true);
  const rows = Array.from({ length: 2052 }, (_, i): Galaxy => [
    String(39627854840859337n + BigInt(i)),
    156,
    1,
    0.241,
  ]);
  const { viewer, load, chart, pick } = setup('desi', rows);
  expect(chart.show.mock.calls.at(-1)?.[0]).toHaveLength(2048);
  click('Next batch');
  expect(chart.show.mock.calls.at(-1)?.[0]).toHaveLength(4);
  pick?.(3);
  expect(viewer.snapshot().cosmos).toBe('desi-' + String(rows.at(-1)?.[0]));
  click('Next batch');
  expect(viewer.snapshot().cosmos).toBe('desi-' + first[0]);
  expect(load).not.toHaveBeenCalled();
  viewer.dispose();
});
