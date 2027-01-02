// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import { firstWays } from './waysOn';

const whale = { label: 'How did an early whale swim?', explain: 'Go to 49 Ma', run: vi.fn() };
const all = { label: 'All of them', explain: '', run: vi.fn() };

describe('the first ways on from what is told of', () => {
  it('Given they say what is there, When told to, Then it stands under each that does', () => {
    const [row] = firstWays([whale, all], true);
    expect([...(row?.children ?? [])].map((way) => way.tagName)).toEqual(['DIV', 'BUTTON']);
    expect(row?.querySelector('.told-way span')?.textContent).toBe('Go to 49 Ma');
    row?.querySelector('button')?.click();
    expect(whale.run).toHaveBeenCalledOnce();
  });

  it('shows the buttons alone otherwise, and nothing where there are none', () => {
    const [row] = firstWays([whale, all]);
    expect([...(row?.children ?? [])].map((way) => way.textContent)).toEqual([
      'How did an early whale swim?',
      'All of them',
    ]);
    expect(firstWays([], true)).toEqual([]);
  });
});
