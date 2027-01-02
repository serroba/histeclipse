/**
 * Names on the globe to fly to, each beside a ring round its place: the well-known Roman
 * mines (#2079) and the largest dams (#2081). `kind:<index>` when picked. A layer on the globe's
 * host (#379): `globe.addLayer(ringPins({ … }))`.
 */

import { SURFACE_PRIORITY, type LayerFactory } from './layerHost';
import './ringPins.css';

/** From the name's left edge to the middle of the ring before it (`ringPins.css`), in pixels. */
const RING = 8.5;

export interface RingPin {
  /** Its place in the feature's own list. */
  readonly index: number;
  readonly label: string;
  /** Latitude and longitude. */
  readonly at: readonly [number, number];
}

/** Where those named are, each by what its pick is called. */
export const pinSpots = (
  named: readonly RingPin[],
): { readonly id: string; readonly point: { latitude: number; longitude: number } }[] =>
  named.map(({ index, at: [latitude, longitude] }) => ({
    id: String(index),
    point: { latitude, longitude },
  }));

export interface RingPinsOptions {
  /** What a pick of one is called, and its class: `mine` for `mine:7` and `.mine-pin`. */
  readonly kind: string;
  readonly priority: keyof typeof SURFACE_PRIORITY;
  /** What it is, for those who do not see the globe: `a Roman mine`. */
  readonly what: string;
}

export const ringPins =
  ({ kind, priority, what }: RingPinsOptions): LayerFactory<readonly RingPin[] | null> =>
  (host) => {
    const layer = document.createElement('div');
    layer.className = 'empire-labels';
    host.container.append(layer);
    host.pickable(layer);
    const pins = host.surfaceLabels(SURFACE_PRIORITY[priority], layer);
    let shownKey = '';
    return {
      update(named) {
        const key = named === null ? 'off' : named.map(({ index }) => String(index)).join(' ');
        if (key === shownKey) return;
        shownKey = key;
        pins.show(
          named?.map(({ index, label, at: [latitude, longitude] }) => {
            const element = document.createElement('button');
            element.type = 'button';
            element.className = `empire-label ring-pin ${kind}-pin`;
            element.textContent = label;
            element.dataset['pick'] = `${kind}:${String(index)}`;
            element.setAttribute('aria-label', `${label}, ${what}: details`);
            return { element, point: { latitude, longitude }, anchor: RING };
          }) ?? null,
        );
      },
    };
  };
