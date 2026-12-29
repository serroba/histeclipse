/** What deep time asks of the rest of the page, and what it gives it (#445). */

import type { HeldPlay } from './playing';
import type { StorySpeed } from '../../deepTime/playSpeed';
import type { Globe } from '../../globe/globe';
import type { PartContext } from '../part';
import type { DeepMoment } from '../feature';
import type { DeepChip } from '../../ui/deepChips';
import type { MarkerCardContent } from '../../ui/markerCard';
import type { DeepScale, ViewState } from '../../state/viewState';
import type { DeepTimeView } from '../../ui/deepTimeBar';
import type { Span } from '../../ui/spanSwitch';
import type { PlayAxis } from '../../deepTime/playAxis';
import type { PlayLayers } from './playing';
import type { StoryDate } from '../../deepTime/storyDate';
import type { ZoomTarget } from '../../state/timeZoom';

/** What deep time's own fields of the bar leave to the layers and surfaces. */
type Gathered = Omit<
  DeepTimeView,
  | 'ma'
  | 'story'
  | 'oldest'
  | 'youngest'
  | 'part'
  | 'mapsReach'
  | 'period'
  | 'polarity'
  | 'playing'
  | 'pace'
  | 'easing'
  | 'speed'
  | 'zoom'
  | 'scale'
  | 'sketch'
> & {
  /** Whether the globe is coloured by temperature at the moment, for the glance. */
  readonly temperatureDrawn: boolean;
};

/** What deep time asks of the rest of the page. */
export interface DeepTimeContext extends PartContext {
  readonly globe: Pick<
    Globe,
    | 'addLayer'
    | 'setUncharted'
    | 'setSketch'
    | 'setDeepTime'
    | 'setTemperature'
    | 'prefetch'
    | 'flyTo'
    | 'zoomTo'
    | 'playImpact'
  >;
  /** The chips in the bar (#380, #605), in their order. */
  readonly chips: readonly DeepChip[];
  /** A jump in time: the link's history takes a step; `joined`, one sharing the last (#1634). */
  step(joined?: boolean): void;
  /** The page is in deep time, or not. */
  marked(on: boolean): void;
  /** The header says the moment: how long ago, and the period; or the date a story lends. */
  header(ma: number, story: StoryDate | null, when: string): void;
  /** The date a story lends deep time while it has the globe (#492), or a clock's (#1222). */
  storyDate(): StoryDate | null;
  /**
   * Deep time's Play pressed while a story has the globe (#1541): the story plays instead, as
   * time has one owner. Whether it took the press; false leaves deep time to play.
   */
  storyPlay(play: boolean): boolean;
  /** The layers' and surfaces' part of the bar for the moment, drawing them. */
  bar(state: ViewState, moment: DeepMoment): Gathered;
  /** The layers on: their finds play eases near (#1077), and their spans it slows through (#1566). */
  readonly layers: PlayLayers;
  /** A layer's own timeline play follows while it shows, if any (#1276). */
  playAxis(state: ViewState): PlayAxis | null;
  /** Out of deep time: what its layers and surfaces drew goes. */
  off(state: ViewState): void;
  /** How far back the plates reach, Ma, once known. */
  platesReach(): number | undefined;
  loadArchive(): void;
  /** Watch Earth and the Moon form, in their own time, as a milestone's card asks (#1218). */
  readonly watchFormation: () => boolean;
  /** Open a card, as an estimate's dating method asks (#1485). */
  readonly showCard: (card: MarkerCardContent) => void;
}

export interface DeepTimePart {
  readonly bar: HTMLElement;
  /** "How do we know?", for the date panel (#1137): shown on the reconstructions' spans. */
  readonly evidence: HTMLElement;
  /** Above the bar's slider: where a layer's chart of the moment goes (#434). */
  readonly chartSlot: HTMLElement;
  /** The sketch's questions at the globe's left, before the surface maps. */
  readonly hypotheses: HTMLElement;
  readonly glance: HTMLElement;
  /** The years' bar's scale row (#1116): how far back time reaches. */
  readonly yearsScale: HTMLElement;
  /** Deep time as the view has it, or the years. */
  readonly show: (state: ViewState) => void;
  /** Go into deep time at `ma`, on the span that reaches it. */
  readonly enterDeepTime: (ma: number, deepScale?: DeepScale) => void;
  /** Go to a span, a fresh start. */
  readonly goToSpan: (span: Span) => void;
  /** Show where a zoom of the years landed (#1074), in deep time or still in the years. */
  readonly land: (target: ZoomTarget) => void;
  readonly setScale: (deepScale: DeepScale) => void;
  readonly stopPlay: () => void;
  /**
   * A step in the link's history, before a change the reader can go Back from (#1634); `joined`,
   * the steps made now share the entry the last one added.
   */
  readonly step: (joined?: boolean) => void;
  /** Held for a while by a feature, and resumed (#1174). */
  readonly held: HeldPlay;
  readonly holdForReading: () => (() => void) | undefined;
  /** Play from `ma` on the span `deepScale`, at a story's speed or tempo (#1648), towards today. */
  readonly playFrom: (ma: number, deepScale: DeepScale, speed: StorySpeed) => void;
  readonly playing: () => boolean;
  /** Whether the reader paused it as it played (#807). */
  readonly paused: () => boolean;
  /** How fast deep time plays now, millions of years a second. */
  readonly playSpeed: () => number;
  /** How far back the elevation maps reach, Ma. */
  readonly oldest: () => number;
}
