// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';

import { element } from './dom';
import { keepInRow } from './keepInRow';

function sized(node: HTMLElement, sizes: Record<string, number>): HTMLElement {
  for (const [name, value] of Object.entries(sizes))
    Object.defineProperty(node, name, { value, configurable: true });
  return node;
}

describe('A row that scrolls sideways keeps a button in view', () => {
  it('scrolls only as far as the button needs, with a little room beside it', () => {
    const near = sized(element('button'), { offsetLeft: 20, offsetWidth: 60 });
    const far = sized(element('button'), { offsetLeft: 420, offsetWidth: 90 });
    const row = sized(element('div', {}, near, far), { clientWidth: 300 });
    keepInRow(row, near);
    expect(row.scrollLeft).toBe(0);
    keepInRow(row, far);
    expect(row.scrollLeft).toBe(420 + 90 + 8 - 300);
    // Back to one off the left edge.
    keepInRow(row, near);
    expect(row.scrollLeft).toBe(12);
    // Nothing to bring into view.
    keepInRow(row, undefined);
    expect(row.scrollLeft).toBe(12);
  });
});
