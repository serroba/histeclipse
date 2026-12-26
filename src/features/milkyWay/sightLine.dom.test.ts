// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import { foregroundMly, groupFarMly, groupOnMapMly, ngc7319NearMly } from './quintetDistances';
import { sightLine } from './sightLine';

it('draws every estimate to scale from Earth, and goes to the other end', () => {
  const go = vi.fn();
  const root = sightLine('Go on', go);
  const across = (kind: string) =>
    [...root.querySelectorAll(`circle.${kind}`)].map((dot) => Number(dot.getAttribute('cx')));
  const [earth = NaN] = across('earth');
  const scale = ((across('map')[0] ?? NaN) - earth) / groupOnMapMly();
  const drawn = (kind: string) => across(kind).map((x) => (x - earth) / scale);
  for (const [kind, values] of [
    ['front', foregroundMly],
    ['group', [...groupFarMly, ...ngc7319NearMly]],
  ] as const) {
    const sorted = [...values].sort((a, b) => a - b);
    expect(drawn(kind)).toHaveLength(values.length);
    drawn(kind).forEach((value, i) => {
      expect(Math.abs(value - (sorted[i] ?? NaN))).toBeLessThan(0.3);
    });
  }
  root.querySelector('button')?.click();
  expect(go).toHaveBeenCalledOnce();
});

it('says in words what it shows, and links its sources', () => {
  const root = sightLine('Go on', vi.fn());
  const label = root.querySelector('svg')?.getAttribute('aria-label');
  const caption = root.querySelector('figcaption')?.textContent;
  for (const words of ['31 to 62 million light-years', '196 to 352 million', 'NGC 7319']) {
    expect(label).toContain(words);
  }
  expect(caption).toContain('All 19 for NGC 7320');
  expect(caption).toContain('Of 16 for the other four, 12 put them far behind');
  expect(root.querySelectorAll('figcaption a')).toHaveLength(3);
});
