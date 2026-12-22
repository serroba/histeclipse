// @vitest-environment happy-dom
import { expect, it } from 'vitest';
import { iceFeedbacks } from './iceFeedbacks';

it('switches the ice loss, feedback and supporting studies together', () => {
  const root = iceFeedbacks();
  const [north, south] = root.querySelectorAll('button');
  const papers = () => [...root.querySelectorAll('a')].map((a) => a.href);
  expect(root.textContent).toContain('Up to 7 m');
  expect(root.textContent).toContain('1.7°C and 2.3°C');
  south?.click();
  expect(south?.getAttribute('aria-pressed')).toBe('true');
  expect(north?.getAttribute('aria-pressed')).toBe('false');
  expect(root.textContent).toContain('About 3 m');
  expect(root.textContent).toContain('either more or less vulnerable');
  expect(root.textContent).not.toContain('1.7°C');
  expect(papers()).toContain('https://doi.org/10.1126/sciadv.adw3852');
  expect(papers()).not.toContain('https://doi.org/10.1038/s41586-023-06503-9');
  north?.click();
  expect(root.textContent).toContain('less heat north');
  expect(papers()).toContain('https://doi.org/10.1038/s41586-023-06503-9');
  expect(papers()).not.toContain('https://doi.org/10.1126/sciadv.adw3852');
});
