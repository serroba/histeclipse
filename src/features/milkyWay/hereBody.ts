/**
 * "Here" in the Galaxy's drawer (#2334): what a tap on the Galaxy found (`hereSearch.ts`), kind
 * by kind. Each kind says how many there are in the patch, lists the best known of them, and
 * ends with the way on: its topic, where the whole list is, or for the stars the way in among
 * them.
 */

import type { GalaxyTopic } from '../../state/slices/galaxy';
import { element } from '../../ui/dom';
import { rowButton, rowList, type GalaxyRow } from './galaxyRows';
import type { HereFound } from './hereSearch';

/** What a tap on the Galaxy found: the lines of each kind. */
export type GalaxyFound = HereFound<GalaxyTopic, GalaxyRow>;

/** Where the Galaxy is pointed at with a mouse, not a finger. */
const MOUSE = '(hover: hover) and (pointer: fine)';

/** How many of a kind are listed: the rest are a tap away, in its topic. */
const LISTED = 3;

/** What each kind is called by its number, and the line that leads to all of it. */
const KINDS: Readonly<
  Record<GalaxyTopic, { readonly one: string; readonly many: string; readonly all: GalaxyRow }>
> = {
  stars: {
    one: 'star',
    many: 'stars',
    // The stars have no list: the way on is in among those measured one by one.
    all: {
      name: 'Nearby stars',
      kind: 'measured',
      note: 'Go in among the stars measured one by one',
      to: { 'data-pick': 'galaxy:nearby' },
    },
  },
  'black-holes': {
    one: 'black hole',
    many: 'black holes',
    all: { name: 'All black holes', kind: 'giant', note: 'The whole list, in the Galaxy' },
  },
  nebulae: {
    one: 'nebula',
    many: 'nebulae',
    all: { name: 'All nebulae', kind: 'nebula', note: 'The whole list, nearest first' },
  },
  planets: {
    one: 'star with planets',
    many: 'stars with planets',
    all: { name: 'All stars with planets', kind: 'planets', note: 'The whole list, nearest first' },
  },
  arms: {
    one: 'arm',
    many: 'arms',
    all: { name: 'All arms', kind: 'arm', note: 'The whole list, nearest first' },
  },
};

/** "1 nebula", "82 black holes". */
export function counted(kind: GalaxyTopic, count: number): string {
  const { one, many } = KINDS[kind];
  return `${count.toLocaleString('en')} ${count === 1 ? one : many}`;
}

/** The list, and how to fill it; `open` a kind's topic from its last line. */
export function hereBody(open: (topic: GalaxyTopic) => void): {
  readonly root: HTMLElement;
  fill(found: GalaxyFound): void;
} {
  const root = element('div', { class: 'galaxy-here galaxy-rows', hidden: '' });
  return {
    root,
    fill({ groups }) {
      const said = element(
        'p',
        { class: 'galaxy-drawer-said' },
        // A mouse has no finger's width: its patch is the same, said in its own words.
        window.matchMedia(MOUSE).matches
          ? 'What the ring holds: all there is close to where you clicked.'
          : 'What the ring holds: all there is within a finger’s width of your tap.',
      );
      const lists = groups.flatMap(({ kind, count, members }) => {
        const all = rowButton(KINDS[kind].all);
        all.dataset['hereAll'] = kind;
        // A line with no place of its own to go opens its kind's topic.
        if (KINDS[kind].all.to === undefined)
          all.addEventListener('click', () => {
            open(kind);
          });
        return [
          element('h3', {}, counted(kind, count)),
          rowList([...members.slice(0, LISTED).map(rowButton), all]),
        ];
      });
      root.replaceChildren(said, ...lists);
    },
  };
}
