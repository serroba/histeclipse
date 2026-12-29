/** One real feature, its controls and its link, without the viewer. Tests only, in happy-dom. */
import { readFileSync } from 'node:fs';

import { expect, onTestFinished, vi } from 'vitest';

import type { LayerCapability } from '../globe/layerCapabilities';
import type { GlobeLayer, LayerHost } from '../globe/layerHost';
import { changed, createStore, type Store } from '../state/store';
import { parseViewState, serializeViewState } from '../state/url';
import { createUrlSync } from '../state/urlSync';
import { momentJulianDay, type ViewState } from '../state/viewState';
import {
  featureChange,
  type Capabilities,
  type Capability,
  type Feature,
  type FeatureCore,
  type FeatureInstance,
} from './feature';

/** Mount the real layers. Stop at the requests to paint or position objects in the scene. */
function testGlobe(container: HTMLElement): FeatureCore['globe'] {
  const layers: GlobeLayer<unknown>[] = [];
  onTestFinished(() => {
    for (const layer of layers) layer.dispose?.();
  });
  const host: Partial<LayerHost<LayerCapability>> = {
    container,
    historyPaint: () => ({ show: vi.fn() }),
    onEarth: { add: vi.fn() },
    surfaceLabels: () => ({ show: vi.fn(), move: vi.fn() }),
    requestRender: vi.fn(),
    curtainAt: vi.fn(),
  };
  return {
    addLayer(factory) {
      const layer = factory(host as LayerHost<LayerCapability>);
      layers.push(layer);
      return layer;
    },
  };
}

interface FeatureHarness {
  readonly store: Store<ViewState>;
  readonly core: FeatureCore;
  readonly container: HTMLElement;
  readonly query: () => URLSearchParams;
  readonly back: () => void;
  readonly mount: <Needs extends Capability>(
    feature: Feature<Needs>,
    capabilities: Pick<Capabilities, NoInfer<Needs>>,
    draw?: (state: ViewState, shown: FeatureInstance) => void,
  ) => FeatureInstance;
}

function fromLink(query: string): ViewState {
  const { state, warnings } = parseViewState(query, new Date('2026-01-01T00:00Z'));
  expect(warnings).toEqual([]);
  return state;
}

export function featureHarness(start: string): FeatureHarness {
  const state = fromLink(start);
  const store = createStore(state);
  const container = document.createElement('div');
  document.body.append(container);
  const entries = [serializeViewState(state)];
  const sync = createUrlSync({
    replace: (query) => {
      entries[entries.length - 1] = query;
    },
    push: (query) => entries.push(query),
  });
  sync.adopt(state);
  const problems: string[] = [];
  // A feature that bypasses the supplied loader must never reach a remote provider.
  const network = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Use fetchJson'));
  let refresh: (() => void) | undefined;
  const core: FeatureCore = {
    base: '/',
    fetchJson: (url) => {
      if (!/^\/data\/[\w/-]+\.json$/.test(url)) throw new Error('Unexpected fixture: ' + url);
      return Promise.resolve(new Response(readFileSync('public' + url, 'utf8')));
    },
    notify: (message) => problems.push(message),
    globe: testGlobe(container),
    change: featureChange(store, sync),
    refresh: () => {
      refresh?.();
    },
  };
  onTestFinished(() => {
    const requests = network.mock.calls;
    network.mockRestore();
    sync.dispose();
    container.remove();
    expect(requests).toEqual([]);
    expect(problems).toEqual([]);
  });

  const mount: FeatureHarness['mount'] = (feature, capabilities, draw) => {
    if (refresh) throw new Error('Use a fresh harness for each feature');
    const shown = feature.mount(core, capabilities);
    refresh = () => {
      const next = store.get();
      // Deterministic clock for these controls, with ΔT set to zero.
      shown.show?.(next, momentJulianDay(next.time));
      draw?.(next, shown);
    };
    const stop = store.subscribe((next, previous) => {
      sync.update(next);
      if (next.time !== previous.time || changed(feature.watches(previous), feature.watches(next)))
        refresh?.();
    });
    onTestFinished(() => {
      stop();
      refresh = undefined;
    });
    refresh();
    return shown;
  };
  return {
    store,
    core,
    container,
    mount,
    back() {
      sync.flush();
      const previous = entries.at(-2);
      if (previous === undefined) throw new Error('No earlier step');
      entries.pop();
      const before = fromLink(previous);
      sync.adopt(before);
      store.set(before);
    },
    query() {
      sync.flush();
      return new URLSearchParams(entries.at(-1));
    },
  };
}
