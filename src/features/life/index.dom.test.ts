// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { LIFE_GROUPS, parseLife, type LifeData } from '../../data/lifeStories';
import { createStore } from '../../state/store';
import { defaultViewState, type LifeStory, type ViewState } from '../../state/viewState';
import { FEATHERS_STORY } from '../feathers';
import { FLOWERS_STORY } from '../flowers';
import { TREES_STORY } from '../trees';
import { TETRAPODS_STORY } from '../tetrapods';
import { SEA_RETURNS_STORY } from '../seaReturns';
import { FIRST_ANIMALS_STORY } from '../firstAnimals';
import { SYNAPSIDS_STORY } from '../synapsids';
import { FLIGHT_STORY } from '../flight';
import { FIRST_LIFE_STORY } from '../firstLife';
import { DINOSAURS_STORY } from '../dinosaurs';
import { REEFS_STORY } from '../reefs';
import { HORSES_STORY } from '../horses';
import { GRASSLANDS_STORY } from '../grasslands';
import { APES_STORY } from '../apes';
import type { FinderStory } from '../feature';
import { marksAt } from './marks';
import type { LifeMarks } from './marksLayer';
import { storyOf } from './story';
import { collectionPreview } from './collectionPreview';
import { mountLife, type LifeContext } from '.';

const FOLDER = join(import.meta.dirname, '../../../public/data/life-stories');
const text = (name: string): string => readFileSync(join(FOLDER, `${name}.json`), 'utf8');
type Served = Readonly<Record<string, string | Error>>;
const REAL: Served = {
  ...Object.fromEntries(LIFE_GROUPS.map((group) => [`${group}.json`, text(group)])),
  'pictures.json': text('pictures'),
  'museums.json': text('museums'),
  'doors.json': text('doors'),
  'door-readings.json': text('door-readings'),
  'spread.json': text('spread'),
  'living-birds.json': text('living-birds'),
  'dated-mammals.json': text('dated-mammals'),
};
const mammals = parseLife(JSON.parse(text('mammals')));

const pbdbOf = (data: LifeData, name: string): number =>
  data.nodes.find((node) => node.name === name)?.pbdb ?? -1;
const FELIDAE = pbdbOf(mammals, 'Felidae');
const PANTHERA = pbdbOf(mammals, 'Panthera');
/** The cats' story with the lion's genus picked out, and without. */
const LION: LifeStory = { group: 'mammals', pbdb: FELIDAE, focus: PANTHERA };
const CATS: LifeStory = { group: 'mammals', pbdb: FELIDAE, focus: null };

/** A group's file with a family of no genera: found by name, but with no finds to tell. */
const BARE = JSON.stringify({
  schemaVersion: 1,
  sources: ['pbdb'],
  credit: 'By hand',
  licence: 'CC BY 4.0',
  changes: 'Made by hand for this test.',
  source: 'https://paleobiodb.org/',
  accessed: '2026-11-01',
  id: 'mammals',
  name: 'Mammals',
  stepMa: 5,
  ranks: ['class', 'family', 'genus'],
  regions: ['North America'],
  pbdb: [1, 2, 3],
  names: ['Mammalia', 'Felidae', 'Felis'],
  common: ['mammal', 'cat', ''],
  living: [1, 1, 1],
  rank: [0, 1, 2],
  parent: [-1, 0, 0],
  first: [10, 10, 10],
  last: [0, 0, 0],
  sites: [[], [], [5, 10, 20, 3, 0, 15]],
  globe: [[5, 15]],
});

function mount(over: Served = {}, playing = false, stories: readonly FinderStory[] = []) {
  const files: Served = { ...REAL, ...over };
  const fetched: string[] = [];
  const store = createStore<ViewState>(defaultViewState(new Date('2026-01-01T00:00:00Z')));
  const update = vi.fn<(shown: LifeMarks | null) => void>();
  const [flyTo, playFrom, notify, stopPlay] = [vi.fn(), vi.fn(), vi.fn(), vi.fn()];
  // The history's step, and what the view was when it was taken: the one Back returns to.
  const steps: ViewState[] = [];
  // The history as the part touches it, in order: steps taken, steps joined, deep time entered.
  const history: string[] = [];
  const step = vi.fn((joined?: boolean) => {
    if (joined === true) {
      history.push('join');
      return;
    }
    history.push('step');
    steps.push(store.get());
  });
  const why = vi.fn<(id: string, label: string) => HTMLElement>(() => {
    const mark = document.createElement('button');
    mark.className = 'why-mark';
    return mark;
  });
  const context = {
    base: '/',
    fetchJson: (url: string) => {
      fetched.push(url);
      const body = files[url.replace('/data/life-stories/', '')];
      return typeof body === 'string'
        ? Promise.resolve(new Response(body))
        : Promise.reject(body ?? new Error(`nothing served at ${url}`));
    },
    store,
    notify,
    why,
    globe: { addLayer: () => ({ update }), flyTo },
    deepTime: {
      enterDeepTime: (ma: number) => {
        history.push('enter');
        store.set((state) => ({ ...state, ma }));
      },
      playFrom,
      playing: () => playing,
      stopPlay,
      step,
    },
    stories,
  } as unknown as LifeContext;
  const part = mountLife(context);
  // As the app does: the part is shown again when the view changes.
  store.subscribe((state) => {
    part.render(state);
  });
  document.body.append(...part.elements, part.button);
  const one = (selector: string): HTMLElement | null =>
    document.body.querySelector<HTMLElement>(selector);
  const all = (selector: string): HTMLElement[] => [
    ...document.body.querySelectorAll<HTMLElement>(selector),
  ];
  return {
    asked: () => fetched,
    part,
    store,
    update,
    flyTo,
    playFrom,
    stopPlay,
    steps,
    history,
    notify,
    why,
    one,
    all,
    panel: () => one('[data-testid="life-panel"]'),
    card: () => one('[data-testid="life-card"]'),
    title: () => one('.life-panel .life-title')?.textContent,
    /** What the marks layer was last given. */
    marks: () => update.mock.lastCall?.[0] ?? null,
    show: (life: LifeStory | null, ma: number | null): void => {
      store.set((state) => ({ ...state, life, ma }));
    },
    /** Show a story at a moment, and wait for its file. */
    told: async (life: LifeStory, ma: number | null, title: string): Promise<void> => {
      store.set((state) => ({ ...state, life, ma }));
      await vi.waitFor(() => {
        expect(one('.life-panel .life-title')?.textContent).toBe(title);
      });
    },
  };
}

type Mounted = ReturnType<typeof mount>;

/** Open the finder, wait for the groups' files, and type a name. */
async function find({ part, all }: Mounted, query: string): Promise<HTMLElement[]> {
  part.button.click();
  await vi.waitFor(() => {
    expect(all('.life-finder .famous-item').length).toBeGreaterThan(0);
  });
  const input = document.body.querySelector<HTMLInputElement>('.life-finder input');
  if (input === null) throw new Error('no finder');
  input.value = query;
  input.dispatchEvent(new Event('input'));
  return all('.life-finder .famous-item');
}

afterEach(() => {
  vi.useRealTimers();
  document.body.replaceChildren();
});

describe('an animal’s story, as a part of the page', () => {
  it('holds the places of its panel, card and finder, and watches the story and the moment', () => {
    const { part, store, panel, card, update, why, one } = mount();
    // The mark that opens where the story comes from, asked for once, stands in the panel.
    expect(why).toHaveBeenCalledExactlyOnceWith('life', 'An animal’s story');
    expect(one('.life-panel .life-why .why-mark')).not.toBeNull();
    expect(part.elements).toHaveLength(3);
    expect(part.elements[0]).toBe(panel());
    expect(part.elements[1]).toBe(card());
    expect(part.elements[2]?.tagName).toBe('DIALOG');
    expect(part.button.textContent).toContain('Life');
    expect(part.watches({ ...store.get(), life: LION, ma: 12 })).toEqual([LION, 12]);
    // With no story asked for: nothing shown, nothing marked.
    part.render(store.get());
    expect(panel()?.hidden).toBe(true);
    expect(card()?.hidden).toBe(true);
    expect(update).toHaveBeenLastCalledWith(null);
  });

  it('says the story is loading, then tells it and marks its sites of the moment', async () => {
    const mounted = mount();
    const { show, panel, title, marks, update, one } = mounted;
    show(LION, 10);
    expect(panel()?.hidden).toBe(false);
    expect(title()).toBe('Loading the story…');
    expect(update).toHaveBeenLastCalledWith(null);
    await vi.waitFor(() => {
      expect(title()).toBe('Lion');
    });
    const story = storyOf(mammals, FELIDAE, PANTHERA);
    if (story === null) throw new Error('no story of the cats');
    expect(marks()?.marks.map((mark) => mark.title)).toEqual(
      marksAt(story, 10).map((mark) => mark.title),
    );
    expect(marks()?.picked).toBeNull();
    expect(one('.life-now .life-when')?.textContent).toBe('10 million years ago');
    expect(one('.life-play')?.textContent).toBe('Play its story');
    // The pictures and the doors come with the first story, and it is drawn again with them.
    await vi.waitFor(() => {
      expect(one('.life-panel .life-emblem img')).not.toBeNull();
      expect(one('.life-row-name.is-heading')?.textContent).toBe('Doors');
    });
    expect(marks()?.silhouette('Panthera')?.of).toBe('Panthera onca');
    expect(marks()?.silhouette('No such animal')).toBeNull();
    // Its "First found in" moments now say by which door.
    expect(one('.life-chapters')?.textContent).toMatch(/Land joined it to|shallow sea/);
    // And the doors the literature names are told beside the maps.
    await vi.waitFor(() => {
      expect(one('.life-doors-told h3')?.textContent).toBe('Doors in the literature');
    });
  });

  it('tells what DNA says beside the songbirds’ story, and draws the ways of the moment', async () => {
    const { show, title, marks, one } = mount();
    const birds = parseLife(JSON.parse(text('birds')));
    const songbirds = birds.nodes.find((node) => node.name === 'Passeri');
    show({ group: 'birds', pbdb: songbirds?.pbdb ?? -1, focus: null }, 27);
    await vi.waitFor(() => {
      expect(title()).toBe('Songbirds');
      expect(one('.life-spread h3')?.textContent).toBe('What DNA says');
    });
    expect(marks()?.routes.map((route) => route.land)).toEqual(['Asia']);
    // A step on, no line left: none drawn.
    show({ group: 'birds', pbdb: songbirds?.pbdb ?? -1, focus: null }, 10);
    expect(marks()?.routes).toEqual([]);
  });

  it('tells when DNA dates the lion’s genus beside the cats’ story', async () => {
    const { show, one } = mount();
    show(LION, 10);
    await vi.waitFor(() => {
      expect(one('.life-spread h3')?.textContent).toBe('When DNA dates it');
    });
    expect(one('.life-dated-view li')?.textContent).toMatch(/Panthera split from/);
  });

  it('ends a bird’s story on where its living kinds are recorded, asked for only at today', async () => {
    const { show, title, marks, one, asked } = mount();
    const birds = parseLife(JSON.parse(text('birds')));
    const living = (JSON.parse(text('living-birds')) as { pbdb: number[] }).pbdb;
    // A family with a living kind that has records.
    const kind = birds.nodes.find((node) => living.includes(node.pbdb));
    const family = birds.nodes[kind?.parent ?? -1];
    const story = { group: 'birds' as const, pbdb: family?.pbdb ?? -1, focus: null };
    show(story, 10);
    await vi.waitFor(() => {
      expect(title()).not.toBe('Loading the story…');
    });
    expect(marks()?.living).toBeNull();
    expect(asked().some((url) => url.endsWith('living-birds.json'))).toBe(false);
    show(story, 0);
    await vi.waitFor(() => {
      expect(marks()?.living?.cells.size).toBeGreaterThan(0);
    });
    expect(one('.life-living')?.textContent).toMatch(/^Shaded on the globe/);
    // The same cells while the moment stays: the map is not painted again for them.
    const first = marks()?.living;
    show(story, 1);
    expect(marks()?.living).toBe(first);
  });

  it('marks the sites again only as the step changes, and none outside deep time', async () => {
    const { told, show, marks, one, card } = mount();
    await told(CATS, 10, 'Cats');
    const key = marks()?.key;
    show(CATS, 9.2);
    expect(marks()?.key).toBe(key);
    show(CATS, 5);
    expect(marks()?.key).not.toBe(key);
    show(CATS, null);
    expect(marks()).toBeNull();
    expect(card()?.hidden).toBe(true);
    expect(one('.life-now')?.textContent).toBe(
      'Play its story, or tap the chart or a moment to go to its time.',
    );
  });

  it('says the story could not load when its group’s file does not come', async () => {
    const { show, title, notify, marks, one } = mount({ 'mammals.json': new Error('offline') });
    show(LION, 10);
    await vi.waitFor(() => {
      expect(title()).toBe('The story could not load.');
    });
    expect(notify).toHaveBeenCalledWith('Could not load the animals’ stories: offline');
    expect(marks()).toBeNull();
    expect(one('.life-body')?.hidden).toBe(true);
  });

  it('tells the story without pictures or doors when those files do not come', async () => {
    const { told, notify, marks, one } = mount({
      'pictures.json': new Error('no pictures'),
      'doors.json': new Error('no doors'),
    });
    await told(LION, 10, 'Lion');
    await vi.waitFor(() => {
      expect(notify).toHaveBeenCalledTimes(2);
    });
    expect(notify).toHaveBeenCalledWith('Could not load the animals’ pictures: no pictures');
    expect(notify).toHaveBeenCalledWith('Could not load the continents’ doors: no doors');
    expect(marks()?.marks.length).toBeGreaterThan(0);
    expect(marks()?.silhouette('Panthera')).toBeNull();
    expect(one('.life-panel .life-emblem img')).toBeNull();
    expect(one('.life-row-name.is-heading')).toBeNull();
  });

  it('shows nothing for a lineage its group’s file does not have', async () => {
    const { show, panel, marks } = mount();
    show({ group: 'mammals', pbdb: 9_999_999, focus: null }, 10);
    await vi.waitFor(() => {
      expect(panel()?.hidden).toBe(true);
    });
    expect(marks()).toBeNull();
  });
});

describe('a site’s card in the story', () => {
  it('opens for the dot picked, stays while its site is shown, and closes', async () => {
    const { told, show, marks, card, one } = mount();
    await told(LION, 10, 'Lion');
    const [mark] = marks()?.marks ?? [];
    if (mark === undefined) throw new Error('no marks');
    marks()?.pick(mark);
    expect(card()?.hidden).toBe(false);
    expect(one('.life-card .life-title')?.textContent).toBe('Panthera');
    expect(marks()?.picked?.site).toBe(mark.site);
    expect(marks()?.picked?.node).toBe(mark.node);
    // Still in the same step: the card stays.
    show(LION, 9);
    expect(card()?.hidden).toBe(false);
    one('.life-card .life-close')?.click();
    expect(card()?.hidden).toBe(true);
    expect(marks()?.picked).toBeNull();
  });

  it('pauses a story playing when a dot is picked, so its card stays (#1663)', async () => {
    const { told, marks, card, stopPlay } = mount({}, true);
    await told(LION, 10, 'Lion');
    const [mark] = marks()?.marks ?? [];
    if (mark === undefined) throw new Error('no marks');
    marks()?.pick(mark);
    expect(stopPlay).toHaveBeenCalledOnce();
    expect(card()?.hidden).toBe(false);
  });

  it('does not stop what is not playing when a dot is picked', async () => {
    const { told, marks, stopPlay } = mount();
    await told(LION, 10, 'Lion');
    const [mark] = marks()?.marks ?? [];
    if (mark === undefined) throw new Error('no marks');
    marks()?.pick(mark);
    expect(stopPlay).not.toHaveBeenCalled();
  });

  it('shows the fossils of the kind picked as their museums photograph them (#1664)', async () => {
    const photo = {
      photo: 'https://api.gbif.org/v1/image/cache/480x/occurrence/9/media/abc',
      of: 'Panthera leo',
      holder: 'Natural History Museum (London)',
      catalogue: 'PV M 1',
      by: 'A. Photographer',
      licence: 'CC BY 4.0',
      licenceUrl: 'https://creativecommons.org/licenses/by/4.0/',
      record: 'https://www.gbif.org/occurrence/9',
    };
    const museums = {
      ...JSON.parse(text('museums')),
      names: {
        Panthera: [
          { ...photo, foundRegion: 'Asia', catalogue: 'PV M 2' },
          { ...photo, foundRegion: 'Africa' },
        ],
      },
    } as unknown;
    const { told, marks, one } = mount({ 'museums.json': JSON.stringify(museums) });
    await told(LION, 5, 'Lion');
    const sites = marks()?.marks.filter(
      (each) => each.node.name === 'Panthera' && each.finds === 2,
    );
    const africa = sites?.find((each) => mammals.regions[each.site.region] === 'Africa');
    const asia = sites?.find((each) => mammals.regions[each.site.region] === 'Asia');
    if (africa === undefined || asia === undefined) throw new Error('missing Panthera sites');
    expect(africa.title).toBe(asia.title);
    marks()?.pick(africa);
    await vi.waitFor(() => {
      expect(one('.life-card .life-museum-held')?.textContent).toBe(
        'Natural History Museum (London), PV M 1',
      );
    });
    const key = marks()?.key;
    expect(one('.life-card h3')?.textContent).toBe('This site · Africa today');
    marks()?.pick(asia);
    expect(marks()?.key).not.toBe(key);
    expect(one('.life-card h3')?.textContent).toBe('This site · Asia today');
    expect(one('.life-card .life-museum-held')?.textContent).toBe(
      'Natural History Museum (London), PV M 2',
    );
  });

  it('closes when the story moves to a step its site is not in', async () => {
    const { told, show, marks, card } = mount();
    await told(LION, 10, 'Lion');
    const [mark] = marks()?.marks ?? [];
    if (mark === undefined) throw new Error('no marks');
    marks()?.pick(mark);
    expect(card()?.hidden).toBe(false);
    show(LION, 25);
    expect(card()?.hidden).toBe(true);
    expect(marks()?.picked).toBeNull();
  });

  it('tells the story of the kind on the card, in its own family', async () => {
    const { told, store, marks, card, one } = mount();
    await told({ group: 'mammals', pbdb: pbdbOf(mammals, 'Felinae'), focus: null }, 5, 'Felinae');
    const mark = marks()?.marks.find((each) => each.node.name === 'Panthera');
    if (mark === undefined) throw new Error('no Panthera among the Felinae');
    marks()?.pick(mark);
    one('.life-card .life-play')?.click();
    expect(store.get().life).toEqual(LION);
    expect(card()?.hidden).toBe(true);
    await vi.waitFor(() => {
      // Its story opens at its oldest finds.
      expect(store.get().ma).toBe(30);
    });
    expect(one('.life-panel .life-title')?.textContent).toBe('Lion');
  });

  it('goes to the kind’s oldest finds, the globe turned to them', async () => {
    const { told, store, marks, flyTo, one } = mount();
    await told(LION, 5, 'Lion');
    const [mark] = marks()?.marks ?? [];
    if (mark === undefined) throw new Error('no marks');
    marks()?.pick(mark);
    one('.life-card .life-other')?.click();
    expect(store.get().ma).toBe(10);
    expect(flyTo).toHaveBeenLastCalledWith(mark.node.sites[0]);
  });

  it('does nothing from a card left over once its story has closed or another group’s loads', async () => {
    const { told, show, store, marks, one } = mount();
    await told(LION, 10, 'Lion');
    const [mark] = marks()?.marks ?? [];
    if (mark === undefined) throw new Error('no marks');
    marks()?.pick(mark);
    const stale = one('.life-card .life-play');
    show(null, 10);
    stale?.click();
    expect(store.get().life).toBeNull();
    const other: LifeStory = { group: 'dinosaurs', pbdb: 1, focus: null };
    show(other, 70);
    stale?.click();
    expect(store.get().life).toBe(other);
  });
});

describe('the ways on from the story’s panel', () => {
  it('closes the story', async () => {
    const { told, store, panel, marks, one } = mount();
    await told(LION, 10, 'Lion');
    one('.life-panel .life-close')?.click();
    expect(store.get().life).toBeNull();
    expect(panel()?.hidden).toBe(true);
    expect(marks()).toBeNull();
  });

  it('plays from where the reader is, and offers to play from the start while it plays', async () => {
    const still = mount();
    await still.told(LION, 10, 'Lion');
    still.one('.life-play')?.click();
    // At the story's own tempo (#1648).
    expect(still.playFrom).toHaveBeenCalledExactlyOnceWith(10, 'all', expect.any(Function));
    document.body.replaceChildren();
    const playing = mount({}, true);
    await playing.told(LION, 10, 'Lion');
    expect(playing.one('.life-play')?.textContent).toBe('Play from the start');
    playing.one('.life-play')?.click();
    expect(playing.playFrom).toHaveBeenCalledExactlyOnceWith(30, 'all', expect.any(Function));
  });

  it('plays in even time when asked, from where it is if it plays (#1648)', async () => {
    const { told, one, playFrom } = mount({}, true);
    await told(LION, 10, 'Lion');
    const even = one('.life-even');
    expect(even?.getAttribute('aria-pressed')).toBe('false');
    even?.click();
    expect(even?.getAttribute('aria-pressed')).toBe('true');
    // Thirty million years in about 45 seconds, every million alike.
    expect(playFrom).toHaveBeenLastCalledWith(10, 'all', 30 / 45);
    even?.click();
    expect(playFrom).toHaveBeenLastCalledWith(10, 'all', expect.any(Function));
  });

  it('turns the globe to each moment’s place as the story plays', async () => {
    const { told, show, flyTo } = mount({}, true);
    await told(LION, 30, 'Lion');
    flyTo.mockClear();
    show(LION, 25);
    expect(flyTo).toHaveBeenCalledOnce();
  });

  it('opens the finder for another animal', async () => {
    const { told, one } = mount();
    await told(LION, 10, 'Lion');
    const dialog = document.body.querySelector('dialog');
    expect(dialog?.open).toBe(false);
    one('.life-panel .life-other')?.click();
    expect(dialog?.open).toBe(true);
  });

  it('zooms out to an ancestor’s story and in to a branch’s, in the same group', async () => {
    const { told, store, all, title } = mount();
    await told(LION, 10, 'Lion');
    all('.life-crumb')[1]?.click();
    expect(store.get().life).toEqual({
      group: 'mammals',
      pbdb: pbdbOf(mammals, 'Carnivora'),
      focus: PANTHERA,
    });
    expect(title()).toMatch(/^Lion$/);
    all('.life-branch')[0]?.click();
    expect(store.get().life?.focus).toBeNull();
    expect(store.get().life?.pbdb).not.toBe(pbdbOf(mammals, 'Carnivora'));
  });

  it('goes to a moment, turning the globe to its place; to a step of the chart, without turning', async () => {
    const { told, store, flyTo, one, all } = mount();
    await told(CATS, 10, 'Cats');
    all('.life-chapter')[1]?.click();
    expect(store.get().ma).toBe(25);
    expect(flyTo).toHaveBeenCalledOnce();
    for (const row of all('.life-row')) {
      vi.spyOn(row, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 700, 10));
    }
    one('.life-strip')?.dispatchEvent(new MouseEvent('click', { clientX: 690, bubbles: true }));
    expect(store.get().ma).toBe(0);
    expect(flyTo).toHaveBeenCalledOnce();
  });

  it('does nothing from the buttons of a story that has closed', async () => {
    const { told, show, store, playFrom, one, all } = mount();
    await told(LION, 10, 'Lion');
    show(null, 10);
    all('.life-crumb')[1]?.click();
    one('.life-play')?.click();
    expect(store.get().life).toBeNull();
    expect(playFrom).not.toHaveBeenCalled();
  });
});

describe('finding an animal and telling its story', () => {
  it('opens the story at its oldest finds, warmth on the globe, and plays after a moment', async () => {
    const mounted = mount();
    const { store, flyTo, playFrom, title } = mounted;
    const [lion] = await find(mounted, 'lion');
    vi.useFakeTimers();
    lion?.click();
    expect(store.get().life).toEqual(LION);
    expect(title()).toBe('Lion');
    await vi.advanceTimersByTimeAsync(0);
    expect(store.get().ma).toBe(30);
    expect(store.get().layers.has('temperature')).toBe(true);
    expect(flyTo).toHaveBeenCalledOnce();
    await vi.advanceTimersByTimeAsync(2499);
    expect(playFrom).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(playFrom).toHaveBeenCalledExactlyOnceWith(30, 'all', expect.any(Function));
  });

  it('Given a destination arrived at and the feathers on, When an animal’s story is told, Then the header no longer names the destination and the feathers end (#1612)', async () => {
    const mounted = mount({}, false, [FEATHERS_STORY]);
    mounted.store.set((state) => ({
      ...state,
      explore: 'eclipse-of-thales',
      layers: new Set([...state.layers, 'feathers', 'empires'] as const),
    }));
    await find(mounted, 'lion');
    // The stories are listed at once; the animals once their files come.
    const lion = await vi.waitFor(() => {
      const item = mounted
        .all('.life-finder .famous-item')
        .find((each) => each.textContent.includes('Panthera'));
      if (item === undefined) throw new Error('no lion yet');
      return item;
    });
    lion.click();
    const state = mounted.store.get();
    expect(state.life).toEqual(LION);
    expect(state.explore).toBeNull();
    expect(state.layers.has('feathers')).toBe(false);
    expect(state.layers.has('empires')).toBe(true);
  });

  it('Given a story told, When it is closed, Then its playing stops and the warmth it turned on goes; warmth the reader had stays (#1612)', async () => {
    const mounted = mount();
    const [lion] = await find(mounted, 'lion');
    vi.useFakeTimers();
    lion?.click();
    await vi.advanceTimersByTimeAsync(0);
    expect(mounted.store.get().layers.has('temperature')).toBe(true);
    mounted.one('.life-panel .life-close')?.click();
    expect(mounted.stopPlay).toHaveBeenCalledOnce();
    expect(mounted.store.get().layers.has('temperature')).toBe(false);
    mounted.store.set((state) => ({
      ...state,
      layers: new Set([...state.layers, 'temperature'] as const),
    }));
    const [again] = await find(mounted, 'lion');
    again?.click();
    await vi.advanceTimersByTimeAsync(0);
    mounted.one('.life-panel .life-close')?.click();
    expect(mounted.store.get().layers.has('temperature')).toBe(true);
  });

  it('does not play a story the reader closed, or left for another moment, meanwhile', async () => {
    const mounted = mount();
    const { store, show, playFrom, one } = mounted;
    const [lion] = await find(mounted, 'lion');
    vi.useFakeTimers();
    lion?.click();
    await vi.advanceTimersByTimeAsync(0);
    one('.life-panel .life-close')?.click();
    await vi.advanceTimersByTimeAsync(2500);
    expect(playFrom).not.toHaveBeenCalled();
    const [again] = await find(mounted, 'lion');
    again?.click();
    await vi.advanceTimersByTimeAsync(0);
    expect(store.get().ma).toBe(30);
    show(LION, 20);
    await vi.advanceTimersByTimeAsync(2500);
    expect(playFrom).not.toHaveBeenCalled();
  });

  it('tells a lineage found by name as its own story, no kind picked out', async () => {
    const mounted = mount();
    const [cats] = await find(mounted, 'cats');
    cats?.click();
    expect(mounted.store.get().life).toEqual(CATS);
    expect(mounted.title()).toBe('Cats');
  });

  it('says a lineage with no placed finds has no story to tell, and shows none', async () => {
    const mounted = mount({ 'mammals.json': BARE });
    const { store, notify, panel } = mounted;
    const [family] = await find(mounted, 'Felidae');
    expect(family?.textContent).toContain('a lineage (family)');
    family?.click();
    expect(store.get().life).toEqual({ group: 'mammals', pbdb: 2, focus: null });
    await vi.waitFor(() => {
      expect(notify).toHaveBeenCalledWith('That lineage has no placed finds to tell a story from.');
    });
    expect(store.get().life).toBeNull();
    expect(panel()?.hidden).toBe(true);
  });
});

describe('a story the finder offers (#1575)', () => {
  it('Given an animal’s story told, When “Feathered animals” is chosen, Then no animal’s story is told, the layer is on, and deep time plays from 170 Ma on the whole span', async () => {
    const mounted = mount({}, false, [FEATHERS_STORY]);
    await mounted.told(LION, 10, 'Lion');
    mounted.part.button.click();
    await vi.waitFor(() => {
      expect(mounted.one('.life-finder [data-story="feathers"]')).not.toBeNull();
    });
    mounted.one('.life-finder [data-story="feathers"]')?.click();
    const state = mounted.store.get();
    expect(state.life).toBeNull();
    expect(state.layers.has('feathers')).toBe(true);
    expect(mounted.playFrom).toHaveBeenCalledExactlyOnceWith(170, 'all', 2);
    expect(mounted.panel()?.hidden).toBe(true);
  });

  it('Given the flowers told from a destination, When “Feathered animals” is chosen, Then the flowers and the destination end: one story at a time (#1612)', async () => {
    const mounted = mount({}, false, [FEATHERS_STORY, FLOWERS_STORY]);
    mounted.store.set((state) => ({
      ...state,
      explore: 'eclipse-of-thales',
      layers: new Set([...state.layers, 'flowers'] as const),
    }));
    mounted.part.button.click();
    await vi.waitFor(() => {
      expect(mounted.one('.life-finder [data-story="feathers"]')).not.toBeNull();
    });
    mounted.one('.life-finder [data-story="feathers"]')?.click();
    const state = mounted.store.get();
    expect(state.explore).toBeNull();
    expect(state.layers.has('flowers')).toBe(false);
    expect(state.layers.has('feathers')).toBe(true);
  });
});

describe('a story begun is a step Back undoes (#1634)', () => {
  it('Given the finder, When a story of its own is chosen, Then the view before it is a step in the history', async () => {
    const mounted = mount({}, false, [FEATHERS_STORY]);
    mounted.store.set((state) => ({ ...state, explore: 'eclipse-of-thales' }));
    mounted.part.button.click();
    await vi.waitFor(() => {
      expect(mounted.one('.life-finder [data-story="feathers"]')).not.toBeNull();
    });
    mounted.one('.life-finder [data-story="feathers"]')?.click();
    expect(mounted.steps.map((state) => state.explore)).toEqual(['eclipse-of-thales']);
    expect(mounted.store.get().layers.has('feathers')).toBe(true);
  });

  it('Given the finder, When an animal is chosen, Then the view before it is a step, and deep time entered once its file has come joins that step', async () => {
    const mounted = mount();
    mounted.store.set((state) => ({ ...state, explore: 'eclipse-of-thales' }));
    const [lion] = await find(mounted, 'lion');
    lion?.click();
    expect(mounted.steps.map((state) => [state.explore, state.life])).toEqual([
      ['eclipse-of-thales', null],
    ]);
    await vi.waitFor(() => {
      expect(mounted.history).toEqual(['step', 'join', 'enter']);
    });
  });
});

describe('the Flowers story the finder offers (#1599)', () => {
  it('Given the finder, When “Flowers” is chosen, Then the flowers are on, and deep time plays from 180 Ma on the whole span at the feathers’ pace', async () => {
    const mounted = mount({}, false, [FEATHERS_STORY, FLOWERS_STORY]);
    mounted.part.button.click();
    await vi.waitFor(() => {
      expect(mounted.one('.life-finder [data-story="flowers"]')).not.toBeNull();
    });
    mounted.one('.life-finder [data-story="flowers"]')?.click();
    const state = mounted.store.get();
    expect(state.life).toBeNull();
    expect(state.layers.has('flowers')).toBe(true);
    expect(mounted.playFrom).toHaveBeenCalledExactlyOnceWith(180, 'all', 2);
  });
});

describe('the Trees story the finder offers (#1602)', () => {
  it('Given an animal’s story told, When “Trees” is chosen, Then no animal’s story is told, the trees are on, and deep time plays from 400 Ma on the whole span at the stories’ pace', async () => {
    const mounted = mount({}, false, [FEATHERS_STORY, FLOWERS_STORY, TREES_STORY]);
    await mounted.told(LION, 10, 'Lion');
    mounted.part.button.click();
    await vi.waitFor(() => {
      expect(mounted.one('.life-finder [data-story="trees"]')).not.toBeNull();
    });
    mounted.one('.life-finder [data-story="trees"]')?.click();
    const state = mounted.store.get();
    expect(state.life).toBeNull();
    expect(state.layers.has('trees')).toBe(true);
    expect(mounted.playFrom).toHaveBeenCalledExactlyOnceWith(400, 'all', 2);
  });
});

describe('the Four-limbed animals story the finder offers (#1728)', () => {
  it('Given an animal’s story told, When “Four-limbed animals” is chosen, Then no animal’s story is told, the layer is on, and deep time plays from 415 Ma on the whole span at the stories’ pace', async () => {
    const mounted = mount({}, false, [FEATHERS_STORY, FLOWERS_STORY, TREES_STORY, TETRAPODS_STORY]);
    await mounted.told(LION, 10, 'Lion');
    mounted.part.button.click();
    await vi.waitFor(() => {
      expect(mounted.one('.life-finder [data-story="tetrapods"]')).not.toBeNull();
    });
    mounted.one('.life-finder [data-story="tetrapods"]')?.click();
    const state = mounted.store.get();
    expect(state.life).toBeNull();
    expect(state.layers.has('tetrapods')).toBe(true);
    expect(mounted.playFrom).toHaveBeenCalledExactlyOnceWith(415, 'all', 2);
  });
});

describe('the Back to the water story the finder offers (#1753)', () => {
  it('Given an animal’s story told, When “Back to the water” is chosen, Then no animal’s story is told, the layer is on, and deep time plays from 255 Ma on the whole span at the stories’ pace', async () => {
    const mounted = mount({}, false, [
      FEATHERS_STORY,
      FLOWERS_STORY,
      TREES_STORY,
      TETRAPODS_STORY,
      SEA_RETURNS_STORY,
    ]);
    await mounted.told(LION, 10, 'Lion');
    mounted.part.button.click();
    await vi.waitFor(() => {
      expect(mounted.one('.life-finder [data-story="seaReturns"]')).not.toBeNull();
    });
    mounted.one('.life-finder [data-story="seaReturns"]')?.click();
    const state = mounted.store.get();
    expect(state.life).toBeNull();
    expect(state.layers.has('seaReturns')).toBe(true);
    expect(mounted.playFrom).toHaveBeenCalledExactlyOnceWith(255, 'all', 2);
  });
});

describe('the First animals story the finder offers (#1757)', () => {
  it('Given an animal’s story told, When “First animals” is chosen, Then the layer is on, and deep time plays from 612 Ma on all of Earth’s history, its oldest finds being older than the 540 Myr span', async () => {
    const mounted = mount({}, false, [SEA_RETURNS_STORY, FIRST_ANIMALS_STORY]);
    await mounted.told(LION, 10, 'Lion');
    mounted.part.button.click();
    await vi.waitFor(() => {
      expect(mounted.one('.life-finder [data-story="firstAnimals"]')).not.toBeNull();
    });
    mounted.one('.life-finder [data-story="firstAnimals"]')?.click();
    const state = mounted.store.get();
    expect(state.life).toBeNull();
    expect(state.layers.has('firstAnimals')).toBe(true);
    expect(mounted.playFrom).toHaveBeenCalledExactlyOnceWith(612, 'eons', 2);
  });
});

describe('The road to mammals the finder offers (#1759)', () => {
  it('Given an animal’s story told, When “The road to mammals” is chosen, Then the layer is on, and deep time plays from 315 Ma on the whole span at the stories’ pace', async () => {
    const mounted = mount({}, false, [FIRST_ANIMALS_STORY, SYNAPSIDS_STORY]);
    await mounted.told(LION, 10, 'Lion');
    mounted.part.button.click();
    await vi.waitFor(() => {
      expect(mounted.one('.life-finder [data-story="synapsids"]')).not.toBeNull();
    });
    mounted.one('.life-finder [data-story="synapsids"]')?.click();
    const state = mounted.store.get();
    expect(state.life).toBeNull();
    expect(state.layers.has('synapsids')).toBe(true);
    expect(mounted.playFrom).toHaveBeenCalledExactlyOnceWith(315, 'all', 2);
  });
});

describe('Flight, four times the finder offers (#1763)', () => {
  it('Given an animal’s story told, When “Flight, four times” is chosen, Then the layer is on, and deep time plays from 330 Ma on the whole span at the stories’ pace', async () => {
    const mounted = mount({}, false, [SYNAPSIDS_STORY, FLIGHT_STORY]);
    await mounted.told(LION, 10, 'Lion');
    mounted.part.button.click();
    await vi.waitFor(() => {
      expect(mounted.one('.life-finder [data-story="flight"]')).not.toBeNull();
    });
    mounted.one('.life-finder [data-story="flight"]')?.click();
    const state = mounted.store.get();
    expect(state.life).toBeNull();
    expect(state.layers.has('flight')).toBe(true);
    expect(mounted.playFrom).toHaveBeenCalledExactlyOnceWith(330, 'all', 2);
  });
});

describe('First life the finder offers (#1765)', () => {
  it('Given an animal’s story told, When “First life” is chosen, Then the layer is on, and deep time plays from 4,150 Ma on all of Earth’s history, faster than the others', async () => {
    const mounted = mount({}, false, [FLIGHT_STORY, FIRST_LIFE_STORY]);
    await mounted.told(LION, 10, 'Lion');
    mounted.part.button.click();
    await vi.waitFor(() => {
      expect(mounted.one('.life-finder [data-story="firstLife"]')).not.toBeNull();
    });
    mounted.one('.life-finder [data-story="firstLife"]')?.click();
    const state = mounted.store.get();
    expect(state.life).toBeNull();
    expect(state.layers.has('firstLife')).toBe(true);
    expect(mounted.playFrom).toHaveBeenCalledExactlyOnceWith(4150, 'eons', 20);
  });
});

describe('The dinosaurs the finder offers (#1767)', () => {
  it('Given an animal’s story told, When “The dinosaurs” is chosen, Then the layer is on, and deep time plays from 255 Ma on the whole span at the stories’ pace', async () => {
    const mounted = mount({}, false, [FIRST_LIFE_STORY, DINOSAURS_STORY]);
    await mounted.told(LION, 10, 'Lion');
    mounted.part.button.click();
    await vi.waitFor(() => {
      expect(mounted.one('.life-finder [data-story="dinosaurs"]')).not.toBeNull();
    });
    mounted.one('.life-finder [data-story="dinosaurs"]')?.click();
    const state = mounted.store.get();
    expect(state.life).toBeNull();
    expect(state.layers.has('dinosaurs')).toBe(true);
    expect(mounted.playFrom).toHaveBeenCalledExactlyOnceWith(255, 'all', 2);
  });
});

describe('The reef builders the finder offers (#1770)', () => {
  it('Given an animal’s story told, When “Reef builders” is chosen, Then the layer is on, and deep time plays from 525 Ma on the whole span, faster than the others', async () => {
    const mounted = mount({}, false, [DINOSAURS_STORY, REEFS_STORY]);
    await mounted.told(LION, 10, 'Lion');
    mounted.part.button.click();
    await vi.waitFor(() => {
      expect(mounted.one('.life-finder [data-story="reefs"]')).not.toBeNull();
    });
    mounted.one('.life-finder [data-story="reefs"]')?.click();
    const state = mounted.store.get();
    expect(state.life).toBeNull();
    expect(state.layers.has('reefs')).toBe(true);
    expect(mounted.playFrom).toHaveBeenCalledExactlyOnceWith(525, 'all', 5);
  });
});

describe('The horses the finder offers (#1772)', () => {
  it('Given an animal’s story told, When “Horses, not a straight line” is chosen, Then the layer is on, and deep time plays from 57 Ma on the whole span, slower than the others', async () => {
    const mounted = mount({}, false, [REEFS_STORY, HORSES_STORY]);
    await mounted.told(LION, 10, 'Lion');
    mounted.part.button.click();
    await vi.waitFor(() => {
      expect(mounted.one('.life-finder [data-story="horses"]')).not.toBeNull();
    });
    mounted.one('.life-finder [data-story="horses"]')?.click();
    const state = mounted.store.get();
    expect(state.life).toBeNull();
    expect(state.layers.has('horses')).toBe(true);
    expect(mounted.playFrom).toHaveBeenCalledExactlyOnceWith(57, 'all', 1);
  });
});

describe('The grasslands the finder offers (#1781)', () => {
  it('Given an animal’s story told, When “Grasses and grasslands” is chosen, Then the layer is on, and deep time plays from 115 Ma on the whole span', async () => {
    const mounted = mount({}, false, [HORSES_STORY, GRASSLANDS_STORY]);
    await mounted.told(LION, 10, 'Lion');
    mounted.part.button.click();
    await vi.waitFor(() => {
      expect(mounted.one('.life-finder [data-story="grasslands"]')).not.toBeNull();
    });
    mounted.one('.life-finder [data-story="grasslands"]')?.click();
    const state = mounted.store.get();
    expect(state.life).toBeNull();
    expect(state.layers.has('grasslands')).toBe(true);
    expect(mounted.playFrom).toHaveBeenCalledExactlyOnceWith(115, 'all', 2);
  });
});

describe('The apes before Homo the finder offers (#1786)', () => {
  it('Given an animal’s story told, When “Our ape ancestors before Homo” is chosen, Then the layer is on, and deep time plays from 12.5 Ma on the whole span', async () => {
    const mounted = mount({}, false, [GRASSLANDS_STORY, APES_STORY]);
    await mounted.told(LION, 10, 'Lion');
    mounted.part.button.click();
    await vi.waitFor(() => {
      expect(mounted.one('.life-finder [data-story="apes"]')).not.toBeNull();
    });
    mounted.one('.life-finder [data-story="apes"]')?.click();
    const state = mounted.store.get();
    expect(state.life).toBeNull();
    expect(state.layers.has('apes')).toBe(true);
    expect(mounted.playFrom).toHaveBeenCalledExactlyOnceWith(12.5, 'all', 0.25);
  });
});

it('opens the whole tree from Life and closes the catalogue', () => {
  const { part, store, one } = mount({}, false, [FEATHERS_STORY]);
  part.button.click();
  one('.life-browse [aria-label="Tree of life"]')?.click();
  expect(store.get().tree).toBe('all');
  expect(one('.life-finder[open]')).toBeNull();
});

it('opens the 3D fossil family directly from Life', () => {
  const { part, store, one } = mount({}, false, [FEATHERS_STORY]);
  part.button.click();
  one('.life-browse button:last-of-type')?.click();
  expect(store.get().lineages).toEqual({ group: 'dinosaurs', pick: 38613, at: 70.5, depth: true });
  expect(one('.life-finder[open]')).toBeNull();
});

it('follows a museum genus to the globe from Marsupials and reuses the gallery for the animal list', async () => {
  const gallery = '/data/australian-fossils/illustrated.json';
  const { part, store, one, all, asked } = mount(
    { [gallery]: text('../australian-fossils/illustrated') },
    false,
    [FEATHERS_STORY],
  );
  part.button.click();
  all('.life-browse button')
    .find((button) => button.textContent === 'Marsupials')
    ?.click();
  await vi.waitFor(() => {
    expect(one('.life-collection')?.textContent).toContain('Diprotodon');
  });
  expect(asked().filter((url) => url === gallery)).toHaveLength(1);
  one('.life-search-collections')?.click();
  const search = one('.au-filters input');
  if (!(search instanceof HTMLInputElement)) throw new Error('Missing collection search');
  search.value = 'Qantassaurus';
  search.dispatchEvent(new Event('input'));
  await vi.waitFor(() => {
    expect(one('.au-grid article button')?.textContent).toContain('Qantassaurus');
  });
  one('.au-grid article button')?.click();
  expect(one('.life-finder[open]')).toBeNull();
  expect(store.get().life?.group).toBe('dinosaurs');
  expect(store.get().life?.focus).toBe(
    pbdbOf(parseLife(JSON.parse(text('dinosaurs'))), 'Qantassaurus'),
  );
});

it('opens a genus search from a fossil card even if its collection cannot load', async () => {
  const { told, marks, all, one } = mount();
  await told(LION, 5, 'Lion');
  const [mark] = marks()?.marks ?? [];
  if (!mark) throw new Error('No mark');
  marks()?.pick(mark);
  all('.life-card button')
    .find((button) => button.textContent.includes('fossil collections'))
    ?.click();
  expect(one('.au-filters input')).toHaveProperty('value', mark.node.name);
  await vi.waitFor(() => {
    expect(one('.au-museums section > button')?.hidden).toBe(false);
  });
});
it('uses a Sydney dinosaur display without requesting Victoria and retries after a failed gallery load', async () => {
  const fetchJson = vi
    .fn((url: string) => Promise.resolve(new Response(readFileSync(url, 'utf8'))))
    .mockRejectedValueOnce(new Error('offline'));
  const preview = collectionPreview({ base: 'public/', fetchJson });
  const giant = preview('Argentinosaurus');
  expect(giant.textContent).toContain('La Plata');
  giant.querySelector<HTMLButtonElement>('.life-next-view')?.click();
  expect(giant.textContent).toContain('Plaza Huincul');
  expect(giant.querySelector('.source-direct')?.getAttribute('href')).toContain(
    'Argentinosaurus_Holotype',
  );
  expect(preview('Camarasaurus').textContent).toContain('AM F17743');
  expect(preview('Diprotodon').textContent).toContain('Marsupial skull');
  expect(preview('Qantassaurus').textContent).toContain('Mounted skeleton');
  expect(fetchJson).not.toHaveBeenCalled();
  const empty = preview('Koolasuchus');
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(empty.children).toHaveLength(0);
  const retry = preview('Koolasuchus');
  const absent = preview('No matching genus');
  await vi.waitFor(() => {
    expect(retry.textContent).toContain('Museums Victoria');
  });
  expect(absent.children).toHaveLength(0);
  expect(fetchJson).toHaveBeenCalledTimes(2);
});
