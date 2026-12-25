// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import { genomesNear, type AncientGenomes } from '../../data/ancientGenomes';
import genomes from '../../../public/data/genomes/aadr.json';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import type { FeatureContext } from '../feature';
import { atYear, genomesKey, keyShows } from './key';

const data = genomes as unknown as AncientGenomes;
const off = defaultViewState(new Date('2026-06-15T00:00:00Z'));
const on: ViewState = { ...off, layers: withLayer(off.layers, 'genomes', true) };

function mounted() {
  const added: { element: HTMLElement; placement: string | undefined }[] = [];
  let view: ViewState = { ...on, yearsWindow: { first: 1750, last: 2100 } };
  const change = vi.fn((update: (state: ViewState) => ViewState) => {
    view = update(view);
  });
  const key = genomesKey({
    overPage: {
      add: (element: HTMLElement, placement?: string) => added.push({ element, placement }),
    },
    change,
  } as unknown as FeatureContext<'overPage'>);
  const root = added[0]?.element;
  if (root === undefined) throw new Error('no key');
  const go = root.querySelector('button');
  if (go === null) throw new Error('no button');
  return { key, root, go, change, placement: added[0]?.placement, view: () => view };
}

describe('the key to the numbers on the globe (#2212)', () => {
  it('Given today, Then it says what is counted and offers a fuller century, moving only on a tap', () => {
    const { key, root, go, change, placement, view } = mounted();
    expect(placement).toBe('years');
    key.show(on);
    expect(root.hidden).toBe(true);
    key.count(data, genomesNear(data, 2026), null, false);
    key.show(on);
    expect(root.hidden).toBe(false);
    expect(root.textContent).toMatch(/^DNA read from \d+ people, dated 1776 CE to today/);
    expect(go.textContent).toMatch(/^Go to 900 CE: \d,\d{3} people$/);
    expect(key.offer()?.label).toBe(go.textContent);
    expect(change).not.toHaveBeenCalled();
    go.click();
    // A step, so Back returns; the bar shows the whole track, as 900 CE is outside its part.
    expect(change).toHaveBeenCalledWith(expect.any(Function), 'step');
    expect(view().time.date.year).toBe(900);
    expect(view().yearsWindow).toBeNull();
  });

  it('Given a time with many people, or years playing, Then it offers nowhere else', () => {
    const { key, go } = mounted();
    key.count(data, genomesNear(data, -2499), null, false);
    expect([go.hidden, key.offer()]).toEqual([true, null]);
    go.click();
    key.count(data, genomesNear(data, 2026), null, true);
    expect(go.hidden).toBe(true);
  });

  it('Given only what radiocarbon dated, Then the offer counts only those', () => {
    const { key, go } = mounted();
    key.count(data, genomesNear(data, 2026), null, false);
    const every = go.textContent;
    key.count(data, { cells: [], total: 0, from: 1776, to: 2276 }, 'radiocarbon', false);
    expect(go.hidden).toBe(false);
    expect(go.textContent).not.toBe(every);
  });

  it('Given the layer off, deep time, the sky or another body, Then it is hidden', () => {
    const { key, root } = mounted();
    key.count(data, genomesNear(data, 2026), null, false);
    for (const state of [
      off,
      { ...on, ma: 100 },
      { ...on, mode: 'sky' as const },
      { ...on, focus: 'moon' as const },
    ]) {
      expect(keyShows(state)).toBe(false);
      key.show(state);
      expect(root.hidden).toBe(true);
    }
    key.clear();
    key.show(on);
    expect([root.hidden, key.offer()]).toEqual([true, null]);
  });

  it('keeps the part of the track shown where the year is in it', () => {
    const wide = { first: 800, last: 1000 };
    expect(atYear({ ...on, yearsWindow: wide }, 900).yearsWindow).toEqual(wide);
    expect(atYear({ ...on, yearsWindow: null }, 900).yearsWindow).toBeNull();
  });
});
