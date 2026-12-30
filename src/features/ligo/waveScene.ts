/**
 * What the wave view draws (#829, #831, #832, #833), chapter by chapter, in the story's order:
 * its source, two black holes or two neutron stars orbiting in a sheet of space their wave
 * spirals out through (`sourceSheet.ts`); its journey to Earth (`journeyScene.ts`); what it does to space, the ring
 * of free masses and the sheets it has crossed (`spaceGrid.ts`); and LIGO Livingston, its arms
 * moved by the strain it measured (`detectorRig.ts`). Each chapter says where the camera looks
 * from, how long it plays and what a still picture of it shows; only the chapter shown is moved
 * and drawn.
 *
 * Builds and moves objects only: the view (`waveView.ts`) draws them.
 */

import { MathUtils, AmbientLight, DirectionalLight, Scene, type Texture, Vector3 } from 'three';

import type { WaveChapter } from '../../state/slices/display';
import { bearingDirection, createDetectorRig, DETECTOR_SITES } from './detectorRig';
import {
  COALESCENCE,
  ORBIT_START,
  APPROACH_SHARE,
  journeyAt,
  journeyMs,
  journeyParts,
  journeyText,
} from './journey';
import { atMerger, KILONOVA_MS, kilonovaDays, kilonovaMs, kilonovaText } from './kilonova';
import { FIRST_HOUR_MS, insideEjecta, reactionText } from './nucleosynthesis';
import { createKilonovaScene } from './kilonovaScene';
import { createJourneyScene } from './journeyScene';
import type { Bodies } from './events';
import { createSourceSheet } from './sourceSheet';
import { createSpaceGrid, SHEETS, STACK_DEPTH } from './spaceGrid';
import type { Waveform } from './strain';
import type { Trip } from './trips';
import {
  EXAGGERATION,
  loopMs,
  mergerMs,
  momentText,
  sheets,
  strainOfSheets,
  waveTimeAt,
} from './wavePlay';

/** Where a chapter's camera looks, and from which way. */
export interface Aim {
  readonly target: Vector3;
  readonly from: Vector3;
  /** How much farther back than the framing's own the camera stands. */
  readonly back?: number;
}

/** The middle of the L, between the ends of its arms. */
function middleOfArms(): Vector3 {
  const [xEast, xSouth] = bearingDirection(DETECTOR_SITES.L1.x);
  const [yEast, ySouth] = bearingDirection(DETECTOR_SITES.L1.y);
  return new Vector3((xEast + yEast) / 2, 0, (xSouth + ySouth) / 2);
}

/**
 * Over the two detectors, from across the wave's path: so the front is seen sweeping over
 * North America, edge on, a little toward the side it comes from.
 */
function overTheDetectors(heading: Vector3, detectors: Vector3): Vector3 {
  const across = detectors.clone().addScaledVector(heading, -detectors.dot(heading)).normalize();
  return across.multiplyScalar(0.9).addScaledVector(heading, -0.4).normalize();
}

/** Where each chapter's camera looks from: the journey's needs the wave's heading, and where
 * the detectors are. */
export function aimsFor(heading: Vector3, detectors: Vector3): Readonly<Record<WaveChapter, Aim>> {
  return {
    // The source from above its orbit and to one side, far enough back to see the spiral leave.
    source: {
      target: new Vector3(),
      from: new Vector3(0, 0.82, 0.57).normalize(),
      back: 0.7,
    },
    journey: {
      target: new Vector3(0, 0, 0),
      from: overTheDetectors(heading, detectors),
      back: 1.4,
    },
    // Nearly face on to the ring, a little from above and to one side, so the sheets behind show.
    space: {
      target: new Vector3(0, 0, -STACK_DEPTH * 0.15),
      from: new Vector3(0.2, 0.18, 1).normalize(),
    },
    // From above and to the south, north up the screen.
    detector: { target: middleOfArms(), from: new Vector3(0, 0.85, 0.53).normalize() },
    // The same camera watches the merger and its expanding debris.
    kilonova: {
      target: new Vector3(0, 0, 0),
      from: new Vector3(0, 0.82, 0.57).normalize(),
      back: 0.7,
    },
  };
}

/** What a chapter shows at a moment: in words, and the wave's time if it plays the wave. */
interface Shown {
  readonly text: string;
  /** s from the merger; null in the journey and the kilonova, which keep their own time. */
  readonly t: number | null;
}

export interface WaveScene {
  readonly scene: Scene;
  readonly arrival: ReturnType<typeof createJourneyScene>['group'];
  readonly aims: Readonly<Record<WaveChapter, Aim>>;
  /** Show a chapter, and only it. */
  show(chapter: WaveChapter): void;
  /** How long the chapter shown plays, ms, before it starts again (or holds, the journey). */
  lengthMs(wave: Waveform): number;
  /** Where a still picture of the chapter shown is taken, ms: the merger, or the arrival. */
  stillMs(wave: Waveform): number;
  /** Move what the chapter shown has, `ms` into it; `atLivingston` is when the merger's wave
   * reached Livingston, s after 09:50:45 UTC. */
  set(wave: Waveform, ms: number, atLivingston: number, leaveAt?: number): Shown;
  /** Points as wide on every screen. */
  scalePoints(pixelRatio: number): void;
  /** Dress Earth in its map. */
  dressEarth(map: Texture): void;
  dispose(): void;
}

/** The last few orbits, slowed enough to follow even for the much faster
 * neutron stars. The outward spiral continues as the view widens. */
function opening(
  source: ReturnType<typeof createSourceSheet>,
  glow: ReturnType<typeof createKilonovaScene>,
  bodies: Bodies,
  wave: Waveform,
  ms: number,
  retreat = 0,
): Shown {
  const luminous = bodies.kind === 'neutron stars';
  const release = luminous ? MathUtils.smoothstep(ms, COALESCENCE, 0) : 0;
  source.group.visible = ms < 0;
  glow.group.visible = release > 0;
  // Only the first hour and later use the physical clock. Before that
  // the same plumes grow from the remnant as the orbital grid recedes.
  if (release > 0) {
    const elapsed = Math.max(0, ms - FIRST_HOUR_MS);
    const days = kilonovaDays(Math.min(KILONOVA_MS.glow, elapsed));
    const inside = insideEjecta(ms);
    glow.set(days, release, inside ? ms : undefined, retreat);
    if (inside) return { text: reactionText(ms), t: null };
    if (ms >= 0) return { text: kilonovaText(days), t: null };
  }
  const before = luminous ? 0.012 : 0.105;
  const t = ((ms - COALESCENCE) * before) / (COALESCENCE - ORBIT_START);
  source.set(wave, Math.max(wave.start, t), release);
  if (luminous && t >= 0)
    return {
      text: 'The stars merge and fling out neutron-rich matter. Follow it into the kilonova.',
      t: null,
    };
  const text =
    t >= 0
      ? 'They merge. The waves travel on at the speed of light.'
      : ms < -4000
        ? 'Their orbit creates gravitational waves, ripples in spacetime.'
        : 'The waves carry energy away. The pair spirals inward faster.';
  return { text, t: null };
}

function departureFrame(frame: Shown, ms: number, leaveAt?: number): Shown {
  if (leaveAt !== undefined)
    return { text: 'The wave left at the merger. Follow it from NGC 4993 to Earth.', t: null };
  if (ms >= COALESCENCE)
    return { text: 'They merge. The waves travel on at the speed of light.', t: null };
  return frame;
}

/** The scene for a wave made by `bodies`. */
export function createWaveScene(bodies: Bodies, trip: Trip, onGlobe = false): WaveScene {
  const scene = new Scene();
  const stack = sheets(SHEETS, STACK_DEPTH);
  const grid = createSpaceGrid(stack.depths);
  const rig = createDetectorRig(DETECTOR_SITES.L1);
  const source = createSourceSheet(bodies);
  const journey = createJourneyScene(trip, onGlobe);
  const parts = journeyParts(trip);
  const kilonova = createKilonovaScene();
  const key = new DirectionalLight(0xffffff, 2.2);
  key.position.set(2, 3, 4);
  const groups: Readonly<Record<WaveChapter, { visible: boolean }>> = {
    source: source.group,
    journey: journey.group,
    space: grid.group,
    detector: rig.group,
    kilonova: kilonova.group,
  };
  scene.add(source.group, kilonova.group, journey.group, grid.group, rig.group, key);
  scene.add(new AmbientLight(0x8890a0, 0.8));
  let shown: WaveChapter = 'source';
  function show(chapter: WaveChapter): void {
    shown = chapter;
    for (const [name, group] of Object.entries(groups)) group.visible = name === chapter;
  }
  show('source');
  return {
    scene,
    arrival: journey.group,
    aims: aimsFor(journey.heading, journey.detectors),
    show,
    lengthMs(wave) {
      if (shown === 'journey') return journeyMs(trip);
      if (atMerger(bodies, shown) || shown === 'kilonova')
        return FIRST_HOUR_MS + KILONOVA_MS.glow + KILONOVA_MS.rest;
      return loopMs(wave);
    },
    stillMs(wave) {
      if (shown === 'journey') return parts.travel + parts.arrive;
      // A day and a half after: the blue at its brightest, strontium seen.
      if (shown === 'kilonova') return FIRST_HOUR_MS + kilonovaMs(1.5);
      return mergerMs(wave);
    },
    set(wave, ms, atLivingston, leaveAt) {
      if (atMerger(bodies, shown) || shown === 'kilonova')
        return opening(source, kilonova, bodies, wave, ms);
      if (shown === 'journey') {
        source.group.visible = kilonova.group.visible = false;
        if (ms < 0) {
          // Even a jump straight from a nucleus leaves via the surrounding gas.
          const retreat = MathUtils.smoothstep(ms, COALESCENCE, COALESCENCE * 0.4);
          const frame = opening(source, kilonova, bodies, wave, leaveAt ?? ms, retreat);
          return departureFrame(frame, ms, leaveAt);
        }
        const moment = journeyAt(ms, atLivingston, trip);
        if (moment.phase !== 'travel') journey.set(wave, moment);
        else if (onGlobe && ms > parts.travel * APPROACH_SHARE) {
          journey.set(wave, moment, MathUtils.smoothstep(ms / parts.travel, APPROACH_SHARE, 1));
        }
        return { text: journeyText(moment, trip), t: null };
      }
      const t = waveTimeAt(wave, ms);
      if (shown === 'source') source.set(wave, t);
      else if (shown === 'space') grid.set(strainOfSheets(wave, t, stack));
      // The strain Livingston measured is the wave's h₊ as the ring plays it.
      else rig.set(wave.at(t).plus * EXAGGERATION, wave.peak * EXAGGERATION);
      return { text: momentText(wave, t, shown === 'source'), t };
    },
    scalePoints: (pixelRatio) => {
      grid.scalePoints(pixelRatio);
    },
    dressEarth: (map) => {
      journey.dressEarth(map);
    },
    dispose() {
      grid.dispose();
      rig.dispose();
      source.dispose();
      journey.dispose();
      kilonova.dispose();
    },
  };
}
