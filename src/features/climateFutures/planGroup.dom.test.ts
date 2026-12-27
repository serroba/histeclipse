// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';

import { namesUnder, openTo, planGroup } from './planGroup';

function setup() {
  const update = vi.fn();
  const part = document.createElement('p');
  const group = planGroup<[number]>('Heat and health', [{ root: part, update }, { root: part }]);
  document.body.replaceChildren(group.root);
  const name = group.root.querySelector('summary');
  if (name === null) throw new Error('A group has a name');
  // Setting it tells the group, as a tap on its name does.
  const toggle = (open: boolean) => {
    group.root.open = open;
  };
  return { group, name, toggle, update };
}

it('leaves a shut group alone as the years play, and catches up when it is opened', () => {
  const { group, toggle, update } = setup();
  group.update(2050);
  group.update(2060);
  expect(update).not.toHaveBeenCalled();
  toggle(true);
  expect(update).toHaveBeenCalledExactlyOnceWith(2060);
  group.update(2070);
  expect(update).toHaveBeenLastCalledWith(2070);
});

it('comes to the top when opened by its name, and brings the name back when shut by it', () => {
  const { name } = setup();
  const shown = vi.spyOn(name, 'scrollIntoView').mockImplementation(() => undefined);
  name.click();
  expect(shown).toHaveBeenCalledExactlyOnceWith({ block: 'start' });
  name.click();
  expect(shown).toHaveBeenLastCalledWith({ block: 'nearest' });
});

it('opens from its card as from its name: drawn, and at the top, even when open already (#2394)', () => {
  const { group, name, update } = setup();
  const shown = vi.spyOn(name, 'scrollIntoView').mockImplementation(() => undefined);
  group.update(2050);
  group.show();
  expect(group.root.open).toBe(true);
  expect(update).toHaveBeenCalledExactlyOnceWith(2050);
  expect(shown).toHaveBeenCalledExactlyOnceWith({ block: 'start' });
  // Scrolled away from and asked for again, it comes back to the top and stays open.
  group.show();
  expect(group.root.open).toBe(true);
  expect(shown).toHaveBeenCalledTimes(2);
  expect(shown).toHaveBeenLastCalledWith({ block: 'start' });
  expect(update).toHaveBeenCalledOnce();
});

it('leaves the panel where it is when a group is opened or shut by something else', () => {
  const { name, toggle } = setup();
  const shown = vi.spyOn(name, 'scrollIntoView').mockImplementation(() => undefined);
  toggle(true);
  toggle(false);
  expect(shown).not.toHaveBeenCalled();
});

it('opens every group a row is in, so the row can be seen', () => {
  const { group } = setup();
  const row = document.createElement('details');
  group.root.append(row);
  openTo(row);
  expect(row.open).toBe(true);
  expect(group.root.open).toBe(true);
});

it('tells the groups how tall the controls over them are, and again when that changes', () => {
  let resized = (): void => undefined;
  const observe = vi.fn();
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        resized = callback;
      }
      observe = observe;
    },
  );
  const list = document.createElement('div');
  const above = document.createElement('div');
  let height = 36;
  Object.defineProperty(above, 'offsetHeight', { get: () => height });
  namesUnder(list, above);
  vi.unstubAllGlobals();
  expect(observe).toHaveBeenCalledExactlyOnceWith(above);
  resized();
  expect(list.style.getPropertyValue('--path-height')).toBe('36px');
  // Two paths compared: the picker wraps onto a second line.
  height = 72;
  resized();
  expect(list.style.getPropertyValue('--path-height')).toBe('72px');
});
