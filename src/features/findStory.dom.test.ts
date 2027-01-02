// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import dinosaurs from '../../public/data/dinosaurs.json';
import { defaultViewState, type ViewState } from '../state/viewState';
import type { MarkerCardContent } from '../ui/markerCard';
import { mountDinosaurs } from './dinosaurs/body';
import type { FeatureContext } from './feature';
import { fakeFinds } from './finds.fixture';

it('enters a tree from the reconstructed story locality and keeps the full time tree link', async () => {
  const cards: MarkerCardContent[] = [];
  const branch = vi.fn();
  const unfold = vi.fn();
  const refresh = vi.fn();
  const feature = mountDinosaurs({
    deepTime: { chartSlot: document.createElement('div') },
    base: '/',
    fetchJson: () => Promise.resolve(new Response(JSON.stringify(dinosaurs))),
    globe: { addLayer: () => ({ update: vi.fn() }) },
    cards: { branch, unfold, finds: fakeFinds(cards) },
    refresh,
  } as unknown as FeatureContext<'cards' | 'deepTime'>);
  const state: ViewState = {
    ...defaultViewState(new Date()),
    mode: 'globe',
    ma: 71,
    layers: new Set(['dinosaurs']),
    deepScale: 'all',
  };
  const jd = 2451545;
  feature.show?.(state, jd);
  await vi.waitFor(() => {
    expect(refresh).toHaveBeenCalled();
  });
  feature.show?.(state, jd);
  for (const [id, genus, pbdb, latitude, longitude] of [
    ['tyrannosaurus-hell-creek-juveniles', 'Tyrannosaurus', 38613, 51.9806, -77.8802],
    ['triceratops-hell-creek', 'Triceratops', 38862, 54.4452, -79.5846],
    ['chart:carnotaurus-skin', 'Carnotaurus', 54533, -45.3136, -56.0854],
  ] as const) {
    feature.pick?.(id);
    const steps = cards.at(-1)?.related;
    expect(steps?.map((step) => step.label)).toEqual([
      `Enter the tree through ${genus}`,
      `Explore ${genus} on the time tree`,
    ]);
    steps?.[0]?.run();
    // At the find's age of 69.1 Ma, even when the cursor is at 71 Ma.
    expect(unfold).toHaveBeenLastCalledWith('dinosaurs', genus, {
      latitude: expect.closeTo(latitude, 4) as unknown,
      longitude: expect.closeTo(longitude, 4) as unknown,
    });
    steps?.[1]?.run();
    expect(branch).toHaveBeenLastCalledWith(
      'dinosaur:' + id.replace('chart:', ''),
      'dinosaurs',
      pbdb,
    );
  }
  feature.show?.({ ...state, ma: 90 }, jd);
  feature.pick?.('chart:triceratops-hell-creek');
  expect(cards.at(-1)?.related?.map((step) => step.label)).toEqual([
    'Explore Triceratops on the time tree',
  ]);
  feature.show?.({ ...state, mode: 'sky' }, jd);
  feature.pick?.('chart:carnotaurus-skin');
  expect(cards.at(-1)?.related).toBeUndefined();
});
