// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import type { ViewOpener } from '../explore/open';
import { createStore } from '../state/store';
import { defaultViewState } from '../state/viewState';
import { parseViewState } from '../state/url';
import { mountDiscover } from './discover';

it('opens discoveries in place and keeps the controls out of other views', () => {
  const welcome = document.createElement('p');
  document.body.append(welcome);
  const initial = defaultViewState(new Date());
  const store = createStore(initial);
  const anchor = vi.fn<ViewOpener['anchor']>();
  const query = vi.fn<ViewOpener['query']>();
  mountDiscover(welcome, store, { anchor, query, onPick: vi.fn() });
  const nav = document.querySelector<HTMLElement>('.discover');
  const toggle = nav?.querySelector<HTMLButtonElement>('.discover-toggle');
  const list = nav?.querySelector<HTMLElement>('.discover-choices');
  if (!nav || !toggle || !list) throw Error('Missing discovery navigation');
  const open = (name: string) => {
    toggle.click();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    const item = [...list.querySelectorAll('button')].find((b) => b.textContent.includes(name));
    item?.click();
    expect(list.hidden).toBe(true);
  };
  open('T. rex');
  const tree = query.mock.calls[0]?.[0]('');
  expect(parseViewState(tree ?? '', new Date()).state.lineages).toMatchObject({
    group: 'dinosaurs',
    pick: 38613,
    depth: true,
  });
  open('mammoths');
  expect(anchor.mock.lastCall?.[0].view).toContain('life=mammals:');
  open('horse tooth');
  expect(anchor.mock.lastCall?.[0].pick).toBe('horse:merychippus-primus-sheep-creek');
  open('freeze');
  expect(anchor).toHaveBeenLastCalledWith(expect.objectContaining({ pick: 'snowball:franklin' }));
  open('eclipse');
  expect(anchor.mock.lastCall?.[0].view).toContain('explore=eclipse-of-thales');
  toggle.click();
  nav.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab' }));
  expect(list.hidden).toBe(false);
  nav.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
  expect(document.activeElement).toBe(toggle);
  expect(list.hidden).toBe(true);
  toggle.click();
  document.body.click();
  expect(list.hidden).toBe(true);
  toggle.click();
  store.set({ ...initial, mode: 'sky' });
  expect(nav.hidden).toBe(true);
  expect(list.hidden).toBe(true);
  store.set({ ...initial, focus: 'moon' });
  expect(nav.hidden).toBe(true);
  store.set(initial);
  expect(nav.hidden).toBe(false);
  store.set({ ...initial, layers: new Set(['empires']) });
  expect(nav.hidden).toBe(true);
  store.set(initial);
  expect(nav.hidden).toBe(false);
  store.set({ ...initial, camera: { ...initial.camera, distance: 150 } });
  expect(nav.hidden).toBe(true);
  nav.remove();
  welcome.remove();
});
