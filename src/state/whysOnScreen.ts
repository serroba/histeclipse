/**
 * Which whys are on screen (#490): the ground, the bodies and each layer drawn, for the
 * Sources list; and the why of each layer's row in the Layers panel. The
 * whys themselves are in the sources registry.
 */

import { layerEntry, LAYERS } from '../layers/layers';
import type { HaloCurveId } from '../data/haloCurves';
import type { WhyId } from '../sources/registry';
import type { BorderSource, Layer, Span, Viewpoint } from './viewState';

/** What decides what is on screen, for the sources it rests on. */
export interface Scene {
  readonly mode: 'globe' | 'sky';
  readonly span: Span;
  readonly focus: string;
  /** How the camera stands: Earthrise shows the Moon's ground close up with Earth (#1464). */
  readonly view: Viewpoint;
  readonly layers: ReadonlySet<Layer>;
  readonly borders: BorderSource;
  /** The curve Extraction's halo carries (#2184). */
  readonly halo: HaloCurveId;
  readonly eclipse: boolean;
  /** The whys of what the zoom draws, whatever layers are on: asteroids, comets (#2245). */
  readonly zoomed: readonly WhyId[];
  /** The layers drawn on each span, as the Layers panel has them. */
  readonly drawsOn: (layer: Layer, span: Span) => boolean;
}

/**
 * The whys of what is on screen: the ground first, then the sky's bodies, then each layer drawn,
 * in the layers' own order, as the chips beside Layers list them (#904).
 */
export function onScreen(scene: Scene): WhyId[] {
  if (scene.mode === 'sky') return ['sky', 'bodies'];
  const ground: WhyId[] =
    scene.view === 'earthrise' && scene.span === 'years'
      ? ['earth', 'close-up', 'bodies']
      : scene.focus === 'sun'
        ? ['sun']
        : scene.focus !== 'earth' && scene.span === 'years'
          ? ['close-up', 'bodies']
          : scene.span === 'years'
            ? ['earth', 'bodies']
            : scene.span === 'ice'
              ? ['ice-surface']
              : scene.span === 'eons'
                ? // The aeons begin with Earth and the Moon forming (#1218).
                  ['deep-surface', 'deep-evidence', 'formation']
                : ['deep-surface', 'deep-evidence'];
  const drawn = LAYERS.filter(
    (layer) => scene.layers.has(layer) && scene.drawsOn(layer, scene.span),
  );
  // One the zoom draws may be on as a layer too: said once.
  return [
    ...new Set([...ground, ...scene.zoomed, ...drawn.flatMap((layer) => whysOf(layer, scene))]),
  ];
}

/** A layer's whys while it is drawn: its own, both sources of borders compared, an eclipse picked. */
function whysOf(layer: Layer, scene: Scene): WhyId[] {
  if (layer === 'eclipses') return scene.eclipse && scene.span === 'years' ? ['eclipses'] : [];
  if (layer === 'empires' && scene.borders === 'both') return ['empires-cliopatria', 'empires-ohm'];
  // What people have made has lights of its own (#2080); under any other curve they stay the fuel's.
  if (layer === 'extraction' && scene.halo === 'made') return ['haloCurves'];
  if (layer === 'extraction' && scene.halo !== 'co2') return ['extraction', 'haloCurves'];
  return [layerWhy(layer, scene.borders)];
}

/** The why for a layer's row in the Layers panel. */
export function layerWhy(layer: Layer, borders: BorderSource): WhyId {
  if (layer === 'empires' && borders === 'ohm') return 'empires-ohm';
  return layerEntry(layer).why;
}
