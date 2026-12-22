// @vitest-environment happy-dom
import { expect, it } from 'vitest';
import { aboutMethod } from '../sources/datingMethods';
import { withMethodModel } from './methodModels';

it('given one shell, the same change takes longer in cool soil and both clocks start together', () => {
  const host = document.createElement('div');
  const stop = withMethodModel('aar', aboutMethod('aar')).model?.mount(host);
  const input = host.querySelector('input');
  if (!input) throw new Error('Missing shell slider');
  const widths = () =>
    Array.from(host.querySelectorAll('rect:nth-of-type(even)'), (bar) =>
      Number(bar.getAttribute('width')),
    );
  let previous = -1;
  for (let n = 0; n <= 9; n++) {
    input.value = String(n);
    input.dispatchEvent(new Event('input'));
    const [cool = 0, warm = 0] = widths();
    expect(cool).toBeGreaterThan(previous);
    expect(cool).toBe(2 * warm);
    if (n === 0) expect(cool).toBe(0);
    previous = cool;
    expect(host.querySelectorAll('circle[fill="#ffda72"]')).toHaveLength(n);
    expect(input.getAttribute('aria-valuetext')).toBe(String(n) + ' of 20 right-handed');
  }
  expect(previous).toBe(220);
  stop?.();
  expect(host.children).toHaveLength(0);
});
