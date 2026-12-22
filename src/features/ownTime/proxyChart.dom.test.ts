// @vitest-environment happy-dom
import { expect, it } from 'vitest';

import { CRISIS_SCALE } from '../../deepTime/crisisClock';
import { proxyView, type ProxyChart } from './proxyChart';

const chart: ProxyChart = {
  name: 'Temperature',
  title: 'Sea temperature',
  low: 0,
  high: 10,
  series: ['A', 'B'],
  readings: [
    { seconds: 0, value: 4, series: 0, range: [1, 6] },
    { seconds: 0, value: 6, series: 1, range: [2, 9] },
    { seconds: 1e9, value: 5, series: 0, range: [3, 7] },
    { seconds: 1e9, value: 7, series: 1, range: [4, 8] },
    { seconds: 2e9, value: 6, series: 0 },
    { seconds: 3e9, value: 4, series: 0, range: [2, 6] },
    { seconds: 4e9, value: 5, series: 0, range: [3, 7] },
  ],
  says: 'Measured.',
};

it('draws separate bands behind the readings, breaks at gaps and explains the bounds in words', () => {
  const view = proxyView(
    [{ ...chart, uncertainty: { style: 'band', description: 'Middle 68%.' } }],
    CRISIS_SCALE,
  );
  const root = view?.root;
  expect(root?.querySelectorAll('.proxy-series-0 polygon')).toHaveLength(2);
  expect(root?.querySelectorAll('.proxy-series-1 polygon')).toHaveLength(1);
  expect(
    root?.querySelector('.proxy-plot')?.firstElementChild?.classList.contains('proxy-uncertainty'),
  ).toBe(true);
  expect(root?.querySelector('.proxy-says')?.textContent).toContain('Middle 68%.');
  expect(
    root
      ?.querySelector('polygon')
      ?.getAttribute('points')
      ?.split(' ')
      .map((p) => p.split(',')[1]),
  ).toEqual(['40', '30', '70', '90']);
});

it('aligns each error bar with its dot, leaving readings without errors alone', () => {
  const root = proxyView(
    [{ ...chart, uncertainty: { style: 'bars', description: 'One standard deviation.' } }],
    CRISIS_SCALE,
  )?.root;
  const bar = root?.querySelector('line');
  expect(root?.querySelectorAll('line')).toHaveLength(6);
  expect(root?.querySelectorAll('.proxy-dot')).toHaveLength(7);
  expect(bar?.getAttribute('y1')).toBe('90');
  expect(bar?.getAttribute('y2')).toBe('40');
  expect(root?.querySelector<HTMLElement>('.proxy-dot')?.style.left).toBe(
    String(bar?.getAttribute('x1')) + '%',
  );
  expect(proxyView([chart], CRISIS_SCALE)?.root.querySelector('svg')).toBeNull();
});
