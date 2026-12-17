/**
 * An animal's story, as a part of the page (#443): find an animal by the name a reader knows,
 * and its lineage's finds are told as a story on the globe. Deep time opens at its oldest finds
 * with the globe coloured by temperature, and plays to today: dots where its kinds were found
 * as the continents moved, each kind's picture round the globe, and beside it a chart of where,
 * how warm and how many, with the doors between the continents and the moments worth stopping
 * at. A tap on a dot opens its site's card.
 */

import type { GeoPoint } from '../../core/geo';
import type { Globe } from '../../globe/globe';
import type { Layer } from '../../layers/layers';
import type { Watch } from '../../state/redraws';
import { storyBegins } from '../../state/stories';
import { layerTurned, type DeepScale, type LifeStory, type ViewState } from '../../state/viewState';
import type { StorySpeed } from '../../deepTime/playSpeed';
import { createComparison, beginComparison } from './comparison';
import type { FinderStory, TimelineRecord } from '../feature';
import type { MountedPart, PartContext } from '../part';
import { createLifeCard, type LifeCard } from './card';
import { withDoors } from './doors';
import { livingOf, type LifeLiving, type LivingShown } from './lifeLiving';
import { routesAt, spreadOf } from './lifeSpread';
import { createLifeFiles, type LifeFiles } from './files';
import { createLifeFinder, type LifeFinder } from './finder';
import { marksAt, type Mark } from './marks';
import { lifeMarksLayer, type LifeMarks } from './marksLayer';
import { kinSilhouette } from './pictures';
import { storyFor } from './names';
import { pickedLife } from './pick';
import { createLifePanel, type LifePanel, type PanelActions } from './panel';
import { stepAt, storyOf, type Story } from './story';
import { createTelling, type Telling } from './telling';
import './life.css';

/** What the story asks of the rest of the page. */
export interface LifeContext extends PartContext {
  readonly globe: Pick<Globe, 'addLayer' | 'flyTo'>;
  /** Deep time, as its part offers it: go to a moment on a span, play from one, whether it plays. */
  readonly deepTime: {
    readonly chartSlot?: HTMLElement;
    readonly enterDeepTime: (ma: number, deepScale?: DeepScale) => void;
    readonly playFrom: (ma: number, deepScale: DeepScale, speed: StorySpeed) => void;
    readonly playing: () => boolean;
    readonly stopPlay: () => void;
    /**
     * A step in the link's history: a story begun is one Back undoes (#1634). `joined`: the steps
     * made now share the entry the last one added, as an animal's story entering deep time once
     * its lineage's file has come.
     */
    readonly step: (joined?: boolean) => void;
  };
  /** Stories the finder offers above the animals (#1575), each a layer played through deep time. */
  readonly stories?: readonly FinderStory[];
}

export interface LifePart extends MountedPart {
  readonly reportStory: (layer: Layer, records: readonly TimelineRecord[] | null) => void;
  readonly button: HTMLElement;
  /** A pick from an opened anchor: a search's animal tells its story (#1436). */
  readonly pick: (key: string) => void;
  /** The layers the finder's stories are told through, which end as another story begins. */
  readonly storyLayers: readonly Layer[];
}

const WATCHES: Watch = ({ life, ma, comparison, layers, deepWindow, deepScale, mode }) =>
  comparison ? [life, ma, comparison, layers, deepWindow, deepScale, mode] : [life, ma];

/** What the part's views share: the page, the files, the telling, and the mark picked. */
interface Hub {
  readonly context: LifeContext;
  readonly files: LifeFiles;
  readonly telling: Telling;
  /** The mark whose card is open. */
  picked: Mark | null;
  /** Whether the story turned the temperature on, to turn it off again when it ends (#1612). */
  warmed: boolean;
  /** Whether stories play in even time rather than at their own tempo (#1648). */
  even: boolean;
  /** Where a story's living kinds are recorded today, once that has loaded; the same for the same story. */
  readonly living: (story: Story) => LivingShown | null;
  /** The story the view asks for now, once its group's file has loaded. */
  readonly story: () => Story | null | 'loading' | 'failed';
  /** Tell a lineage's story from its start. */
  readonly tell: (life: LifeStory) => void;
  /** The view as the story ends: no story, and the temperature off if the story turned it on. */
  readonly ended: (state: ViewState) => ViewState;
  /** Go to a moment, the globe turned to a place if one is given. */
  readonly goTo: (ma: number, where: GeoPoint | null) => void;
  /** Show what the view asks for again. */
  readonly again: () => void;
}

function tellingOf(
  { store, globe, deepTime }: LifeContext,
  warmed: () => void,
  even: () => boolean,
): Telling {
  return createTelling({
    enter: (ma) => {
      deepTime.enterDeepTime(ma, 'all');
    },
    play: (ma, speed) => {
      deepTime.playFrom(ma, 'all', speed);
    },
    playing: () => deepTime.playing(),
    even,
    flyTo: (where) => {
      globe.flyTo(where);
    },
    warmth: () => {
      if (!store.get().layers.has('temperature')) warmed();
      store.set((state) => layerTurned(state, 'temperature', true));
    },
    now: () => ({ ma: store.get().ma, pbdb: store.get().life?.pbdb ?? null }),
    after: (run, ms) => {
      setTimeout(run, ms);
    },
  });
}

/** Keeps the story a view asks for until it asks for another, or its doors arrive. */
function storyKeeper(files: LifeFiles): (life: LifeStory) => Story | null | 'loading' | 'failed' {
  let kept: { readonly key: string; readonly story: Story | null } | null = null;
  return (life) => {
    const data = files.group(life.group);
    if (typeof data === 'string') return data;
    const doors = files.doors();
    const key = [life.group, life.pbdb, life.focus, doors !== null].join(':');
    if (kept?.key !== key) {
      const story = storyOf(data, life.pbdb, life.focus);
      kept = { key, story: story === null || doors === null ? story : withDoors(story, doors) };
    }
    return kept.story;
  };
}

/** Keeps where a story's living kinds are recorded until another story is asked of, or the file comes. */
function livingKeeper(files: LifeFiles): (story: Story) => LivingShown | null {
  let kept: {
    readonly story: Story;
    readonly data: LifeLiving | null;
    readonly shown: LivingShown | null;
  } | null = null;
  return (story) => {
    const data = files.living(story.data.id);
    if (kept?.story !== story || kept.data !== data) {
      kept = { story, data, shown: data === null ? null : livingOf(data, story) };
    }
    return kept.shown;
  };
}

function hubOf(context: LifeContext, again: () => void): Hub {
  const { store, globe, deepTime } = context;
  const files = createLifeFiles({ ...context, arrived: again });
  const keeper = storyKeeper(files);
  const storyLayers = (context.stories ?? []).map((story) => story.layer);
  const telling = tellingOf(
    context,
    () => {
      hub.warmed = true;
    },
    () => hub.even,
  );
  const hub: Hub = {
    context,
    files,
    telling,
    picked: null,
    warmed: false,
    even: false,
    again,
    living: livingKeeper(files),
    story() {
      const { life } = store.get();
      return life === null ? null : keeper(life);
    },
    tell(life) {
      hub.picked = null;
      // A story begun is a step Back undoes, as an Explore destination is (#1634); entering deep
      // time at its start, once its file has come, joins that step rather than adding another.
      deepTime.step();
      store.set((state) => ({ ...storyBegins(state, 'life', storyLayers), life }));
      void files.load(life.group).then((data) => {
        const story = storyOf(data, life.pbdb, life.focus);
        if (story !== null) {
          if (store.get().life === life) deepTime.step(true);
          telling.begin(story);
          return;
        }
        context.notify('That lineage has no placed finds to tell a story from.');
        store.set((state) => ({ ...state, life: null }));
      });
    },
    ended(state) {
      const warm = hub.warmed;
      hub.warmed = false;
      const told = { ...state, life: null };
      return warm ? layerTurned(told, 'temperature', false) : told;
    },
    goTo(ma, where) {
      hub.picked = null;
      deepTime.enterDeepTime(ma, 'all');
      if (where !== null) globe.flyTo(where);
      again();
    },
  };
  return hub;
}

function panelOf(hub: Hub, find: () => void): LifePanel {
  const { store } = hub.context;
  const actions: PanelActions = {
    goTo: hub.goTo,
    open(pbdb, focus) {
      const { life } = store.get();
      if (life !== null) hub.tell({ group: life.group, pbdb, focus });
    },
    play() {
      const story = hub.story();
      if (story !== null && typeof story !== 'string') hub.telling.play(story);
    },
    even(on) {
      hub.even = on;
      const story = hub.story();
      if (story !== null && typeof story !== 'string') hub.telling.repace(story);
    },
    find,
    // The story ends: its playing, and the temperature it turned on (#1612).
    close() {
      hub.context.deepTime.stopPlay();
      store.set(hub.ended);
    },
  };
  return createLifePanel(actions, hub.context.why('life', 'An animal’s story'));
}

function cardOf(hub: Hub): LifeCard {
  return createLifeCard({
    tell(node) {
      const { life } = hub.context.store.get();
      const data = life === null ? 'loading' : hub.files.group(life.group);
      if (life !== null && typeof data !== 'string') {
        hub.tell({ group: life.group, ...storyFor(data, node) });
      }
    },
    goTo: hub.goTo,
    close() {
      hub.picked = null;
      hub.again();
    },
  });
}

function finderOf(hub: Hub): LifeFinder {
  const { store, deepTime, stories = [] } = hub.context;
  return createLifeFinder(
    hub.files.all,
    (found, data) => {
      hub.tell({ group: found.group, ...storyFor(data, found.node) });
    },
    hub.files.pictures,
    {
      list: stories,
      compare(preset) {
        hub.picked = null;
        beginComparison(hub.context, hub.ended, preset);
      },
      openTree(view) {
        deepTime.step();
        const lineages = { depth: true, group: 'dinosaurs', pick: 38613, at: 70.5 } as const;
        if (view === 'fossils') store.set((state) => ({ ...state, lineages }));
        else store.set((state) => ({ ...state, tree: 'all' }));
      },
      // A story of its own: no animal's told beside it, nor another story, its layer on, played
      // from its start (#1612).
      open(story) {
        hub.picked = null;
        const layers = stories.map((each) => each.layer);
        deepTime.step();
        store.set((state) =>
          layerTurned(storyBegins(hub.ended(state), story.layer, layers), story.layer, true),
        );
        deepTime.playFrom(story.fromMa, story.scale ?? 'all', story.maPerSecond);
      },
    },
  );
}

/** A story's marks at a moment, and which of them is picked: its card stays while it is shown. */
/** Gives the panel each file the story is told with, once it has come. */
function givePanel(panel: LifePanel, files: LifeFiles, story: Story | null | string): void {
  const pictures = files.pictures();
  const doors = files.doors();
  const spread = files.spread();
  const doorReadings = files.doorReadings();
  const dated = story === null || typeof story === 'string' ? null : files.dated(story.data.id);
  if (pictures !== null) panel.pictures(pictures);
  if (doors !== null) panel.doors(doors);
  if (spread !== null) panel.spread(spread);
  if (doorReadings !== null) panel.doorReadings(doorReadings);
  if (dated !== null) panel.dated(dated);
}

function marksOf(hub: Hub, story: Story, ma: number): LifeMarks {
  const step = stepAt(story, ma);
  hub.telling.follow(story, step);
  const shown = marksAt(story, ma);
  const before = hub.picked;
  hub.picked =
    before === null
      ? null
      : (shown.find((mark) => mark.node === before.node && mark.site === before.site) ?? null);
  const pictures = hub.files.pictures();
  const spread = hub.files.spread();
  const lineage = spread === null ? null : spreadOf(spread, story.data.id, story.data, story.clade);
  const routes = lineage === null ? [] : routesAt(lineage, ma, story.data.stepMa);
  const living = step === 0 ? hub.living(story) : null;
  return {
    key: [
      story.clade.pbdb,
      story.focus?.pbdb,
      step,
      pictures !== null,
      hub.picked?.title,
      routes.length,
      living?.cells.size,
    ].join(':'),
    marks: shown,
    routes,
    living,
    silhouette: (name) => pictures?.names[name]?.silhouette ?? null,
    kin: (mark) => kinSilhouette(pictures, story.data.nodes, mark.node),
    picked: hub.picked,
    pick(mark) {
      hub.picked = mark;
      // A card is read standing still: the story waits on it, and Play goes on from here (#1663).
      if (hub.context.deepTime.playing()) hub.context.deepTime.stopPlay();
      hub.again();
    },
  };
}

export function mountLife(context: LifeContext): LifePart {
  const marks = context.globe.addLayer(lifeMarksLayer);
  const hub = hubOf(context, () => {
    render(context.store.get());
  });
  const comparison = createComparison(context);
  const finder = finderOf(hub);
  const panel = panelOf(hub, finder.open);
  const card = cardOf(hub);

  function render(state: ViewState): void {
    comparison.render(state);
    const story = hub.story();
    const pictures = hub.files.pictures();
    givePanel(panel, hub.files, story);
    if (typeof story === 'string') {
      panel.say(story === 'loading' ? 'Loading the story…' : 'The story could not load.');
    } else {
      // Asked for only when a story reaches today: where its living kinds are recorded.
      const today = story !== null && state.ma !== null && stepAt(story, state.ma) === 0;
      panel.living(
        today ? hub.living(story) : null,
        today ? hub.files.living(story.data.id) : null,
      );
      panel.render(story, state.ma, context.deepTime.playing());
    }
    if (story === null || typeof story === 'string' || state.ma === null) {
      hub.picked = null;
      card.show(null, null, null);
      marks.update(null);
      return;
    }
    const shown = marksOf(hub, story, state.ma);
    card.show(
      shown.picked,
      story.data,
      pictures,
      shown.picked === null ? null : hub.files.museums(),
    );
    marks.update(shown);
  }

  return {
    reportStory: comparison.report,
    watches: WATCHES,
    elements: [panel.root, card.root, finder.dialog],
    render,
    button: finder.button,
    storyLayers: (context.stories ?? []).map((story) => story.layer),
    pick(key) {
      const asked = pickedLife(key);
      if (asked !== null) hub.tell(asked);
    },
  };
}
