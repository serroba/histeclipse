/**
 * An animal's story beside the globe: whose it is and the lineages round it (out to its
 * ancestors, in to its branches); a chart of the story over time; what the moment shown holds;
 * and the moments worth stopping at. A tap on the chart or a moment goes there.
 */

import { birdGuide } from '../birdJourney';
import type { LifeNode } from '../../data/lifeStories';
import { element } from '../../ui/dom';
import { storyChart, type StoryChart } from './chart';
import { doorRows, type DoorRow } from './doors';
import type { LifeDoors } from './lifeDoors';
import type { LifePictures, Silhouette } from './lifePictures';
import {
  branchChips,
  button,
  chapterList,
  evenSwitch,
  headingOf,
  noteOf,
  nowBox,
  quietLine,
  trailOf,
} from './panelParts';
import { livingCredit, livingSaid, type LifeLiving, type LivingShown } from './lifeLiving';
import { readingsOf, type LifeDated } from './lifeDated';
import { spreadOf, type LifeSpread } from './lifeSpread';
import { datedSection } from './datedParts';
import { namedOn, type LifeDoorReadings } from './lifeDoorReadings';
import { doorReadingsSection } from './doorReadingsParts';
import { leadPicture, pictureOf, silhouetteCredits, silhouetteLink } from './pictures';
import { markSpread, spreadSection } from './spreadParts';
import { stepAt, type Story } from './story';
import { tempoOf } from './telling';

/** A screen too narrow for the panel to stand beside the globe. */
const NARROW = '(max-width: 600px)';

export interface PanelActions {
  /** Go to a moment, and turn the globe to a place if one is given. */
  readonly goTo: (ma: number, where: { latitude: number; longitude: number } | null) => void;
  /** Tell the story of another lineage of the same group, a kind picked out in it or not. */
  readonly open: (pbdb: number, focus: number | null) => void;
  readonly play: () => void;
  /** Play in even time, or at the story's own tempo (#1648). */
  readonly even: (on: boolean) => void;
  readonly find: () => void;
  readonly close: () => void;
}

export interface LifePanel {
  readonly root: HTMLElement;
  /** Show a story at a moment (null outside deep time), or nothing. */
  render(story: Story | null, ma: number | null, playing: boolean): void;
  /** Say that the story is loading, or could not load. */
  say(message: string): void;
  /** The continents' doors have loaded: the chart is drawn again with them. */
  doors(loaded: LifeDoors): void;
  /** The animals' pictures have loaded: the story is drawn again with them. */
  pictures(loaded: LifePictures): void;
  /** What DNA says of the lineages' spread has loaded: the story is drawn again with it. */
  spread(loaded: LifeSpread): void;
  /** When DNA dates the story's group's lineages has loaded: the story is drawn again with it. */
  dated(loaded: LifeDated): void;
  /** The doors as the literature dates them have loaded: the story is drawn again with them. */
  doorReadings(loaded: LifeDoorReadings): void;
  /** Where the story's living kinds are recorded today, and the file that says so; null for none. */
  living(shown: LivingShown | null, from: LifeLiving | null): void;
}

/** The panel's elements, made once; `why` is the mark that opens where the story comes from. */
function frame(actions: PanelActions, why: HTMLElement | null) {
  const parts = {
    title: element('h2', { class: 'life-title' }),
    subtitle: element('p', { class: 'life-subtitle' }),
    emblem: element('span', { class: 'life-emblem' }),
    lead: element('div', { class: 'life-lead-slot' }),
    crumbs: element('nav', { class: 'life-crumbs', 'aria-label': 'Its ancestors' }),
    chart: element('div', { class: 'life-chart-slot' }),
    now: element('div', { class: 'life-now', 'aria-live': 'polite' }),
    living: element('p', { class: 'life-note life-living' }),
    chapters: element('ol', { class: 'life-chapters' }),
    spread: element('div', { class: 'life-spread' }),
    doorsTold: element('div', { class: 'life-doors-told' }),
    within: element('div', { class: 'life-branches' }),
    note: element('p', { class: 'life-note' }),
    credits: element('div', { class: 'life-credits-slot' }),
    play: button('life-play', 'Play its story', actions.play),
    even: evenSwitch(actions.even),
  };
  const body = element(
    'div',
    { class: 'life-body' },
    parts.lead,
    parts.crumbs,
    element(
      'div',
      { class: 'life-actions' },
      parts.play,
      parts.even,
      button('life-other', 'Another animal', actions.find),
    ),
    parts.chart,
    parts.now,
    parts.living,
    element('h3', {}, 'Moments'),
    parts.chapters,
    parts.spread,
    parts.doorsTold,
    element('h3', {}, 'Further in'),
    parts.within,
    parts.note,
    ...(why === null ? [] : [element('p', { class: 'life-why' }, why)]),
    parts.credits,
  );
  /** Fold the panel to its heading, or open it: on a phone it opens folded, clear of the globe. */
  const setFolded = (folded: boolean): void => {
    root.classList.toggle('is-folded', folded);
    fold.textContent = folded ? '+' : '–';
    fold.setAttribute('aria-label', folded ? 'Show the story' : 'Fold the story');
  };
  const fold = button('life-fold', '–', () => {
    setFolded(!root.classList.contains('is-folded'));
  });
  fold.setAttribute('aria-label', 'Fold the story');
  // Folded, the way to play stays in reach.
  const playFolded = button('life-play-folded', '▶', actions.play);
  playFolded.setAttribute('aria-label', 'Play its story');
  const close = button('life-close', '×', actions.close);
  close.setAttribute('aria-label', 'Close the story');
  const guide = element('div', { class: 'life-guide' });
  const root = element(
    'aside',
    { class: 'life-panel', 'aria-label': 'An animal’s story', 'data-testid': 'life-panel' },
    element(
      'header',
      { class: 'life-header' },
      parts.emblem,
      element('div', { class: 'life-heading' }, parts.title, parts.subtitle),
      playFolded,
      fold,
      close,
    ),
    guide,
    body,
  );
  root.hidden = true;
  new ResizeObserver(() => {
    storyRoom(root);
  }).observe(root);
  return { ...parts, guide, playFolded, body, root, setFolded };
}

/**
 * Where a folded story ends, for the zoom rail beside it to start below it on a phone, where the
 * heading spans the screen (#1614): `--story-bottom`, 0 when open (a sheet over all) or gone.
 */
function storyRoom(root: HTMLElement): void {
  const folded = root.hidden !== true && root.classList.contains('is-folded');
  const bottom = folded ? root.getBoundingClientRect().bottom : 0;
  document.documentElement.style.setProperty('--story-bottom', `${String(bottom)}px`);
}

/** What the story's parts are drawn with, and what drawing them leaves to keep. */
interface Seen {
  readonly pictures: LifePictures | null;
  readonly doors: LifeDoors | null;
  readonly spread: LifeSpread | null;
  readonly dated: LifeDated | null;
  readonly doorReadings: LifeDoorReadings | null;
}
interface Drawn {
  readonly chart: StoryChart;
  readonly doorRows: readonly DoorRow[];
  /** The silhouettes shown with the story, for the credits. */
  readonly silhouettes: Silhouette[];
}

/** The named doors on the story's chart, once both the doors and their readings have come. */
function namedOf(seen: Seen, rows: readonly DoorRow[]): ReturnType<typeof namedOn> {
  return seen.doors === null || seen.doorReadings === null
    ? []
    : namedOn(seen.doorReadings, seen.doors, rows);
}

/** What DNA says of the story's lineage, and the doors on its chart as the literature dates them. */
function drawTold(
  made: ReturnType<typeof frame>,
  story: Story,
  seen: Seen,
  named: ReturnType<typeof namedOn>,
  goTo: PanelActions['goTo'],
): void {
  const dating = story.focus ?? story.clade;
  const lineage =
    seen.spread === null ? null : spreadOf(seen.spread, story.data.id, story.data, story.clade);
  const readings = seen.dated === null ? [] : readingsOf(seen.dated, story.data, dating);
  made.spread.replaceChildren(
    ...datedSection(story, dating, readings, goTo),
    ...(lineage === null ? [] : spreadSection(lineage, goTo)),
  );
  made.doorsTold.replaceChildren(
    ...(seen.doors === null ? [] : doorReadingsSection(named, seen.doors, goTo)),
  );
}

/** The parts that change only with the story: drawn once for each. */
function drawStory(
  made: ReturnType<typeof frame>,
  story: Story,
  seen: Seen,
  actions: PanelActions,
): Drawn {
  const { clade, focus } = story;
  const silhouettes: Silhouette[] = [];
  const subject = (focus ?? clade).name;
  made.guide.replaceChildren(...birdGuide(subject));
  const own =
    pictureOf(seen.pictures, subject)?.silhouette ??
    pictureOf(seen.pictures, clade.name)?.silhouette ??
    null;
  made.emblem.replaceChildren(...(own === null ? [] : [silhouetteLink(own, 44)]));
  if (own !== null) silhouettes.push(own);
  const picture = leadPicture(seen.pictures, subject) ?? leadPicture(seen.pictures, clade.name);
  made.lead.replaceChildren(...(picture === null ? [] : [picture]));
  const heading = headingOf(story);
  made.title.textContent = heading.title;
  made.subtitle.textContent = heading.subtitle;
  made.crumbs.replaceChildren(
    ...trailOf(story, (node: LifeNode) => {
      actions.open(node.pbdb, focus?.pbdb ?? null);
    }),
  );
  const rows = seen.doors === null ? [] : doorRows(story, seen.doors);
  const named = namedOf(seen, rows);
  const chart = storyChart(
    story,
    rows,
    (ma) => {
      actions.goTo(ma, null);
    },
    new Map(named.map(({ door, row }) => [row, door])),
    tempoOf(story),
  );
  made.chart.replaceChildren(chart.root);
  made.chapters.replaceChildren(...chapterList(story, actions.goTo));
  drawTold(made, story, seen, named, actions.goTo);
  const openBranch = (node: Story['clade']): void => {
    actions.open(node.pbdb, null);
  };
  made.within.replaceChildren(...branchChips(story, seen.pictures, openBranch, silhouettes));
  made.note.replaceChildren(...noteOf(story));
  return { chart, doorRows: rows, silhouettes };
}

/** Mark each of the story's moments as past, now or to come at a step. */
function markChapters(chapters: HTMLElement, step: number): void {
  for (const item of chapters.children) {
    const ma = Number(item.getAttribute('data-ma'));
    item.classList.toggle('is-past', ma > step);
    item.classList.toggle('is-now', ma === step);
  }
}

/** At today: what is shaded on the globe, and whose records they are; nothing at other times. */
function credited(credit: ReturnType<typeof livingCredit>): (Node | string)[] {
  return [
    element('a', { href: credit.href, target: '_blank', rel: 'noopener' }, credit.label),
    credit.after,
  ];
}

function sayLiving(
  note: HTMLElement,
  living: { readonly shown: LivingShown; readonly from: LifeLiving } | null,
  told: Story,
): void {
  note.hidden = living === null;
  note.replaceChildren(
    ...(living === null
      ? []
      : [livingSaid(living.shown, told.focus !== null), ...credited(livingCredit(living.from))]),
  );
}

/** What a moment shows besides the story: the living records at today, and their credits. */
interface Moment {
  readonly pictures: LifePictures | null;
  readonly living: { readonly shown: LivingShown; readonly from: LifeLiving } | null;
}

function showCredits(
  made: ReturnType<typeof frame>,
  silhouettes: readonly Silhouette[],
  ofMoment: readonly Silhouette[],
): void {
  const list = silhouetteCredits([...silhouettes, ...ofMoment]);
  if (list !== null) list.open = made.credits.querySelector('details')?.open === true;
  made.credits.replaceChildren(...(list === null ? [] : [list]));
}

/** The parts that change with the moment. */
function drawMoment(
  made: ReturnType<typeof frame>,
  told: Story,
  drawn: Drawn,
  ma: number | null,
  { pictures, living }: Moment,
): void {
  const ofMoment: Silhouette[] = [];
  if (ma === null) {
    drawn.chart.mark(-1);
    made.now.replaceChildren(
      element('p', {}, 'Play its story, or tap the chart or a moment to go to its time.'),
    );
  } else {
    const step = stepAt(told, ma);
    drawn.chart.mark(told.steps.findIndex((each) => each.ma === step));
    made.now.replaceChildren(
      ...quietLine(told, ma, made.even),
      ...nowBox(told, step, ma, { pictures, doors: drawn.doorRows, shown: ofMoment }),
    );
    markChapters(made.chapters, step);
  }
  markSpread(made.spread, ma, told.data.stepMa);
  markSpread(made.doorsTold, ma, told.data.stepMa);
  sayLiving(made.living, ma !== null && stepAt(told, ma) === 0 ? living : null, told);
  showCredits(made, drawn.silhouettes, ofMoment);
}

export function createLifePanel(actions: PanelActions, why: HTMLElement | null = null): LifePanel {
  const made = frame(actions, why);
  /** The story drawn, with what drawing it left; null when it must be drawn again. */
  let kept: { readonly story: Story; readonly drawn: Drawn } | null = null;
  /** Whether a story was shown at the last render: a first showing may start folded. */
  let telling = false;
  let pictures: LifePictures | null = null;
  let doors: LifeDoors | null = null;
  let spread: LifeSpread | null = null;
  let dated: LifeDated | null = null;
  let doorReadings: LifeDoorReadings | null = null;
  let living: { readonly shown: LivingShown; readonly from: LifeLiving } | null = null;

  return {
    root: made.root,
    doors(loaded) {
      if (loaded !== doors) kept = null;
      doors = loaded;
    },
    pictures(loaded) {
      if (loaded !== pictures) kept = null;
      pictures = loaded;
    },
    spread(loaded) {
      [kept, spread] = [loaded === spread ? kept : null, loaded];
    },
    dated(loaded) {
      [kept, dated] = [loaded === dated ? kept : null, loaded];
    },
    doorReadings(loaded) {
      [kept, doorReadings] = [loaded === doorReadings ? kept : null, loaded];
    },
    living(shown, from) {
      living = shown === null || from === null ? null : { shown, from };
    },
    say(message) {
      kept = null;
      made.root.hidden = false;
      made.title.textContent = message;
      made.subtitle.textContent = '';
      made.guide.replaceChildren();
      made.body.hidden = true;
    },
    render(told, ma, playing) {
      // Newly told on a narrow screen, it starts folded: the globe is the story.
      if (told !== null && !telling) made.setFolded(matchMedia(NARROW).matches);
      telling = told !== null;
      made.root.hidden = told === null;
      if (told === null) {
        kept = null;
        return;
      }
      made.body.hidden = false;
      if (kept?.story !== told) {
        kept = {
          story: told,
          drawn: drawStory(made, told, { pictures, doors, spread, dated, doorReadings }, actions),
        };
      }
      made.play.textContent = playing ? 'Play from the start' : 'Play its story';
      // Folded, it says the same, by a sign: never ▶ beside the time bar's ❚❚ (#1613).
      made.playFolded.textContent = playing ? '↺' : '▶';
      made.playFolded.setAttribute('aria-label', made.play.textContent);
      drawMoment(made, told, kept.drawn, ma, { pictures, living });
    },
  };
}
