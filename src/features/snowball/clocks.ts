/**
 * The snowball glaciations' clocks, for the layer's body (#1548): a glaciation watched from its
 * card, and handed over to as deep time plays past its start (at Slow its clock opens, faster it
 * is offered; with reduced motion, neither). Deep time waits just before the glaciation while its
 * clock is open, so the sketch draws no ice over the clock's.
 */

import { snowballSiteThen, type SnowballSites } from '../../data/snowball';
import type { SnowballModel } from '../../deepTime/sketch';
import type { FeatureContext } from '../feature';
import type { GlaciationId } from './glaciations';
import type { SnowballNeeds } from './needs';
import { heldMa, snowballEvent } from './ownTimeEvents';
import { glaciationsPassed } from './view';

export interface SnowballClocks {
  /** The snowball the reader has chosen now, for the next clock opened. */
  choose(model: SnowballModel): void;
  watch(data: SnowballSites, id: GlaciationId): void;
  /**
   * Deep time at `ma`, playing or not: hand over to a clock whose start it played past. Null, the
   * layer is off, and nothing was played past.
   */
  played(data: SnowballSites | null, ma: number | null): void;
}

export function createSnowballClocks(
  context: Pick<FeatureContext<SnowballNeeds>, 'ownTime' | 'timeline'>,
): SnowballClocks {
  let model: SnowballModel = 'hard';
  // Where deep time was in the frame before, while it plays.
  let from: number | null = null;
  const lessMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /** `id` on its clock, the camera on its first place, and where deep time waits meanwhile. */
  function eventOf(data: SnowballSites, id: GlaciationId) {
    const ma = heldMa(id);
    const site = data.sites.find((each) => each.glaciations.includes(id));
    const place = site === undefined ? null : snowballSiteThen(data, site, ma);
    return { ma, event: snowballEvent(id, model, place ?? { latitude: 0, longitude: 0 }) };
  }

  return {
    choose(chosen) {
      model = chosen;
    },
    watch(data, id) {
      const { ma, event } = eventOf(data, id);
      context.ownTime.watch(event, ma);
    },
    played(data, ma) {
      const before = from;
      from = data !== null && ma !== null && context.timeline.playing() ? ma : null;
      if (data === null || before === null || from === null || lessMotion.matches) return;
      for (const glaciation of glaciationsPassed(before, from)) {
        const { event, ma: held } = eventOf(data, glaciation.id);
        context.ownTime.arrive(event, held);
      }
    },
  };
}
