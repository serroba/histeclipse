// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import { testSky } from '../../tablets/testSky';
import { surveyPanel } from './surveyPanel';

it('recalculates the local clocks without hiding moonrise cases', async () => {
  const panel = surveyPanel(() => Promise.resolve(testSky));
  await vi.waitFor(() => {
    expect(panel.textContent).toContain('6 eclipses');
  });
  expect(panel.textContent).toContain('03:04');
  const select = panel.querySelector('select');
  if (!select) throw new Error('Missing site');
  select.value = 'Caesarea';
  select.dispatchEvent(new Event('change', { bubbles: true }));
  expect(panel.textContent).toContain('03:02');
  expect(panel.textContent).toContain('Rises during');
  expect(panel.querySelectorAll('details tbody tr')).toHaveLength(21);
});
it('explains unavailable data', async () => {
  const panel = surveyPanel(() => Promise.reject(new Error('offline')));
  await vi.waitFor(() => {
    expect(panel.textContent).toContain('Sky data unavailable');
  });
});
