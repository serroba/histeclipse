// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';

import data from '../../../public/data/holocene-stacks/index.json';
import * as content from '../../sources/content';
import { sourceItem } from '../../ui/whySources';
import { holoceneRecords } from './holoceneRecords';
import { recordDetails } from './recordPlot';

it('compares global medians and ranges separately from the seasonal sea surface estimates', async () => {
  const plots = await holoceneRecords('stacks', () => Promise.resolve(Response.json(data)));
  expect(plots).toHaveLength(2);
  const [global, sea] = plots;
  expect(global?.textContent).toContain('5th to 95th');
  expect(global?.querySelector('.trace.first')?.getAttribute('d')?.split('L')).toHaveLength(121);
  expect(global?.querySelector('.trace.second')?.getAttribute('d')?.split('L')).toHaveLength(60);
  expect(sea?.textContent).toContain('40°S to 40°N');
  expect(sea?.textContent).toContain('one standard error');
  for (const plot of plots) {
    expect(plot.querySelectorAll('.spread')).toHaveLength(2);
    expect(plot.querySelector('.spread')?.getAttribute('d')).toMatch(/^M.*Z$/);
    expect(plot.innerHTML).not.toContain('NaN');
  }
  expect(sourceItem(content, 'kaufman2020').textContent).toContain('Five methods');
});

it('rejects an incomplete comparison instead of drawing only one reconstruction', async () => {
  await expect(
    holoceneRecords('stacks', () => Promise.resolve(Response.json({ ...data, series: [] }))),
  ).rejects.toThrow('Missing temp12k');
});

it('only loads on demand, retries after failure and keeps the successful plot', async () => {
  const load = vi
    .fn<() => Promise<HTMLElement[]>>()
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValue([document.createElement('figure')]);
  const details = recordDetails('Compare', load);
  expect(load).not.toHaveBeenCalled();
  details.open = true;
  await vi.waitFor(() => {
    expect(details.textContent).toContain('try again');
  });
  details.open = false;
  details.open = true;
  await vi.waitFor(() => {
    expect(details.querySelector('figure')).not.toBeNull();
  });
  details.dispatchEvent(new Event('toggle'));
  expect(load).toHaveBeenCalledTimes(2);
});
