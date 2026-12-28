// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';

import { expect, it, vi } from 'vitest';

import { loadWarmPast } from '../data/warmPast';
import { warmShown } from '../deepTime/warmPast';
import { createTemperatureChip } from './deepBarChips';
import type { TemperatureView } from './temperatureLegend';

const index = await loadWarmPast('warmpast/index.json', (url) =>
  Promise.resolve(new Response(readFileSync(`public/data/${url}`, 'utf8'))),
);
const NO_SEA = { sea: 'off', seaDrawn: false } as const;
const VIEW: TemperatureView = {
  on: true,
  wanted: 'krapp',
  shown: 'krapp',
  show: 'change',
  changing: true,
  readings: [],
  note: null,
  records: null,
  warm: null,
};

it('Given the warm periods’ maps, Then one is picked at its moment, told of, and let go (#533)', () => {
  const handlers = {
    onTemperatureModel: vi.fn(),
    onTemperatureShow: vi.fn(),
    onMa: vi.fn(),
    onWarmPast: vi.fn(),
    onWarmSea: vi.fn(),
  };
  const chip = createTemperatureChip(document.createElement('span'), handlers);
  const { legend } = chip;
  const picker = legend.querySelector<HTMLSelectElement>('[aria-label="Past warm period"]');
  const words = legend.querySelector<HTMLElement>('[data-testid="warm-past"]');
  const model = legend.querySelector('[aria-label="Temperature model"]')?.closest('label');
  if (picker === null || words === null) throw new Error('no picker');
  chip.render(VIEW, 0.1, 0.8);
  expect(picker.closest('label')?.hidden).toBe(true);

  const keys = () =>
    ['temperature-key', 'temperature-change-key', 'temperature-given-key'].filter(
      (id) => legend.querySelector<HTMLElement>(`[data-testid="${id}"]`)?.hidden === false,
    );
  chip.render({ ...VIEW, warm: { index, shown: null, ...NO_SEA } }, 0.1, 0.8);
  expect(keys()).toEqual(['temperature-change-key']);
  expect(picker.closest('label')?.hidden).toBe(false);
  expect([...picker.querySelectorAll('optgroup')].map(({ label }) => label)).toEqual([
    'Last Interglacial',
    'Mid-Pliocene Warm Period',
  ]);
  expect([picker.value, words.hidden, model?.hidden]).toEqual(['', true, false]);
  picker.value = 'mpwp:pliomip2';
  picker.dispatchEvent(new Event('change'));
  expect(handlers.onMa).toHaveBeenCalledWith(3.205, true);
  expect(handlers.onWarmPast).toHaveBeenCalledWith('mpwp:pliomip2', 'all');

  const heading = legend.querySelector('.temperature-heading');
  chip.render(
    { ...VIEW, warm: { index, shown: warmShown(index, 'mpwp:pliomip2', 3.205), ...NO_SEA } },
    3.205,
    540,
  );
  expect([picker.value, words.hidden, model?.hidden]).toEqual(['mpwp:pliomip2', false, true]);
  expect(keys(), 'the key whose grey is no change').toEqual(['temperature-given-key']);
  expect(words.textContent).toContain('An analogue, not a forecast.');
  expect(words.querySelector('a')?.getAttribute('href')).toContain('doi.org');
  expect(heading?.textContent).toContain('than before industry, over a year');
  const summer = warmShown(index, 'lig127k:ensemble-jja', 0.127);
  chip.render({ ...VIEW, warm: { index, shown: summer, ...NO_SEA } }, 0.127, 0.8);
  expect(heading?.textContent).toContain('over June to August');

  picker.value = '';
  picker.dispatchEvent(new Event('change'));
  expect(handlers.onMa).toHaveBeenCalledTimes(1);
  expect(handlers.onWarmPast).toHaveBeenLastCalledWith(null, 'ice');
});

it('Given a warm period on the globe, Then the land a higher sea could cover is offered, keyed and qualified (#2328)', () => {
  const handlers = {
    onTemperatureModel: vi.fn(),
    onTemperatureShow: vi.fn(),
    onMa: vi.fn(),
    onWarmPast: vi.fn(),
    onWarmSea: vi.fn(),
  };
  const chip = createTemperatureChip(document.createElement('span'), handlers);
  const { legend } = chip;
  const box = legend.querySelector<HTMLInputElement>('input[type="checkbox"]');
  const key = legend.querySelector<HTMLElement>('[data-testid="sea-range-key"]');
  const words = legend.querySelector<HTMLElement>('[data-testid="sea-range"]');
  if (box === null || key === null || words === null) throw new Error('no switch');
  // A box off the page tells no one it was clicked.
  document.body.append(legend);
  const offered = () => box.closest('div')?.hidden === false;
  chip.render({ ...VIEW, warm: { index, shown: null, ...NO_SEA } }, 0.1, 0.8);
  expect(offered(), 'no period, no range').toBe(false);

  const interglacial = warmShown(index, 'lig127k:ensemble', 0.127);
  chip.render({ ...VIEW, warm: { index, shown: interglacial, ...NO_SEA } }, 0.127, 0.8);
  expect([offered(), box.checked, key.hidden, words.hidden]).toEqual([true, false, true, true]);
  box.click();
  expect(handlers.onWarmSea).toHaveBeenLastCalledWith('range');

  const on = { index, sea: 'range' } as const;
  chip.render({ ...VIEW, warm: { ...on, shown: interglacial, seaDrawn: false } }, 0.127, 0.8);
  expect([key.hidden, words.textContent]).toEqual([true, 'Working out how far the sea reaches…']);
  chip.render({ ...VIEW, warm: { ...on, shown: interglacial, seaDrawn: true } }, 0.127, 0.8);
  expect([...key.children].map((row) => row.textContent)).toEqual([
    'Under water with the sea 6 m higher',
    'Under water only with it 9 m higher',
  ]);
  expect(words.textContent).toContain('the highest the sea stood in the whole period');
  expect(words.textContent).toContain('An analogue, not a forecast');

  const pliocene = warmShown(index, 'mpwp:pliomip2', 3.205);
  chip.render({ ...VIEW, warm: { ...on, shown: pliocene, seaDrawn: true } }, 3.205, 540);
  expect(key.textContent).toContain('19.2 m');
  expect(words.textContent, 'who gives no range').toContain('no precise peak can be given yet');
  box.click();
  expect(handlers.onWarmSea).toHaveBeenLastCalledWith('off');
});
