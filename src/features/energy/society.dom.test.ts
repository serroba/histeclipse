// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { it, expect, vi } from 'vitest';
import { SOCIETY } from '../../data/energyDownloads';
import { loadComparison, type Comparison } from '../../data/energySociety';
import { societyNotes } from './society';

const raw = (key: Comparison) => readFileSync('public/' + SOCIETY[key], 'utf8');
const fetchJson = vi.fn((url: string) =>
  Promise.resolve(new Response(readFileSync('public' + url, 'utf8'))),
);
const loader = { base: '/', fetchJson };
function required<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error('Missing comparison control');
  return value;
}
function open(panel: HTMLDetailsElement) {
  panel.open = true;
  panel.dispatchEvent(new Event('toggle'));
}
it('loads one account at a time and retains the selected year when the end use changes', async () => {
  fetchJson.mockClear();
  const world = required(societyNotes(loader, 'world'));
  const [uses, returns, indicators] = world.querySelectorAll('details');
  expect(indicators?.textContent).toContain('GDP per unit of energy rose 1.55%');
  expect(indicators?.textContent).toContain('overlapping uncertainty intervals');
  expect(indicators?.querySelector('a')?.getAttribute('href')).toContain(SOCIETY.indicators);
  expect(fetchJson).not.toHaveBeenCalled();
  open(required(uses));
  await vi.waitFor(() => {
    expect(world.textContent).toContain('174,269.9 final');
  });
  open(required(uses));
  expect(fetchJson.mock.calls).toEqual([['/' + SOCIETY.uses]]);
  const select = required(world.querySelector('select'));
  expect(select.options).toHaveLength(24);
  const slider = required(world.querySelector('input'));
  slider.value = '2000';
  slider.dispatchEvent(new Event('input'));
  expect(world.textContent).toContain('55.5');
  select.selectedIndex = 0;
  select.dispatchEvent(new Event('change'));
  expect(world.querySelector('input')?.value).toBe('2000');
  open(required(returns));
  await vi.waitFor(() => {
    expect(returns?.textContent).toContain('88.19 of 100');
  });
  const year = required(required(returns).querySelector('input'));
  year.value = '1995';
  year.dispatchEvent(new Event('input'));
  expect(returns?.textContent).toContain('estimated for this year');
  expect(world.querySelector('input')?.value).toBe('2000');
});

it('keeps independent food estimates, regional records and download links available after a failure', async () => {
  fetchJson.mockResolvedValueOnce(new Response('', { status: 503 }));
  const food = required(societyNotes(loader, 'food'));
  const panel = required(food.querySelector('details'));
  open(panel);
  await vi.waitFor(() => {
    expect(panel.textContent).toContain('reopen to retry');
  });
  expect(food.textContent).toContain('eleven years');
  panel.open = false;
  open(panel);
  await vi.waitFor(() => {
    expect(panel.textContent).toContain('2,377 average');
  });
  expect(panel.textContent).toContain('3,024.16');
  expect(societyNotes(loader, 'biomass')?.textContent).toContain('1.5, 3 or 5 kg');
  expect(societyNotes(loader, 'labour')).toBeNull();
});

it('rejects malformed years, missing indicators and inconsistent accounting', async () => {
  for (const [key, from, to] of [
    ['uses', 'year,scope', 'x,scope'],
    ['uses', '2000,', '2001,'],
    ['uses', ',Lighting,', ',,'],
    ['uses', '558.972985113', '6'],
    ['uses', '2000,agriculture', '2000,extra,agriculture'],
    ['uses', '2000,agriculture', '2000,unknown'],
    ['dietary', ',E,', ',L,'],
    ['dietary', '2709', ''],
    ['dietary', '2330', '10'],
    ['returns', 'extrapolated', 'annual'],
    ['returns', '89.570536', '0'],
    ['returns', '2.143336', '10'],
    ['returns', '12.068364', '10'],
  ] as const) {
    const text = raw(key).replace(from, to);
    expect(text).not.toBe(raw(key));
    await expect(
      loadComparison(() => Promise.resolve(new Response(text)), '', key),
    ).rejects.toThrow();
  }
});
