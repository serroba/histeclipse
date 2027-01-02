import { birdGuide } from './birdJourney';
import { withRainforest } from './mcGrathsFlat';
import { visitLife } from './lifeJourney';
/**
 * The body every deep-time story of finds shares (#1575, #1599, #1602, #1728, #1753, #1757,
 * #1759, #1763, #1765, #1767, #1770, #1772, #1781, #1786): the feathered animals', the
 * flowering plants', the trees', the four-limbed animals', those that went back to the sea, the
 * first animals', the road to mammals', flight's, first life's, the dinosaurs', the reef
 * builders', the horses', the grasslands' and the apes' before Homo. Each story's front
 * loads it with its own parts: its finds' places loaded once and marked near when each lived where
 * the plates had them, a find's card when tapped (or once its mark is drawn, if named before),
 * play easing near each find, and its figure in deep time's bar, whose dots open their finds'
 * cards.
 *
 * A comparison uses the shared chart slot for aligned tracks. Outside comparison mode the
 * last story layer supplies its own figure.
 */

import { branchQuestion, unfoldQuestion } from './findBranches';
import { findQuestions } from './findCrossings';
import type { FindView } from './findsTold';
import type { FindMark, StoryFinds } from '../data/storyFinds';
import {
  findAges,
  findMoments,
  loadStoryFinds,
  siteOf,
  type StoryFindSite,
  type StoryFindsSchema,
} from '../data/storyFinds';
import { pointThen } from '../data/placesThen';
import type { LayerFactory } from '../globe/layerHost';
import type { Layer } from '../layers/layers';
import { STORIES } from '../state/layerCatalog';
import { loadOnce } from '../state/loadOnce';
import type { DeepScale, ViewState } from '../state/viewState';
import type { MarkerCardContent } from '../ui/markerCard';
import type { StoryFigure } from '../ui/storyFigure';
import type { FeatureContext, FeatureInstance } from './feature';
import { withFigure, type FindFigure, type StoryFigures } from './findFigures';

/** The layers whose figures share deep time's chart slot: every story's. */
const FIGURE_LAYERS: readonly Layer[] = STORIES.map((story) => story.id);

/** Whether `layer`'s figure is the one shown: on, and the last of those with figures on. */
function ownsFigure(state: ViewState, layer: Layer): boolean {
  return [...state.layers].filter((each) => FIGURE_LAYERS.includes(each)).at(-1) === layer;
}

/**
 * Whether a story's layer draws: on, on the globe, in deep time on the plates' span, or on the
 * spans its finds reach (`scales`): the first animals', older than the elevation maps, on all of
 * Earth's history too.
 */
export function findStoryOn(
  state: ViewState,
  layer: Layer,
  scales: readonly DeepScale[] = ['all'],
): boolean {
  return (
    state.layers.has(layer) &&
    state.mode === 'globe' &&
    state.ma !== null &&
    scales.includes(state.deepScale)
  );
}

/** A story's own parts. */
export interface FindStoryParts<Find, Id extends string> {
  readonly layer: Layer;
  /** Its pictures: one for every find, or why it has none (#1689); the kit puts them on the cards. */
  readonly figures: StoryFigures<Id>;
  /** Its places' file, under `data/`. */
  readonly file: string;
  /** Its file's contract, if not every story's: the trees' reach further back. */
  readonly schema?: typeof StoryFindsSchema;
  /** The spans it draws on, if not the plates' alone: as its view's own `…On` says. */
  readonly scales?: readonly DeepScale[];
  /** What is loading, for the notices: "the feathered finds’ places". */
  readonly what: string;
  readonly loading: string;
  readonly failed: string;
  readonly marksLayer: LayerFactory<readonly FindMark<Find>[] | null>;
  /** The finds marked at a moment. */
  marks(data: StoryFinds, ma: number): FindMark<Find>[];
  /** What the story says of them, in its figure. */
  said(marks: readonly FindMark<Find>[]): string;
  /** A find's id. */
  idOf(find: Find): string;
  /** A marked find's card. */
  card(mark: FindMark<Find>): MarkerCardContent;
  /** A find's card by its id, if it lived near `ma`; any age without. */
  cardOf(data: StoryFinds, id: string, ma?: number): MarkerCardContent | null;
  /** Its figure, made the first time it shows; `open` opens a find's card by its id. */
  figure(open: (id: string) => void): StoryFigure;
}

/** A find's picture by its id, if the story has one by that id. */
function figureOf<Id extends string>(
  figures: StoryFigures<Id>,
  id: string,
): FindFigure | undefined {
  const all: Readonly<Record<string, FindFigure>> = figures;
  return Object.hasOwn(all, id) ? all[id] : undefined;
}

/** A find's card with its picture, by the find's id: every card the story opens has it. */
function picturing<Id extends string>(
  figures: StoryFigures<Id>,
  base: string,
): (card: MarkerCardContent, id: string) => MarkerCardContent {
  return (card, id) => withFigure(card, figureOf(figures, id), base);
}

function withQuestions(
  card: MarkerCardContent,
  layer: Layer,
  id: string,
  ma: number | null,
  { cards, base }: FeatureContext<'cards' | 'deepTime'>,
  data: StoryFinds | null,
): MarkerCardContent {
  const { finds, unfold } = cards;
  const questions = [
    ...(cards.cross ? findQuestions(layer, id, ma, cards.cross) : []),
    ...(unfold && data && ma !== null
      ? unfoldQuestion(layer, id, ma, data, (group, genus, where) => {
          // The tree stands where the find was told of.
          finds.leave();
          unfold(group, genus, where);
        })
      : []),
    ...(cards.branch && ma !== null && ma <= 540 ? branchQuestion(layer, id, cards.branch) : []),
  ];
  const result =
    questions.length === 0 ? card : { ...card, related: [...(card.related ?? []), ...questions] };
  return withRainforest(result, layer + ':' + id, base, (next) => {
    finds.tell(layer + ':' + id, next);
  });
}

/**
 * How a find is opened. `near`: its mark, or a link that names it: only near the moment shown.
 * `any`: from the chart, whatever the moment. `back`: as its view was left, or a journey's stop.
 */
type Way = 'near' | 'any' | 'back';

function openPick(key: string, open: (id: string, way?: Way) => boolean): boolean {
  return key.startsWith('chart:') ? open(key.slice(6), 'back') : open(key);
}

/** Where and when a find is gone to: at the moment shown if it lived near it, else at its own. */
function viewOf(
  data: StoryFinds,
  site: StoryFindSite,
  now: number | null,
  scales: readonly DeepScale[] = ['all'],
): FindView {
  const ma = now !== null && Math.abs(site.ma - now) <= data.aroundMa ? now : site.ma;
  return {
    ma,
    // The plates' span ends at 540 Ma, all of Earth's history does not.
    scales: scales.filter((scale) => scale === 'eons' || ma <= 540),
    point: pointThen(site.then, data, ma),
  };
}

/** What a story shows now, for its finds to be told of. */
interface StoryNow<Find> {
  readonly data: StoryFinds | null;
  readonly ma: number | null;
  readonly marks: readonly FindMark<Find>[];
}

/** Opens a story's finds, and keeps the one told of true to the moment shown. */
function findOpener<Find, Id extends string>(
  context: FeatureContext<'cards' | 'deepTime'>,
  parts: FindStoryParts<Find, Id>,
  read: () => StoryNow<Find>,
) {
  const { finds, atlas } = context.cards;
  const pictured = picturing(parts.figures, context.base);
  /** What the one told of leads to, and when: said again once that changes. */
  let said = '';

  function cardAt(id: string, site: StoryFindSite): MarkerCardContent | null {
    const { data, ma, marks } = read();
    const mark = marks.find((each) => parts.idOf(each.find) === id);
    const card = mark ? parts.card(mark) : data && parts.cardOf(data, id);
    if (!card) return null;
    const find = {
      ...pictured(card, id),
      fossilAge: String(site.ma) + ' Ma',
      guide: birdGuide(parts.layer + ':' + id),
    };
    return withQuestions(find, parts.layer, id, ma, context, data);
  }

  function leadsTo(card: MarkerCardContent): string {
    return JSON.stringify(card.related?.map(({ label, explain }) => [label, explain]));
  }

  return {
    /** `own` is false for a find that waited for its story to load: the reader's step was before. */
    open(id: string, way: Way, own: boolean): boolean {
      const { data, ma } = read();
      if (data === null || (way === 'near' && ma === null)) return false;
      const site = siteOf(data, id, way === 'near' ? (ma ?? undefined) : undefined);
      if (site === undefined) return false;
      const view = viewOf(data, site, ma, parts.scales);
      // Back shows the view as it was left.
      if (way !== 'back' || view.ma !== ma) finds.go(view, own && way !== 'back');
      const card = cardAt(id, site);
      if (!card) return false;
      said = leadsTo(card);
      visitLife(card.title, parts.layer + ':' + id);
      atlas?.select(parts.layer + ':' + id);
      finds.tell(parts.layer + ':' + id, card);
      return true;
    },
    /** As the clock moves: a find far from the moment shown is no longer told of. */
    keep(): void {
      const told = finds.told();
      if (told?.startsWith(parts.layer + ':') !== true) return;
      const { data, ma } = read();
      if (ma === null) {
        finds.leave();
        return;
      }
      if (data === null) return;
      const id = told.slice(parts.layer.length + 1);
      const site = siteOf(data, id, ma);
      const card = site && cardAt(id, site);
      if (!card) finds.leave();
      else if (said !== '' && said !== leadsTo(card)) {
        said = leadsTo(card);
        finds.tell(told, card);
      }
    },
  };
}

function mapMarks<Find, Id extends string>(
  parts: FindStoryParts<Find, Id>,
  marks: readonly FindMark<Find>[],
  openCard: (id: string) => boolean,
) {
  return marks.map((mark) => {
    const id = parts.idOf(mark.find);
    return {
      id: parts.layer + ':' + id,
      name: parts.card(mark).title,
      detail:
        mark.site.name +
        ' · ' +
        String(mark.site.ma) +
        ' Ma' +
        (parts.layer === 'firstLife' ? ' · modern location' : ' · reconstructed'),
      point: mark.point,
      inspect() {
        openCard(id);
      },
    };
  });
}

function loadStory<Find, Id extends string>(
  context: FeatureContext<'cards' | 'deepTime'>,
  parts: FindStoryParts<Find, Id>,
) {
  return loadOnce<StoryFinds>({
    fetch: () =>
      loadStoryFinds(`${context.base}data/${parts.file}`, context.fetchJson, parts.schema),
    what: parts.what,
    context,
  });
}
function reportRecords<Find, Id extends string>(
  context: FeatureContext<'cards' | 'deepTime'>,
  parts: FindStoryParts<Find, Id>,
  data: StoryFinds,
  openCard: (id: string, way: Way) => boolean,
): void {
  context.deepTime.reportStory?.(
    parts.layer,
    data.sites.map(({ id, ma, name }) => ({
      id,
      ma,
      place: name,
      get title() {
        return parts.cardOf(data, id)?.title ?? name;
      },
      inspect() {
        openCard(id, 'any');
      },
    })),
  );
}
function loadingMessage<Find, Id extends string>(
  context: FeatureContext<'cards' | 'deepTime'>,
  parts: FindStoryParts<Find, Id>,
  failed: boolean,
): string {
  if (failed) {
    context.deepTime.reportStory?.(parts.layer, null);
    const notice = document.querySelector(`.journey-loading[data-layer="${parts.layer}"]`);
    if (notice && notice.textContent !== parts.failed) notice.textContent = parts.failed;
  }
  return failed ? parts.failed : parts.loading;
}

export function mountFindStory<Find, Id extends string>(
  context: FeatureContext<'cards' | 'deepTime'>,
  parts: FindStoryParts<Find, Id>,
): FeatureInstance {
  const onGlobe = context.globe.addLayer(parts.marksLayer);
  const load = loadStory(context, parts);
  let loadOn = false;
  let said: string | null = null;
  let marks: readonly FindMark<Find>[] = [];
  // A find a link or search opened before its mark was drawn: its card opens once it is.
  let pending: string | null = null;
  let figure: StoryFigure | null = null;
  let ages: ReadonlyMap<string, number> = new Map();
  let agesOf: StoryFinds | null = null;
  // The moment last shown: a find named near it opens even unmarked.
  let shownMa: number | null = null;

  const opener = findOpener(context, parts, () => ({ data: load.value(), ma: shownMa, marks }));
  const openCard = (id: string, way: Way = 'near'): boolean => opener.open(id, way, true);

  return {
    show(state) {
      const on = findStoryOn(state, parts.layer, parts.scales);
      loadOn = on;
      if (!on || state.ma === null) {
        pending = null;
        said = null;
        shownMa = null;
        marks = [];
        context.cards.atlas?.offer(parts.layer, null);
        onGlobe.update(null);
        figure?.update(null);
        opener.keep();
        return;
      }
      const data = load.value();
      figure ??= parts.figure((id) => openCard(id, 'any'));
      if (data !== null && data !== agesOf) {
        agesOf = data;
        ages = findAges(data);
        reportRecords(context, parts, data, openCard);
      }
      if (data === null) {
        load.want();
        said = loadingMessage(context, parts, load.status() === 'failed');
        figure.update(ownsFigure(state, parts.layer) ? { ma: state.ma, ages, said } : null);
        return;
      }
      marks = parts.marks(data, state.ma);
      shownMa = state.ma;
      onGlobe.update(marks);
      context.cards.atlas?.offer(parts.layer, () => mapMarks(parts, marks, openCard));
      said = parts.said(marks);
      figure.update(ownsFigure(state, parts.layer) ? { ma: state.ma, ages, said } : null);
      opener.keep();
      const waited = (id: string, way: Way = 'near'): boolean => opener.open(id, way, false);
      if (pending !== null && openPick(pending, waited)) pending = null;
    },
    pick(id) {
      pending = openPick(id, openCard) ? null : id;
    },
    unpick() {
      pending = null;
    },
    said: () => said,
    load: () => load.report(loadOn),
    // Play eases near each find while the layer is on, once their ages are in.
    finds: (state) => {
      const data = load.value();
      return state.layers.has(parts.layer) && data !== null ? findMoments(data) : [];
    },
  };
}
