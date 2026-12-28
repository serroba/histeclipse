// @vitest-environment happy-dom
import { expect, it } from 'vitest';
import { coral } from './coral';

it('attributes the decline estimates to the earlier 1.5°C report', () => {
  const root = coral();
  const choices = root.querySelectorAll<HTMLButtonElement>(
    '[role="group"][aria-label="Reef warming comparison"] button',
  );
  expect([...choices].map((button) => button.textContent)).toEqual(['1.5°C', '2°C']);
  const [low, high] = choices;
  const result = root.querySelector('[aria-live]');
  expect(low?.getAttribute('aria-pressed')).toBe('true');
  expect(high?.getAttribute('aria-pressed')).toBe('false');
  expect(result?.textContent).toContain('70–90% further decline');
  expect(result?.textContent).toContain('at 1.5°C.');
  expect(root.textContent).toContain('IPCC 1.5°C report (2018)');
  high?.click();
  expect(high?.getAttribute('aria-pressed')).toBe('true');
  expect(low?.getAttribute('aria-pressed')).toBe('false');
  expect(result?.textContent).toContain('More than 99%');
  expect(result?.textContent).toContain('at 2°C.');
  expect(result?.textContent).not.toContain('confidence');
  expect(result?.textContent).not.toContain('70–90%');
  expect(root.textContent).toContain('six years');
  expect(root.querySelector('a[href$="corrigendum"]')).toBeTruthy();
  low?.click();
  expect(high?.getAttribute('aria-pressed')).toBe('false');
  expect(low?.getAttribute('aria-pressed')).toBe('true');
  expect(result?.textContent).toContain('70–90%');
});
