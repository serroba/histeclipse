// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';
import { choices } from './choices';

function mounted() {
  const change = vi.fn();
  const paths = choices(change);
  const selects = [...paths.root.querySelectorAll('select')];
  const [first, second] = selects;
  const button = paths.root.querySelector('button');
  if (!first || !second || !button) throw new Error('Missing a control');
  const names = (select: HTMLSelectElement) => [...select.options].map((each) => each.textContent);
  return { change, paths, first, second, button, names };
}

describe('The paths in the panel (#2390)', () => {
  it('names each path as the bar does, with the scenario’s code behind the name', () => {
    const { paths, first, names } = mounted();
    paths.update({ scenario: 'SSP2-4.5', compare: null });
    expect(first.getAttribute('aria-label')).toBe('Emissions path');
    expect(names(first)).toEqual([
      'Very low path',
      'Low path',
      'Intermediate path',
      'High path',
      'Very high path',
    ]);
    expect(first.value).toBe('SSP2-4.5');
    expect(first.options[2]?.title).toBe('Intermediate emissions · SSP2-4.5');
    expect(paths.root.classList.contains('is-pair')).toBe(false);
  });

  it('picks a path, for the phone’s sheet where the bar’s picker is folded away', () => {
    const { change, paths, first } = mounted();
    paths.update({ scenario: 'SSP2-4.5', compare: null });
    first.value = 'SSP1-2.6';
    first.dispatchEvent(new Event('change'));
    expect(change).toHaveBeenLastCalledWith({ scenario: 'SSP1-2.6' });
    // Not a path: nothing is asked.
    first.value = '';
    first.dispatchEvent(new Event('change'));
    expect(change).toHaveBeenCalledTimes(1);
  });

  it('offers to compare two paths, and names the first beside the second’s picker', () => {
    const { change, paths, first, second, button, names } = mounted();
    paths.update({ scenario: 'SSP2-4.5', compare: null });
    expect(button.textContent).toBe('Compare two paths');
    expect(second.closest('div')?.hidden).toBe(true);
    button.click();
    expect(change).toHaveBeenLastCalledWith({ compare: 'SSP5-8.5' });
    paths.update({ scenario: 'SSP2-4.5', compare: 'SSP5-8.5' });
    expect(paths.root.classList.contains('is-pair')).toBe(true);
    expect(button.textContent).toBe('Done');
    // The bar picks the first path beside the globe: here it is named, in its short name.
    expect(paths.root.querySelector('.path-name')?.textContent).toBe('Intermediate');
    expect(names(second)).toEqual(['Very low', 'Low', 'Intermediate', 'High', 'Very high']);
    expect(second.value).toBe('SSP5-8.5');
    // A path is never compared with itself.
    expect([...second.options].filter((each) => each.disabled).map((each) => each.value)).toEqual([
      'SSP2-4.5',
    ]);
    expect([...first.options].filter((each) => each.disabled).map((each) => each.value)).toEqual([
      'SSP5-8.5',
    ]);
    second.value = 'SSP1-2.6';
    second.dispatchEvent(new Event('change'));
    expect(change).toHaveBeenLastCalledWith({ compare: 'SSP1-2.6' });
    button.click();
    expect(change).toHaveBeenLastCalledWith({ compare: null });
    paths.update({ scenario: 'SSP2-4.5', compare: null });
    expect(names(first)[2]).toBe('Intermediate path');
  });

  it('compares the very high path with a low one', () => {
    const { change, paths, button } = mounted();
    paths.update({ scenario: 'SSP5-8.5', compare: null });
    button.click();
    expect(change).toHaveBeenLastCalledWith({ compare: 'SSP1-2.6' });
  });
});
