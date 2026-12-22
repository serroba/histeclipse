// @vitest-environment happy-dom
import { expect, it } from 'vitest';
import { permafrost } from './permafrost';

it('switches local thaw processes without changing the global feedback assessment', () => {
  const panel = permafrost();
  const [gradual, abrupt] = panel.querySelectorAll('button');
  expect(gradual?.getAttribute('aria-pressed')).toBe('true');
  expect(panel.textContent).toContain('years to decades');
  abrupt?.click();
  expect(abrupt?.getAttribute('aria-pressed')).toBe('true');
  expect(gradual?.getAttribute('aria-pressed')).toBe('false');
  expect(panel.textContent).toContain('months to years');
  expect(panel.textContent).not.toContain('years to decades');
  expect(panel.textContent).toContain('No single Arctic-wide threshold');
  expect(panel.textContent).toContain('18 billion tonnes of carbon as CO₂');
  expect(panel.textContent).toContain('excludes methane');
  gradual?.click();
  expect(panel.textContent).not.toContain('months to years');
});
