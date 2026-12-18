// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import { viewMatches } from './viewMatches';

afterEach(() => {
  history.replaceState(null, '');
  document.body.replaceChildren();
});

function setup(open: () => void) {
  const input = document.createElement('input');
  const dialog = document.createElement('dialog');
  const find = vi.fn(() => [
    { label: 'Compare', detail: 'Two nights', open },
    { label: 'Read', open },
  ]);
  const views = viewMatches(find, input);
  dialog.append(input, views.root);
  document.body.append(dialog);
  dialog.showModal();
  views.show('Herod');
  const [first, second] = views.root.querySelectorAll('button');
  if (!first || !second) throw new Error('Expected both views');
  return { views, dialog, input, first, second, find };
}

const arrow = (key: string) => {
  document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
};

it('keeps the focused action during a background refresh and moves back to the input', () => {
  const open = vi.fn();
  const { views, dialog, input, first, second, find } = setup(open);
  input.focus();
  arrow('ArrowRight');
  expect(document.activeElement).toBe(input);
  arrow('ArrowDown');
  expect(document.activeElement).toBe(first);
  views.show('Herod');
  expect(find).toHaveBeenCalledOnce();
  expect(document.activeElement).toBe(first);
  arrow('ArrowDown');
  expect(document.activeElement).toBe(second);
  arrow('ArrowDown');
  arrow('ArrowLeft');
  expect(document.activeElement).toBe(second);
  arrow('ArrowUp');
  arrow('ArrowUp');
  expect(document.activeElement).toBe(input);
  history.replaceState({ fromFossil: true }, '');
  first.click();
  expect(open).toHaveBeenCalledOnce();
  expect(dialog.open).toBe(false);
  expect(history.state).toEqual({ fromFossil: true });
  views.show('');
  expect(views.count()).toBe(0);
  expect(views.root.hidden).toBe(true);
});

function visit(state: unknown) {
  history.replaceState(state, '');
  window.dispatchEvent(new PopStateEvent('popstate', { state }));
}

it('retires the previous return target when the reader searches for a new subject', () => {
  let prior: unknown;
  const { dialog, views, first, input } = setup(() => {
    prior = history.state;
    history.pushState(null, '');
  });
  first.click();
  dialog.showModal();
  input.value = 'dinosaurs';
  views.show(input.value);
  dialog.close();
  visit(prior);
  expect(dialog.open).toBe(false);
  expect(input.value).toBe('dinosaurs');
});

it('ignores stale history when the search panel has been unmounted', () => {
  let prior: unknown;
  const { dialog, first } = setup(() => {
    prior = history.state;
    history.pushState(null, '');
  });
  first.click();
  dialog.remove();
  visit(prior);
  expect(dialog.open).toBe(false);
  document.body.append(dialog);
  visit(prior);
  expect(dialog.open).toBe(false);
});

it('restores the selected result only on its own history entry, keeping the query in memory', () => {
  let prior: unknown;
  history.replaceState({ fromFossil: true }, '');
  const { dialog, second } = setup(() => {
    prior = history.state;
    history.pushState(null, '');
  });
  dialog.scrollTop = 29;
  second.click();
  expect(prior).toHaveProperty('fromFossil', true);
  expect(prior).toHaveProperty('choiceReturn', expect.any(Number));
  expect(JSON.stringify(prior)).not.toContain('Herod');
  visit(null);
  expect(dialog.open).toBe(false);
  visit(prior);
  expect(document.activeElement).toBe(second);
  expect(dialog.scrollTop).toBe(29);
  visit(null);
  expect(dialog.open).toBe(false);
  dialog.showModal();
  visit(prior);
  expect(dialog.open).toBe(true);
  expect(document.activeElement).toBe(second);
  dialog.close();
  visit(prior);
  expect(dialog.open).toBe(false);
});
