// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import { waterSupply } from './waterSupply';

it('keeps half-year runoff and broad aquifer evidence distinct from rainfall at a pin', () => {
  const jump = vi.fn();
  const { root, update } = waterSupply(jump);
  update('MED', 'Annual', 2050, ['SSP3-7.0', 'SSP2-4.5']);
  expect(root.textContent).toContain('Choose 2071');
  expect(root.textContent).toContain('Pathway unavailable');
  expect(root.textContent).not.toContain('40–60%');
  root.querySelector('button')?.click();
  expect(jump).toHaveBeenCalledWith(2090);
  update('MED', 'Jun–Aug', 2090, ['SSP3-7.0', 'SSP1-2.6']);
  expect(root.textContent).toContain('April–September runoff falls 40–60%');
  expect(root.textContent).toContain('Less runoff in both');
  expect(root.textContent).toContain('1851–1880');
  update('MED', 'Dec–Feb', 2100, ['SSP3-7.0']);
  expect(root.textContent).toContain('October–March runoff falls by over 20%');
  expect(root.textContent).not.toContain('40–60%');
  update('MED', 'Mar–May', 2071, ['SSP3-7.0']);
  expect(root.textContent).toContain('over 20% in October');
  for (const [id, expected] of [
    ['TIB', 'glaciers'],
    ['WAF', 'summer'],
    ['NEU', 'more in northern Europe'],
    ['SAM', 'Amazon'],
    ['SAS', 'monsoon'],
    ['SWS', 'southern Chile'],
    ['EAU', 'unavailable'],
  ] as const) {
    update(id, 'Annual', 2090, ['SSP5-8.5']);
    expect(root.textContent).toContain(expected);
    expect(root.textContent).not.toContain('40–60%');
  }
  update('EAU', 'Jun–Aug', 2090, ['SSP5-8.5']);
  expect(root.textContent).toContain('June–August runoff assessment unavailable');
  update(undefined, 'Annual', 2090, ['SSP5-8.5']);
  expect(root.hidden).toBe(true);
});
