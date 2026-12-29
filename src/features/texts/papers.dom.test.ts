// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import { PaperReading } from './paperReading';
import { paperIndex, showPapers } from './papers';

it('opens an exoplanet from additional destinations on a later page of papers', () => {
  const index = paperIndex([]);
  const find = index.papers;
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
  const key = list.querySelector<HTMLElement>('li:last-child')?.dataset['paper'];
  expect(key).toContain(many.url);
  expect(index.lookup(key ?? '')).toBe(many);
  const extra = list.querySelector<HTMLButtonElement>('li:last-child details button');
  expect(extra?.textContent).toBe(many.destinations[4]?.label);
  list.querySelector<HTMLButtonElement>('li:last-child .search-graph')?.click();
  expect(connect).toHaveBeenCalledWith(many.id);
  expect(open).not.toHaveBeenCalled();
  extra?.click();
  expect(open).toHaveBeenCalledWith(many.destinations[4]?.anchor, extra);
});

it('returns to a paper after a simulator visit and offers only that reference after reload', () => {
  const paper = {
    id: 'source:example',
    name: 'A paper',
    kind: 'paper',
    citation: 'Long citation '.repeat(20),
    url: 'https://example.org/',
    destinations: Array.from({ length: 5 }, (_, i) => ({
      label: 'View ' + String(i),
      node: 'site',
      anchor: { body: 'earth' as const, view: 'ma=70' },
    })),
  };
  const index = {
    lookup: (key: string) => (key === paper.id ? paper : undefined),
    papers: () => [paper],
    people: () => [],
  };
  let before: unknown;
  function setup() {
    const dialog = document.createElement('dialog');
    const list = document.createElement('ul');
    document.body.append(dialog);
    dialog.showModal();
    const reading = new PaperReading(
      dialog,
      list,
      () => {
        before = history.state;
        history.pushState(null, '');
      },
      () => {
        showPapers(list, reading.matches('', index), reading.visit, vi.fn());
      },
    );
    dialog.append(reading.button, list);
    return { dialog, reading, list };
  }
  sessionStorage.setItem('histeclipse.paperReading.v1', '{');
  const { dialog, list, reading } = setup();
  reading.matches('', index);
  expect(reading.button.hidden).toBe(true);
  showPapers(list, reading.matches('private input', index), reading.visit, vi.fn());
  const extra = list.querySelector('details button');
  if (!(extra instanceof HTMLButtonElement)) throw Error('Missing fifth view');
  for (const detail of list.querySelectorAll('details')) detail.open = true;
  extra.click();
  const saved = sessionStorage.getItem('histeclipse.paperReading.v1');
  expect(saved).toContain(paper.id);
  expect(saved).not.toContain('private input');
  history.replaceState(before, '');
  window.dispatchEvent(new PopStateEvent('popstate', { state: before }));
  expect(document.activeElement).toBe(extra);
  expect(dialog.open).toBe(true);
  // Back can reopen Search before the browser delivers the original close event.
  dialog.dispatchEvent(new Event('close'));
  history.replaceState(null, '');
  window.dispatchEvent(new PopStateEvent('popstate', { state: null }));
  expect(dialog.open).toBe(false);
  reading.reset();
  dialog.remove();

  const reloaded = setup();
  reloaded.reading.matches('something else', index);
  expect(reloaded.reading.button.hidden).toBe(true);
  reloaded.reading.matches('', index);
  expect(reloaded.reading.button.hidden).toBe(false);
  reloaded.reading.button.click();
  expect(reloaded.list.querySelectorAll('details[open]')).toHaveLength(2);
  expect(document.activeElement?.textContent).toBe('View 4');
  reloaded.dialog.remove();
  sessionStorage.clear();
});
