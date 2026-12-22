// @vitest-environment happy-dom
import { it, expect } from 'vitest';
import { amazon } from './amazon';

it('keeps global dieback estimates separate from observed rainfall and its attribution', () => {
  const { root: panel } = amazon(() => undefined);
  const [heat, rain] = panel.querySelectorAll('button');
  const links = () => [...panel.querySelectorAll('a')].map((a) => a.href);
  expect(heat?.getAttribute('aria-pressed')).toBe('true');
  expect(panel.textContent).toContain('up to 0.2°C');
  expect(panel.textContent).toContain('2010–2018');
  rain?.click();
  expect(heat?.getAttribute('aria-pressed')).toBe('false');
  expect(rain?.getAttribute('aria-pressed')).toBe('true');
  expect(panel.textContent).toContain('fell 8–11% in the southern');
  expect(panel.textContent).toContain('52–72% of the southern decline');
  expect(panel.textContent).not.toContain('0.2°C');
  expect(links()).toContain('https://doi.org/10.1038/s41467-026-68361-z');
  expect(links()).not.toContain('https://doi.org/10.1088/1748-9326/ae3cad');
  heat?.click();
  expect(links()).toContain('https://doi.org/10.1088/1748-9326/ae3cad');
  expect(panel.textContent).not.toContain('52–72%');
});
