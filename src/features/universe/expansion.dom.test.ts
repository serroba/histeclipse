// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import catalogue from '../../../e2e/fixtures/universe/landmarks.json' with { type: 'json' };
import { CMB_AGE, TODAY } from '../../astro/expansion';
import { createExpansion } from './expansion';

const load = vi.hoisted(() => vi.fn());
vi.mock('../../data/scientificSources', () => ({ loadLandmarks: load }));

const galaxy = 'jades-gs-z14-0';
const find = (selector: string) => document.querySelector(selector)?.textContent;
function click(label: string) {
  const button = [...document.querySelectorAll('button')].find((b) => b.textContent === label);
  if (!button) throw new Error('Missing button ' + label);
  button.click();
}
function open() {
  const choose = vi.fn();
  const viewer = createExpansion(document.body, vi.fn(), choose);
  viewer.render(galaxy, null, 'physical');
  return { viewer, choose };
}
afterEach(() => {
  load.mockReset();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

it('follows the same region and a single photon from emission to arrival', async () => {
  load.mockResolvedValue(catalogue);
  const { viewer, choose } = open();
  await vi.waitFor(() => {
    expect(find('.cosmos-evidence a')).toContain('14.1793');
  });
  expect(find('.cosmos-age strong')).toBe('7.00 billion years');
  expect(find('.cosmos-region strong')).toBe('19.2');
  click('Comoving');
  expect(find('.cosmos-beam strong')).toBe('8.9');
  expect(find('.cosmos-moment')).toContain('today’s spacing');
  click('Physical');
  click('CMB');
  expect(choose).toHaveBeenLastCalledWith({
    cosmos: galaxy,
    ageGyr: CMB_AGE,
    cosmicScale: 'physical',
  });
  expect(find('.cosmos-beam strong')).toBe('Not emitted');
  click('Comoving');
  expect(find('.cosmos-moment')).toContain('Before emission');
  expect(find('.cosmos-region strong')).toBe('33.7');
  click('Emission');
  expect(choose).toHaveBeenLastCalledWith({
    cosmos: galaxy,
    ageGyr: 0.29,
    cosmicScale: 'comoving',
  });
  expect(find('.cosmos-beam strong')).toBe('33.7');
  click('Physical');
  expect(find('.cosmos-beam strong')).toBe('2.2');
  expect(find('.cosmos-region strong')).toBe('2.2');
  click('Today');
  expect(choose).toHaveBeenLastCalledWith({
    cosmos: galaxy,
    ageGyr: TODAY,
    cosmicScale: 'physical',
  });
  expect(find('.cosmos-region strong')).toBe('33.7');
  expect(find('.cosmos-beam strong')).toBe('0');
  expect(find('.cosmos-shell strong')).toBe('45.3');
  expect(find('.cosmos-edge strong')).toBe('46.2');
  const select = document.querySelector('select');
  if (!select) throw new Error('Missing catalogue');
  select.value = 'cmb';
  select.dispatchEvent(new Event('change'));
  expect(choose).toHaveBeenLastCalledWith({
    cosmos: 'cmb',
    ageGyr: CMB_AGE,
    cosmicScale: 'physical',
  });
  expect(find('.cosmos-region strong')).toBe(find('.cosmos-shell strong'));
  expect(find('.cosmos-beam strong')).toBe(find('.cosmos-shell strong'));
  viewer.render(galaxy, 0.29, 'comoving');
  expect(find('.cosmos-region strong')).toBe('33.7');
  viewer.render('unknown', 3, 'physical');
  expect(find('.cosmos-notice')).toContain('Unknown source');
  viewer.dispose();
});

it('keeps the local clock working during an outage and ignores a late retry after close', async () => {
  load.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(catalogue);
  const { viewer } = open();
  await vi.waitFor(() => {
    expect(find('.cosmos-notice')).toContain('unavailable');
  });
  click('Emission');
  expect(find('.cosmos-age strong')).toBe('372 thousand years');
  expect(viewer.snapshot()).toEqual({ cosmos: 'cmb', ageGyr: CMB_AGE, cosmicScale: 'physical' });
  click('Retry catalogue');
  viewer.dispose();
  await Promise.resolve();
  expect(document.querySelectorAll('option')).toHaveLength(1);
});

it('commits on pause, visibility loss and arrival, and cancels pending frames on close', () => {
  load.mockResolvedValue(catalogue);
  let frame: FrameRequestCallback | undefined;
  vi.stubGlobal('requestAnimationFrame', (tick: FrameRequestCallback) => {
    frame = tick;
    return 1;
  });
  vi.stubGlobal('cancelAnimationFrame', () => {
    frame = undefined;
  });
  vi.spyOn(performance, 'now').mockReturnValue(0);
  const { viewer, choose } = open();
  click('Play');
  frame?.(500);
  frame?.(510);
  expect(choose).not.toHaveBeenCalled();
  frame?.(1200);
  expect(choose).toHaveBeenCalledOnce();
  frame?.(1600);
  click('Pause');
  expect(choose).toHaveBeenCalledTimes(2);
  expect(frame).toBeUndefined();
  click('Play');
  document.dispatchEvent(new Event('visibilitychange'));
  expect(frame).toBeUndefined();
  click('Play');
  frame?.(24000);
  expect(choose).toHaveBeenLastCalledWith({
    cosmos: galaxy,
    ageGyr: TODAY,
    cosmicScale: 'physical',
  });
  click('Play');
  frame?.(0);
  expect(find('.cosmos-age strong')).toBe('372 thousand years');
  viewer.dispose();
  expect(frame).toBeUndefined();
});

it('honours motion preferences and commits a slider drag only on release', async () => {
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  vi.spyOn(window, 'matchMedia').mockReturnValue(media);
  const prefers = vi.spyOn(media, 'matches', 'get').mockReturnValue(true);
  load.mockRejectedValue(new Error('offline'));
  const { viewer, choose } = open();
  click('Step');
  expect(choose).toHaveBeenCalledOnce();
  const slider = document.querySelector('input');
  if (!slider) throw new Error('Missing clock');
  slider.value = '0';
  slider.dispatchEvent(new Event('input'));
  expect(choose).toHaveBeenCalledOnce();
  expect(slider.getAttribute('aria-valuetext')).toBe('372 thousand years');
  slider.dispatchEvent(new Event('change'));
  expect(choose).toHaveBeenLastCalledWith({
    cosmos: galaxy,
    ageGyr: CMB_AGE,
    cosmicScale: 'physical',
  });
  prefers.mockReturnValue(false);
  media.dispatchEvent(new Event('change'));
  click('Play');
  prefers.mockReturnValue(true);
  media.dispatchEvent(new Event('change'));
  expect(find('.cosmos-rail button')).toBe('Step');
  viewer.dispose();
  await Promise.resolve();
  expect(find('.cosmos-notice')).not.toContain('Retry');
});
