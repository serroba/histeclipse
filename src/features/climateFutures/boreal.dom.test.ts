// @vitest-environment happy-dom
import { expect, it } from 'vitest';
import { boreal } from './boreal';

it('keeps each edge’s observations, climate effects and proposed range together', () => {
  const root = boreal();
  const [south, north] = root.querySelectorAll('button');
  expect(south?.getAttribute('aria-pressed')).toBe('true');
  expect(root.textContent).toContain('1.4–5°C');
  expect(root.textContent).toContain('declined along the southern boundary');
  north?.click();
  expect(north?.getAttribute('aria-pressed')).toBe('true');
  expect(south?.getAttribute('aria-pressed')).toBe('false');
  expect(root.textContent).toContain('1.5–7.2°C');
  expect(root.textContent).toContain('little change beyond');
  expect(root.textContent).toContain('hide bright snow');
  expect(root.textContent).not.toContain('1.4–5°C');
  expect(root.textContent).toContain('low confidence');
  south?.click();
  expect(root.textContent).toContain('release carbon');
  expect(root.textContent).not.toContain('1.5–7.2°C');
});
