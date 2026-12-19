import { expect, it, vi } from 'vitest';
import { discoverySearch } from './discoveries';

it('indexes once, ignores question words and finds complete names before partial names', () => {
  const open = vi.fn();
  const catalogue = vi.fn(() => [
    { label: 'Show me the planets', terms: ['solar system'], open },
    { label: 'Moon landings', open },
    { label: 'The Moon', open },
    { label: 'Moon phases', open },
    { label: 'Moon formation', open },
  ]);
  const find = discoverySearch(catalogue);
  expect(find('')).toEqual([]);
  expect(find('how do I')).toEqual([]);
  expect(find('M')).toEqual([]);
  expect(catalogue).not.toHaveBeenCalled();
  expect(find('Moon').map((action) => action.label)).toEqual([
    'The Moon',
    'Moon landings',
    'Moon phases',
  ]);
  expect(find('where is the solar sys')[0]?.label).toBe('Show me the planets');
  expect(find('lándings on the moon')[0]?.label).toBe('Moon landings');
  expect(find('moon rover')).toEqual([]);
  expect(find('moo phase')).toEqual([]);
  expect(catalogue).toHaveBeenCalledOnce();
  expect(open).not.toHaveBeenCalled();
});
