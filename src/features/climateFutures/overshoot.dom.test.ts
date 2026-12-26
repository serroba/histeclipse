// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import file from '../../../public/data/overshoot.json';
import { overshoot, overshootSource } from './overshoot';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
});
afterEach(() => {
  vi.useRealTimers();
  document.body.replaceChildren();
});

async function opened() {
  const fetchJson = vi.fn(() => Promise.resolve(Response.json(file)));
  const part = overshoot();
  const row = document.createElement('details');
  row.open = true;
  row.append(part.root);
  // Happy DOM shuts a row on any click in it; a browser only on its summary.
  part.root.addEventListener('click', (event) => {
    event.stopPropagation();
  });
  document.body.append(row);
  const source = overshootSource('/', fetchJson);
  part.update(source);
  expect(part.root.textContent).toContain('Loading the paths');
  await vi.waitFor(() => {
    expect(part.root.querySelector('figure')).not.toBeNull();
  });
  const slider = part.root.querySelector('input');
  const play = part.root.querySelector('button');
  if (!slider || !play) throw new Error('No slider or button');
  return { ...part, row, source, fetchJson, slider, play };
}

it('opens where both are equally warm again, and follows its own slider', async () => {
  const { root, slider, update, source, fetchJson } = await opened();
  expect(slider.value).toBe('2150');
  expect(root.textContent).toContain('both paths are 1.5 °C warmer');
  expect(root.querySelectorAll('.overshoot-peak')).toHaveLength(2);
  expect([...new Set([...root.querySelectorAll('a')].map(({ href }) => href))]).toEqual([
    'https://doi.org/10.5194/esd-17-893-2026',
    'https://doi.org/10.5281/zenodo.25384416',
    'https://doi.org/10.5281/zenodo.25335066',
    'https://doi.org/10.5194/egusphere-2026-3874',
    'https://doi.org/10.5281/zenodo.4589727',
  ]);
  slider.value = '2050';
  slider.dispatchEvent(new Event('input'));
  expect(root.querySelector('output')?.textContent).toBe('2050');
  expect(root.querySelectorAll('.overshoot-peak')).toHaveLength(0);
  update(source);
  expect(slider.value).toBe('2050');
  expect(fetchJson).toHaveBeenCalledOnce();
});

it('plays from the start to 2300, pauses, and carries on from there', async () => {
  const { root, slider, play } = await opened();
  play.click();
  expect(slider.value).toBe('2010');
  expect(play.textContent).toBe('Pause');
  expect(root.querySelector('.overshoot-said')?.getAttribute('aria-live')).toBe('off');
  vi.advanceTimersByTime(120 * 4);
  expect(slider.value).toBe('2030');
  play.click();
  vi.advanceTimersByTime(2000);
  expect(slider.value).toBe('2030');
  play.click();
  vi.runAllTimers();
  expect(slider.value).toBe('2300');
  expect(play.textContent).toBe('Play');
  expect(root.querySelector('.overshoot-said')?.getAttribute('aria-live')).toBe('polite');
  play.click();
  expect(slider.value).toBe('2010');
});

it('stops playing when its row is shut', async () => {
  const { row, slider, play } = await opened();
  play.click();
  row.open = false;
  vi.runAllTimers();
  expect(slider.value).toBe('2010');
  expect(play.textContent).toBe('Play');
});

it('says so when the file cannot be had', async () => {
  const { root, update } = overshoot();
  update(undefined);
  expect(root.textContent).toContain('Loading');
  update(() => Promise.reject(new Error('offline')));
  await vi.waitFor(() => {
    expect(root.querySelector('[role=status]')?.textContent).toBe('Could not load these paths.');
  });
});
