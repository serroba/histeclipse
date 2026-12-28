/** What Climate futures says at the bar's year (#2182): the evidence on the path, or in a
 * measured year the way on to the years ahead.
 */

import { FIRST_AHEAD } from '../../state/yearsAhead';
import { LAST_YEAR } from '../../time/present';
import { astronomicalYear, formatYear } from '../../time/year';
import { element } from '../../ui/dom';
import { latestLevel } from '../../data/warmingCrossings';
import type { ClimateView } from './panel';
import { damageCosts } from './damageCosts';
import { heatWork } from './heatWork';
import type { HeatWorkGlobe } from './heatWorkGlobe';
import { overshoot } from './overshoot';
import { besideThames } from './overThames';
import { placePlan } from './placePlan';
import { namesUnder, planGroup } from './planGroup';
import type { Change, ClimateShown } from './shown';
import type { PlanAsks } from './planPlay';
import { storyShelf } from './storyShelf';
import { subjectLeads, type SubjectPage } from './subjects';
import { STEPS } from './thamesModel';
import type { ThamesAsks } from './thamesGlobe';
import { thamesPlan } from './thamesPlan';
import { timeline } from './timeline';
import { timing } from './timing';
import { topicDeck } from './topicDeck';
import type { TopicId } from './topics';
import type { WarmingLevels } from '../../data/warmingLevels';

/** The one story that runs past the bar's end (#2061). */
function beyondTheBar() {
  const story = overshoot();
  return planGroup<[ClimateView]>('Too warm, then back · to 2300', [
    {
      root: story.root,
      update: (view) => {
        story.update(view.overshoot);
      },
    },
  ]);
}

/** What the rows that draw on the globe ask of it. */
export interface RowAsks {
  readonly thames: ThamesAsks;
  /** Heat and work was opened or shut; it opens and shuts with the bar's pick too (#2403). */
  readonly heat: Pick<HeatWorkGlobe, 'opened' | 'follow' | 'shown'>;
  /** London's plan followed one step at a time (#2395). */
  readonly plan: PlanAsks;
}

/** What heat does to work, at the place and across the world (#2060). */
function heatAndWork(opened: RowAsks['heat']['opened']) {
  const story = heatWork();
  const group = planGroup<[ClimateView]>('Heat and work', [
    {
      root: story.root,
      update: ({ selection, index, heatWork: file, point, picked }) => {
        const { year, scenario } = selection;
        const passed = index === null ? null : latestLevel(index, scenario, year);
        story.update({ file, year, passed, point, picked });
      },
    },
  ]);
  group.root.addEventListener('toggle', () => {
    opened(group.root.open);
  });
  return group;
}

/** One place that has planned for it, wherever the pin is (#2060). */
function oneCity(change: Change, thames: ThamesAsks, play: () => void) {
  const plan = thamesPlan(
    (year) => {
      change({ year });
    },
    thames.go,
    play,
  );
  const group = planGroup<[ClimateView]>('One city’s plan · London', [
    {
      root: plan.root,
      update: ({ selection, fields: { sea, seaFailed }, thames: file, picked, point }) => {
        const { year, scenario, compare } = selection;
        const paths = compare ? [scenario, compare] : [scenario];
        const where = { file, pin: picked ? point : null };
        plan.update({ year, paths, sea, seaFailed, where });
      },
    },
  ]);
  group.root.addEventListener('toggle', () => {
    thames.opened(group.root.open);
  });
  return group;
}

/** Why no figure is put on the harm, and what to ask of one (#2060). */
function whatItCosts() {
  const story = damageCosts();
  return planGroup<[ClimateView]>('What could it cost?', [
    {
      root: story.root,
      update: ({ selection }) => {
        story.update(selection.year);
      },
    },
  ]);
}

/** The stories told beside the place's own evidence, each in its own row. */
function stories(change: Change, asks: RowAsks) {
  return {
    work: heatAndWork(asks.heat.opened),
    city: oneCity(change, asks.thames, asks.plan.play),
    cost: whatItCosts(),
    beyond: beyondTheBar(),
  };
}

/** The stories' cards (#2394): each asks what its row answers, and opens it. */
function shelfOf({ work, city, cost, beyond }: ReturnType<typeof stories>, play: () => void) {
  const told = (name: string, asks: string, { root, show }: typeof work) => ({
    name,
    asks,
    open: show,
    row: root,
  });
  const london = {
    ...told('One city’s plan · London', 'How will one city keep the sea out?', city),
    does: `Play its ${String(STEPS.length)} steps on the estuary`,
    play,
  };
  return storyShelf(
    [
      told('Heat and work', 'How much work does the heat take?', work),
      london,
      told('What could it cost?', 'Why is there no one figure for the harm?', cost),
      told('Too warm, then back · to 2300', 'If it cools again, what comes back?', beyond),
    ],
    london,
  );
}

/** The place's rows, and what they ask for: each a change to what is shown now. */
function thePlace(
  change: Change,
  clearPlace: () => void,
  shown: () => ClimateShown | null,
  offer: HTMLElement,
) {
  return placePlan(
    (variable) => {
      change({ variable });
    },
    clearPlace,
    (year) => {
      change({ year });
    },
    () => {
      const now = shown();
      if (now?.compare) change({ scenario: now.compare, compare: now.scenario });
    },
    () => {
      change({ scenario: 'SSP1-2.6', compare: 'SSP5-8.5' });
    },
    // A path with no estimate gives way to one that has (#2393), whichever of the two it is.
    (from, to) => {
      change(shown()?.compare === from ? { compare: to } : { scenario: to });
    },
    offer,
  );
}

/**
 * When each path passes the level picked (#2403): shut under the level's map and readings until
 * it is asked for, as the year's subjects are. It was a page of its own, "When?".
 */
function crossings(change: Change, shown: () => ClimateShown | null) {
  const paths = timing((scenario) => {
    const current = shown();
    if (current?.compare === scenario) change({ scenario, compare: current.scenario });
    else change({ scenario });
  });
  return planGroup<Parameters<typeof paths.update>>('When each path passes this level', [
    {
      root: paths.root,
      update: (...given) => {
        paths.update(...given);
      },
    },
  ]);
}

/**
 * The subjects with a page of their own, each a row in its topic (#2404). The levels open on the
 * one the path has reached, for its readings and the other paths.
 */
function leadsTo(change: Change, latest: () => readonly [ClimateView, WarmingLevels] | null) {
  return subjectLeads((page) => {
    const shown = latest();
    if (page !== 'map' || shown === null) {
      change({ page });
      return;
    }
    const [{ selection }, index] = shown;
    const { scenario, year, level } = selection;
    change({ page, level: latestLevel(index, scenario, year) ?? level });
  });
}

/**
 * The year's evidence, one topic at a time (#2404): the place first, then what each of the
 * others holds. The stories keep their rows, under the shelf that leads to them.
 */
function yearPage(
  change: Change,
  clearPlace: () => void,
  asks: RowAsks,
  shown: () => ClimateShown | null,
) {
  const told = stories(change, asks);
  const { work, city, cost, beyond } = told;
  const shelf = shelfOf(told, asks.plan.play);
  const place = thePlace(change, clearPlace, shown, shelf.offer);
  const clock = timeline(change);
  const world = planGroup<Parameters<typeof clock.update>>('The world’s warming and emissions', [
    {
      root: clock.world,
      update: (...given) => {
        clock.update(...given);
      },
    },
  ]);
  let latest: readonly [ClimateView, WarmingLevels] | null = null;
  const leads = leadsTo(change, () => latest);
  const deck = topicDeck(
    {
      here: [place.root],
      heat: [...place.rows.heat, world.root, leads.map],
      water: place.rows.water,
      food: place.rows.food,
      sea: [...place.rows.sea, leads.coasts, leads.amoc],
      life: place.rows.life,
      stories: [shelf.root, work.root, city.root, cost.root, beyond.root],
    },
    () => {
      if (latest) update(...latest);
    },
  );
  const root = element('div', { class: 'climate-timeline' }, clock.paths, deck.row, ...deck.pages);
  namesUnder(root, clock.paths);
  /** A story is told on the stories' page: that page, with the story's row open at its top. */
  const tell = (story: typeof work): void => {
    deck.show('stories');
    story.show();
  };
  // The bar's pick of the hours' map opens their story, and another map shuts it (#2403).
  asks.heat.follow((on) => {
    if (on) tell(work);
    else work.root.open = false;
  });
  function update(view: ClimateView, index: WarmingLevels): void {
    latest = [view, index];
    const { selection } = view;
    const { scenario, compare, year, variable } = selection;
    const first = { ...view, year, scenario, level: latestLevel(index, scenario, year), variable };
    place.update(
      first,
      compare ? { ...first, scenario: compare, level: latestLevel(index, compare, year) } : null,
      deck.topic(),
    );
    shelf.update({ beside: besideThames(view.point), plan: view.thames.plan });
    work.update(view);
    city.update(view);
    cost.update(view);
    beyond.update(view);
    clock.pick(selection);
    world.update(index, selection, view.pathways, view.emissionsFailed, view.warming);
  }
  return {
    root,
    update,
    leads,
    topic: deck.show,
    wholePlan: (): void => {
      tell(city);
    },
  };
}

/** The panel's evidence of the bar's year, and when each path passes a level. */
export function forecasts(
  change: Change,
  clearPlace: () => void,
  asks: RowAsks,
): {
  readonly nodes: readonly HTMLElement[];
  update(view: ClimateView): void;
  /** Open London's plan in full, with its name at the top (#2395). */
  readonly wholePlan: () => void;
  /** The rows that open a subject's own page (#2404). */
  readonly leads: Readonly<Record<SubjectPage, HTMLButtonElement>>;
  /** Show a topic of the year's page. */
  readonly topic: (topic: TopicId) => void;
} {
  let current: ClimateShown | null = null;
  const year = yearPage(change, clearPlace, asks, () => current);
  const when = crossings(change, () => current);
  const missing = element('p');
  return {
    nodes: [year.root, when.root, missing],
    wholePlan: year.wholePlan,
    leads: year.leads,
    topic: year.topic,
    update(view: ClimateView) {
      const { selection, index } = view;
      current = selection;
      const { page, scenario, level } = selection;
      when.root.hidden = page !== 'map' || !index;
      year.root.hidden = page !== 'timeline' || !index;
      missing.hidden = !!index || (page !== 'timeline' && page !== 'map');
      if (!index) {
        missing.textContent = view.failed
          ? 'Could not load the crossing periods.'
          : 'Loading crossing periods…';
        return;
      }
      if (page === 'map') when.update(index, level, scenario);
      if (page === 'timeline') year.update(view, index);
    },
  };
}

/** What is said of a year no path covers, and the year the button goes on to. */
function outsideWords(year: number): { readonly said: string; readonly to: number } {
  if (year > LAST_YEAR) {
    return {
      said: `The paths end in ${String(LAST_YEAR)}, so there is no map or estimate here for ${formatYear(astronomicalYear(year))}. Go back to their last year to see how they end.`,
      to: LAST_YEAR,
    };
  }
  return {
    said: `${formatYear(astronomicalYear(year))} is behind us, and the paths begin after today. Drag or play the bar past it, or go straight there. Temperature, in Layers, shows what was measured.`,
    to: FIRST_AHEAD,
  };
}

/** In a measured year, or past the paths' end (#2061): why nothing is shown, and the way on. */
export function outsideNotice(change: Change): {
  readonly root: HTMLElement;
  update(year: number | null): void;
} {
  const said = element('p');
  const go = element('button', { type: 'button', class: 'climate-pick' });
  let to = FIRST_AHEAD;
  go.addEventListener('click', () => {
    change({ year: to });
  });
  const root = element('div', { class: 'climate-past', hidden: '' }, said, go);
  return {
    root,
    update(year: number | null) {
      root.hidden = year === null;
      if (year === null) return;
      const words = outsideWords(year);
      to = words.to;
      said.textContent = words.said;
      go.textContent = `Go to ${String(to)}`;
    },
  };
}
