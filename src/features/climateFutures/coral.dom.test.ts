// @vitest-environment happy-dom
import { expect, it } from 'vitest';
import { coral } from './coral';

it('pairs global reef declines with their confidence and keeps the evidence separate', () => {
  const root = coral();
  const [low, high] = root.querySelectorAll('button');
  const result = root.querySelector('[aria-live]');
  expect(low?.getAttribute('aria-pressed')).toBe('true');
  expect(result?.textContent).toContain('70–90% further decline');
  expect(result?.textContent).toContain('1.5°C (high confidence)');
  high?.click();
  expect(high?.getAttribute('aria-pressed')).toBe('true');
  expect(low?.getAttribute('aria-pressed')).toBe('false');
  expect(result?.textContent).toContain('More than 99%');
  expect(result?.textContent).toContain('2°C (very high confidence)');
  expect(result?.textContent).not.toContain('70–90%');
  expect(root.textContent).toContain('six years');
  expect(root.querySelector('a[href$="corrigendum"]')).toBeTruthy();
  low?.click();
  expect(result?.textContent).toContain('70–90%');
});
