/**
 * Plays a simulated impact (`impactRun.ts`) on the globe: its fluid at each moment, and, as it
 * gives way at its end, the pieces it leaves in orbit.
 *
 * Three.js glue for `impactLayer.ts`.
 */

import type { Group } from 'three';

import type { Hit } from '../../deepTime/theia';
import { impactFluid, type ImpactFluid } from './impactFluid';
import type { PieceMoment } from './impactModel';
import { runShare, type ImpactRun } from './impactRun';
import { impactSampler, type ImpactSampler } from './impactSampler';
import { settledAt, settledPieces, type Settled } from './impactSettled';

interface Playing {
  readonly run: ImpactRun;
  readonly fluid: ImpactFluid;
  readonly sampler: ImpactSampler;
  readonly left: readonly Settled[];
  readonly end: number;
}

interface Played {
  /** How much of the run is seen, 0 to 1. */
  readonly share: number;
  /** The pieces it leaves, in place of the drawn debris; null before the run or without one. */
  readonly debris: readonly (PieceMoment | null)[] | null;
}

export interface ImpactPlayer {
  /** Draw `run` at `seconds`, `played` seconds of play having passed. */
  at(run: ImpactRun | null, seconds: number, hit: Hit, played: number): Played;
  dispose(): void;
}

/** A player drawing into `group`, leaving at most `most` pieces, from `pixels` at most. */
export function impactPlayer(group: Group, most: number, pixels: number): ImpactPlayer {
  let playing: Playing | null = null;
  // The time played when the run last ended, for the disc to turn on from there.
  let playedAtEnd = 0;

  function take(run: ImpactRun | null): Playing | null {
    if (run === (playing?.run ?? null)) return playing;
    playing?.fluid.dispose();
    playing = null;
    if (run === null) return null;
    const fluid = impactFluid(run, pixels);
    group.add(fluid.object);
    playing = {
      run,
      fluid,
      sampler: impactSampler(run),
      left: settledPieces(run, most),
      end: run.times.at(-1) ?? 0,
    };
    return playing;
  }

  /** The pieces left, fading in as the run gives way, each where its particle is. */
  function debris(
    { left, fluid, end }: Playing,
    seconds: number,
    hit: Hit,
    share: number,
    since: number,
  ): readonly (PieceMoment | null)[] {
    if (share >= 1) return [];
    return left.map((piece) => {
      if (seconds >= end) return settledAt(piece, seconds, since, end, hit);
      const at = settledAt(piece, end, 0, end, hit);
      const from = 3 * piece.index;
      const [x = 0, y = 0, z = 0] = fluid.places.subarray(from, from + 3);
      return at === null ? null : { ...at, place: [x, y, z], opacity: at.opacity * (1 - share) };
    });
  }

  return {
    at(run, seconds, hit, played) {
      const now = take(run);
      if (now === null) return { share: 0, debris: null };
      const share = runShare(now.run, seconds);
      now.fluid.show(share);
      if (share > 0) {
        now.sampler.at(seconds, now.fluid.places, now.fluid.heats);
        now.fluid.moved();
      }
      if (seconds <= now.end) playedAtEnd = played;
      const before = seconds < (now.run.times[0] ?? 0);
      return {
        share,
        debris: before ? null : debris(now, seconds, hit, share, played - playedAtEnd),
      };
    },
    dispose() {
      take(null);
    },
  };
}
