// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import { foregroundMly, groupMly, groupOnMapMly } from './quintetDistances';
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
    ['group', groupMly],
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
  const words = '31 to 62 million light-years';
  expect(root.querySelector('svg')?.getAttribute('aria-label')).toContain(words);
  expect(root.querySelector('figcaption')?.textContent).toContain(words);
  expect(root.querySelectorAll('figcaption a')).toHaveLength(2);
});
