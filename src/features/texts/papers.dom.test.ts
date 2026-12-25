// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import { paperIndex, showPapers } from './papers';

it('opens an exoplanet from additional destinations on a later page of papers', () => {
  const find = paperIndex([]).papers;
  expect(find('  ')).toEqual([]);
  const papers = find('20').filter((p) =>
    p.destinations.some((d) => d.anchor.view.includes('exo=')),
  );
  const many = papers.find((p) => p.destinations.length > 4);
  if (!many) throw new Error('No paper with multiple planetary systems');
  const list = document.createElement('ul');
  const open = vi.fn();
  const first = papers.filter((p) => p !== many).slice(0, 20);
  const connect = vi.fn();
  showPapers(list, [...first, many], open, connect);
  expect(list.querySelectorAll('.search-paper')).toHaveLength(20);
  const more = list.querySelector<HTMLButtonElement>('li:last-child > button');
  expect(more?.textContent).toBe('More papers');
  more?.click();
  expect(list.querySelectorAll('.search-paper')).toHaveLength(21);
  const extra = list.querySelector<HTMLButtonElement>('li:last-child details button');
  expect(extra?.textContent).toBe(many.destinations[4]?.label);
  list.querySelector<HTMLButtonElement>('li:last-child .search-graph')?.click();
  expect(connect).toHaveBeenCalledWith(many.id);
  expect(open).not.toHaveBeenCalled();
  extra?.click();
  expect(open).toHaveBeenCalledWith(many.destinations[4]?.anchor);
});
