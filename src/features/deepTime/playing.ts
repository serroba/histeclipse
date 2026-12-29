/**
 * Playing deep time towards the present: at a pace (#1076), or a story's own speed, easing near
 * milestones and finds so they can be read as they pass (#1077), slowing through layers' spans
 * so each can be watched (#1566), and stopping at the bar's young
 * end. From there, play starts again at the bar's oldest. Where a part shows its own timeline,
 * such as the temperature chart over the ice ages, play follows its pace instead (#1276).
 */

import { anchorMa, MILESTONES } from '../../deepTime/milestones';
import { speedAlong, type PlayAxis } from '../../deepTime/playAxis';
import { easeAt, spanCap, type PlaySpan } from '../../deepTime/playEase';
import { axisPlayhead, playhead, type AxisPlayhead } from '../../deepTime/playhead';
import {
  DEFAULT_PACE,
  paceShare,
  paceSpeed,
  type Pace,
  storySpeedAt,
  type StorySpeed,
} from '../../deepTime/playSpeed';
import { roundMa } from '../../deepTime/scale';
import type { Store } from '../../state/store';
import type { DeepBarWindow } from '../../state/timeZoom';
import type { ViewState } from '../../state/viewState';

/** What the layers on give play (#1077, #1566). */
export interface PlayLayers {
  /** What play eases near besides the milestones, Ma: the finds of the layers on. */
  finds(state: ViewState): readonly number[];
  /** What play slows through, each taking about the same time (#1566): the layers' spans. */
  spans(state: ViewState): readonly PlaySpan[];
}

export interface PlayingParts {
  readonly store: Pick<Store<ViewState>, 'get' | 'set'>;
  /** The part of the span the bar shows. */
  shown(state: ViewState): DeepBarWindow;
  /** The layers on: their finds play eases near, and their spans it slows through. */
  readonly layers: PlayLayers;
  /** A part's own timeline play follows while it shows, if any (#1276). */
  axis(state: ViewState): PlayAxis | null;
  /** A loop calling `tick` each frame with the seconds since the last, started and stopped. */
  loop(tick: (seconds: number) => void): { start(): void; stop(): void };
  /** Playing started or stopped, or how it plays changed: the bar shows it. */
  changed(): void;
  /** Whether the reader asks for less motion: easing starts off. */
  readonly lessMotion: boolean;
}

export interface Playing {
  readonly playing: () => boolean;
  readonly start: () => void;
  readonly stop: () => void;
  /** Only the reader that paused a story can restore its tempo. */
  readonly holdForReading: () => (() => void) | undefined;
  /** How fast it plays, Ma a second, before easing: a story's speed, or the pace's. */
  readonly speed: () => number;
  readonly pace: () => Pace;
  readonly setPace: (pace: Pace) => void;
  /** A story plays at its own speed (#177), or its own tempo (#1648), not eased, until it stops. */
  readonly story: (speed: StorySpeed) => void;
  /** Whether play eases near milestones and finds (#1077). */
  readonly easing: () => boolean;
  readonly setEasing: (on: boolean) => void;
}

/** Where each milestone sits on the time line. */
const MILESTONE_MARKS = MILESTONES.map(anchorMa);

/**
 * A frame along a part's own timeline: it hears where play is, unrounded, and the view keeps it
 * to the thousand years; at the young end, it hears that too. Whether play is to stop.
 */
function stepAlong(
  axis: PlayAxis,
  frame: {
    readonly store: PlayingParts['store'];
    readonly head: AxisPlayhead;
    readonly ma: number;
    readonly youngest: number;
    readonly seconds: number;
    readonly share: number;
  },
): boolean {
  const { store, head, ma, youngest, seconds, share } = frame;
  const reached = Math.max(youngest, head.step(axis, ma, share, seconds));
  axis.follow(reached);
  store.set((now) => ({ ...now, ma: roundMa(reached) }));
  if (reached > youngest) return false;
  axis.ended();
  return true;
}

function currentSpeed(parts: PlayingParts, storySpeed: StorySpeed | null, pace: Pace): number {
  const state = parts.store.get();
  const axis = storySpeed === null && state.ma !== null ? parts.axis(state) : null;
  if (axis !== null && state.ma !== null) return speedAlong(axis, state.ma, paceShare(pace));
  const { oldest, youngest } = parts.shown(state);
  return storySpeedAt(storySpeed, state.ma ?? oldest) ?? paceSpeed(oldest - youngest, pace);
}

function easedSpeed(
  layers: PlayLayers,
  state: ViewState,
  ma: number,
  full: number,
  pace: Pace,
): number {
  const share = easeAt(ma, full, [...MILESTONE_MARKS, ...layers.finds(state)]);
  return Math.min(full * share, spanCap(ma, layers.spans(state), paceShare(pace)));
}

function sameMoment(before: ViewState, now: ViewState): boolean {
  return now.ma === before.ma && now.deepScale === before.deepScale && now.layers === before.layers;
}

export function deepPlaying(parts: PlayingParts): Playing {
  const { store } = parts;
  let playing = false;
  let pace: Pace = DEFAULT_PACE;
  let storySpeed: StorySpeed | null = null;
  let easing = !parts.lessMotion;
  let head = playhead();
  let along = axisPlayhead();
  const speed = (): number => currentSpeed(parts, storySpeed, pace);
  function stop(): void {
    if (!playing) return;
    playing = false;
    storySpeed = null;
    frames.stop();
    parts.changed();
  }
  function tick(seconds: number): void {
    const state = store.get();
    const { ma } = state;
    if (ma === null) {
      stop();
      return;
    }
    const { youngest } = parts.shown(state);
    const axis = storySpeed === null ? parts.axis(state) : null;
    if (axis !== null) {
      if (stepAlong(axis, { store, head: along, ma, youngest, seconds, share: paceShare(pace) }))
        stop();
      return;
    }
    const full = speed();
    const rate =
      easing && storySpeed === null ? easedSpeed(parts.layers, state, ma, full, pace) : full;
    const next = Math.max(youngest, head.step(ma, rate, seconds));
    store.set((now) => ({ ...now, ma: next }));
    if (next <= youngest) stop();
  }
  const frames = parts.loop(tick);
  function start(): void {
    if (playing) return;
    playing = true;
    const { oldest, youngest } = parts.shown(store.get());
    if ((store.get().ma ?? 0) <= youngest) store.set((state) => ({ ...state, ma: oldest }));
    head = playhead();
    along = axisPlayhead();
    frames.start();
    parts.changed();
  }
  return {
    playing: () => playing,
    start,
    stop,
    holdForReading() {
      if (!playing) return undefined;
      const before = store.get();
      const tempo = storySpeed;
      stop();
      return () => {
        if (playing || !sameMoment(before, store.get())) return;
        storySpeed = tempo;
        start();
      };
    },
    speed,
    pace: () => pace,
    setPace(picked) {
      pace = picked;
      storySpeed = null;
      parts.changed();
    },
    story(speed) {
      storySpeed = speed;
    },
    easing: () => easing,
    setEasing(on) {
      easing = on;
      parts.changed();
    },
  };
}

/** What deep time plays with, as `heldPlay` needs it. */
type DeepPlay = Pick<Playing, 'playing' | 'start' | 'stop' | 'pace'>;

/** Deep time held for a while and resumed, as features are lent it. */
export interface HeldPlay {
  hold(): boolean;
  resume(): void;
  pace(): Pace;
}

/**
 * Deep time held for a while and resumed (#1174), as a feature is lent it: holding says whether
 * it was playing, so it is resumed only if it was.
 */
export function heldPlay(deep: DeepPlay): HeldPlay {
  return {
    hold() {
      const was = deep.playing();
      deep.stop();
      return was;
    },
    resume() {
      deep.start();
    },
    pace: () => deep.pace(),
  };
}
