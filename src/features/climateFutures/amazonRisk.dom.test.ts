// @vitest-environment happy-dom
import { it, expect, vi } from 'vitest';
import { amazonRisk } from './amazonRisk';

it('keeps exposure, conditional outcomes and scenario temperatures distinct across dates', () => {
  const jump = vi.fn();
  const { root, update } = amazonRisk(jump);
  const [mid, end] = root.querySelectorAll('button');
  const result = root.querySelector('[aria-live]');
  mid?.click();
  expect(jump).toHaveBeenCalledWith(2050);
  update({ year: 2050, scenario: 'SSP2-4.5' }, null);
  expect(result?.textContent).toContain('10–47%');
  expect(result?.textContent).not.toContain('62–77%');
  end?.click();
  expect(jump).toHaveBeenLastCalledWith(2090);
  update({ year: 2090, scenario: 'SSP2-4.5' }, 'SSP5-8.5');
  expect(result?.textContent).toContain('Intermediate SSP2-4.5 · 2.8°C');
  expect(result?.textContent).toContain('Very high SSP5-8.5 · 4.9°C');
  expect(result?.textContent).not.toContain('10–47%');
  update({ year: 2099, scenario: 'SSP1-1.9' }, 'SSP1-2.6');
  expect(result?.textContent).toContain('Very low SSP1-1.9 · Unavailable');
  expect(result?.textContent).toContain('SSP1-2.6 · 1.8°C');
  update({ year: 2099, scenario: 'SSP3-7.0' }, null);
  expect(result?.textContent).toContain('SSP3-7.0 · 4.0°C');
  expect(result?.textContent).not.toContain('SSP1-2.6');
  expect(end?.getAttribute('aria-pressed')).toBe('true');
  update({ year: 2100, scenario: 'SSP3-7.0' }, null);
  expect(end?.getAttribute('aria-pressed')).toBe('false');
  expect(result?.textContent).not.toContain('SSP3-7.0');
  expect(result?.textContent).toContain('No study estimate');
});
