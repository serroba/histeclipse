// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import { DEFAULT_CLIMATE as CLIMATE } from '../../state/slices/climate';
import type { ClimateShown } from './shown';
import { SCENARIOS } from '../../data/warmingTypes';
import { assessedWarming } from './assessed';

const DEFAULT_CLIMATE: ClimateShown = { ...CLIMATE, year: 2050 };

it('keeps the full windows, including the unpublished gap, without inventing annual temperatures', () => {
  const jump = vi.fn();
  const { root, update } = assessedWarming(jump);
  const dates = () => root.querySelector('summary small')?.textContent;
  for (const [year, label] of [
    [2020, 'First period'],
    [2021, '2021–2040'],
    [2040, '2021–2040'],
    [2041, '2041–2060'],
    [2060, '2041–2060'],
    [2061, 'Between'],
    [2080, 'Between'],
    [2081, '2081–2100'],
    [2100, '2081–2100'],
  ] as const) {
    update({ ...DEFAULT_CLIMATE, year });
    expect(dates()).toContain(label);
    expect(root.querySelectorAll('summary .assessed-value:not([hidden])')).toHaveLength(
      label.includes('–') ? 1 : 0,
    );
  }
  for (const button of root.querySelectorAll('button')) button.click();
  expect(jump.mock.calls).toEqual([[2030], [2050], [2090]]);
});
it('compares assessed warming, including a decline, independently of the last milestone', () => {
  const { root, update } = assessedWarming(vi.fn());
  const values = () =>
    [...root.querySelectorAll('summary .assessed-value:not([hidden])')].map(
      (node) => node.textContent,
    );
  for (const [i, scenario] of SCENARIOS.entries()) {
    update({ ...DEFAULT_CLIMATE, scenario, year: 2100 });
    expect(values()[0]).toBe(
      [
        '+1.4°C1.0–1.8°C',
        '+1.8°C1.3–2.4°C',
        '+2.7°C2.1–3.5°C',
        '+3.6°C2.8–4.6°C',
        '+4.4°C3.3–5.7°C',
      ][i],
    );
  }
  update({ ...DEFAULT_CLIMATE, compare: 'SSP1-1.9' });
  expect(values()).toEqual(['+2.0°C1.6–2.5°C', '+1.6°C1.2–2.0°C']);
  update({ ...DEFAULT_CLIMATE, scenario: 'SSP1-1.9', compare: 'SSP2-4.5', year: 2100 });
  expect(values()).toEqual(['+1.4°C1.0–1.8°C', '+2.7°C2.1–3.5°C']);
  // The two columns are named as the bar names the paths, each with its code (#2418).
  expect(root.textContent).toContain(
    'Fixed periods · Very low SSP1-1.9 and Intermediate SSP2-4.5 · best estimate and very likely range',
  );
  update({ ...DEFAULT_CLIMATE, scenario: 'SSP5-8.5', year: 2100 });
  expect(root.textContent).toContain(
    'Fixed periods · Very high SSP5-8.5 · best estimate and very likely range',
  );
});
