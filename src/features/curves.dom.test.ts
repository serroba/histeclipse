// @vitest-environment happy-dom
import { expect, it } from 'vitest';

import { createStore } from '../state/store';
import { defaultViewState } from '../state/viewState';
import { mountCurves } from './curves';

it('Given the globe, When a curve is ticked, Then only the layers change; the map and another body offer none (#2245)', () => {
  const state = defaultViewState(new Date('2026-01-01T00:00:00Z'));
  const store = createStore(state);
  const asked: unknown[] = [];
  const curves = mountCurves({
    store,
    why: (id) => {
      asked.push(typeof id === 'function' ? id() : id);
      return document.createElement('button');
    },
  });
  document.body.append(curves.root);
  curves.show(state);
  expect(curves.root.hidden).toBe(false);
  expect(asked).toContain('amoc');
  curves.root.querySelector<HTMLInputElement>('[data-layer=amoc] input')?.click();
  const { layers, ...rest } = store.get();
  const { layers: before, ...unmoved } = state;
  expect([...layers]).toEqual([...before, 'amoc']);
  expect(rest).toEqual(unmoved);
  curves.show({ ...state, focus: 'mars' });
  expect(curves.root.hidden).toBe(true);
  curves.show({ ...state, mode: 'sky' });
  expect(curves.root.hidden).toBe(true);
});
