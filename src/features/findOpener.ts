/**
 * Opening one of a story's finds: the flight to where and when it lay, its card with what leads on
 * from it, told of in the corner of the view, and the one told of kept true to the moment shown.
 */

import { pointThen } from '../data/placesThen';
import { siteOf, type FindMark, type StoryFinds, type StoryFindSite } from '../data/storyFinds';
import type { Layer } from '../layers/layers';
import type { DeepScale } from '../state/viewState';
import type { MarkerCardContent } from '../ui/markerCard';
import { birdGuide } from './birdJourney';
import type { FeatureContext } from './feature';
import { branchQuestion, unfoldQuestion } from './findBranches';
import { findQuestions } from './findCrossings';
import { withFigure, type FindFigure, type StoryFigures } from './findFigures';
import type { FindView } from './findsTold';
import type { FindStoryParts } from './findStory';
import { visitLife } from './lifeJourney';
import { withRainforest } from './mcGrathsFlat';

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
 * `explorer`: in the fossil explorer, which has a reader of its own.
 */
export type Way = 'near' | 'any' | 'back' | 'explorer';

export function openPick(key: string, open: (id: string, way?: Way) => boolean): boolean {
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
interface FindOpener {
  /** `own` is false for a find that waited for its story to load: the reader's step was before. */
  readonly open: (id: string, way: Way, own: boolean) => boolean;
  /** As the clock moves: a find far from the moment shown is no longer told of. */
  readonly keep: () => void;
}

export function findOpener<Find, Id extends string>(
  context: FeatureContext<'cards' | 'deepTime'>,
  parts: FindStoryParts<Find, Id>,
  read: () => StoryNow<Find>,
): FindOpener {
  const { cards } = context;
  const { finds, atlas } = cards;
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
    open(id, way, own) {
      const { data, ma } = read();
      const near = way === 'near' || way === 'explorer';
      if (data === null || (near && ma === null)) return false;
      const site = siteOf(data, id, near ? (ma ?? undefined) : undefined);
      if (site === undefined) return false;
      if (way !== 'explorer') {
        const view = viewOf(data, site, ma, parts.scales);
        // Back shows the view as it was left.
        if (way !== 'back' || view.ma !== ma) finds.go(view, own && way !== 'back');
      }
      const card = cardAt(id, site);
      if (!card) return false;
      visitLife(card.title, parts.layer + ':' + id);
      if (way === 'explorer') {
        cards.show(card);
        return true;
      }
      said = leadsTo(card);
      atlas?.select(parts.layer + ':' + id);
      finds.tell(parts.layer + ':' + id, card);
      return true;
    },
    keep() {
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
