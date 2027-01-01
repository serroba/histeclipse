// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import fossils from '../../../public/data/fossils.json';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import type { MarkerCardContent } from '../../ui/markerCard';
import type { Capability, FeatureContext } from '../feature';
import { mountFlowerField } from './fieldMount';

const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = { ...off, layers: withLayer(off.layers, 'flowers', true), ma: 123 };

function fakeContext(fetchJson?: FeatureContext<Capability>['fetchJson']) {
  const layers: unknown[][] = [];
  const cards: MarkerCardContent[] = [];
  const selected: string[] = [];
  const refresh = vi.fn();
  const notify = vi.fn();
  const context = {
    base: '/',
    fetchJson: fetchJson ?? (() => Promise.resolve(new Response(JSON.stringify(fossils)))),
    globe: {
      addLayer: () => {
        const into: unknown[] = [];
        layers.push(into);
        return { update: (input: unknown) => into.push(input) };
      },
    },
    notify,
    refresh,
    cards: {
      show: (card: MarkerCardContent) => cards.push(card),
      open: () => true,
      atlas: { select: (id: string) => selected.push(id) },
    },
  } as unknown as FeatureContext<Capability>;
  return { context, layers, cards, selected, refresh, notify };
}

const cells = (layers: readonly unknown[][]) =>
  layers[0]?.at(-1) as readonly { latitude: number; longitude: number }[] | null;

describe('the flowering-plant field as Flowers mounts it (#2797)', () => {
  it('reports loading, then the cells, and opens a cell from a pick or a record', async () => {
    const fake = fakeContext();
    const field = mountFlowerField(fake.context);
    field.show(on);
    expect(field.load()).toEqual({ state: 'loading' });
    expect(field.said('2 flowering-plant finds')).toMatch(
      /Loading the flowering-plant fossil field/,
    );
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalled();
    });
    field.show(on);
    expect(field.load()).toBeNull();
    const cell = cells(fake.layers)?.[0];
    if (cell === undefined) throw new Error('no cell');
    const id = `field:${String(cell.latitude)}:${String(cell.longitude)}`;
    expect(field.pick('tricolpate-portugal')).toBe(false);
    expect(field.pick('field:0:0')).toBe(false);
    expect(field.pick(id)).toBe(true);
    expect(fake.selected).toEqual([id]);
    expect(fake.cards.at(-1)?.title).toMatch(/Flowering plants, 125–120 million years ago/);
    const records = field.records();
    expect(records.length).toBeGreaterThan(0);
    records[0]?.inspect();
    expect(fake.cards.length).toBe(2);
  });

  it('says the field failed to load, and stays off when Flowers is off or the moment is missing', async () => {
    const fake = fakeContext(() => Promise.reject(new Error('offline')));
    const field = mountFlowerField(fake.context);
    field.show(on);
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalled();
    });
    field.show(on);
    expect(field.said('2 flowering-plant finds')).toMatch(
      /Could not load the flowering-plant fossil field/,
    );
    expect(field.load()?.state).toBe('failed');
    expect(field.said(null)).toBeNull();
    field.show(off);
    expect(field.said('2 flowering-plant finds')).toBe('2 flowering-plant finds');
    expect(field.load()).toBeNull();
    field.show({ ...on, ma: null });
    expect(cells(fake.layers)).toBeNull();
  });
});
