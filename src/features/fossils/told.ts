/**
 * What is told of the fossils: a cell's finds, or a site of the genus ringed (#309). A tap flies to
 * one, and it is told of in the corner of the view. The fossil explorer, a page of its own, tells
 * of them in its own reader.
 */

import { fossilCard, type FossilCell, type Fossils, type FossilsAt } from '../../data/fossils';
import { isLineageGroup } from '../../data/lineages';
import { loadPictures, type Pictures } from '../../data/pictures';
import { fromAFossil } from '../../explore/related';
import { loadOnce } from '../../state/loadOnce';
import { layerTurned } from '../../state/viewState';
import { openAustralianMuseums } from '../../ui/australianMuseums';
import { withDating } from '../../ui/datingSteps';
import type { MarkerCardContent } from '../../ui/markerCard';
import { markerTeller, type MarkerTeller } from '../../ui/told/markers';
import { showOnly } from '../datedOnly';
import type { Capabilities, FeatureContext } from '../feature';
import { fossilDating } from './dating';
import type { LineageSite } from './mapRecords';

/** How near a tap takes the camera, Earth radii from its centre: a cell of 5° and the land round it. */
const NEAR = 1.5;

export const FOSSIL_NEEDS = ['cards', 'tree', 'camera', 'timeline'] as const;
type Context = FeatureContext<(typeof FOSSIL_NEEDS)[number]>;
type Unfold = Capabilities['cards']['unfold'];

/** What shows now. */
export interface FossilsNow {
  readonly fossils: Fossils | null;
  readonly at: FossilsAt | null;
  /** The sites of the genus ringed. */
  readonly sites: readonly LineageSite[];
  /** The moment, millions of years ago, for the time ladder. */
  readonly ma: number;
  readonly temperatureOn: boolean;
}

/** Where a cell or a site is told of. */
interface Teller {
  /** A step within its story (how it was dated), or the way back from one. */
  readonly show: (card: MarkerCardContent) => void;
  /** Into the tree from it, where the view can. */
  readonly unfold: Unfold;
  /** Only what one method dated was asked for: it is seen among the others. */
  readonly rise: () => void;
}

export interface FossilTeller extends Pick<MarkerTeller, 'go' | 'keep' | 'again'> {
  /** In the fossil explorer's reader. */
  readonly read: (key: string) => void;
  /** The explorer's reader has closed. */
  readonly unread: () => void;
}

export const cellKey = ({ group, latitude, longitude }: FossilCell): string =>
  [group, latitude, longitude].join(':');

/** Into the tree from a cell; the full dated catalogue stays reachable apart from it. */
function routes(
  tree: Context['tree'],
  cell: FossilCell,
  unfold: Unfold,
): Pick<MarkerCardContent, 'action' | 'related'> {
  const { group } = cell;
  const genus = cell.genera[0]?.[0];
  if (!isLineageGroup(group) || genus === undefined) return {};
  const catalogue = {
    label: genus + ' on the tree through time',
    run: () => {
      tree.openLineages(group, genus);
    },
  };
  if (!unfold) return { action: catalogue };
  return {
    action: {
      label: 'Enter the tree through ' + genus,
      run: () => {
        unfold(group, genus, cell);
      },
    },
    related: [
      { ...catalogue, explain: 'Explore the full group and its fossil record through time.' },
    ],
  };
}

/** What a cell leads on to besides the tree: the climate of its time (#731), and the collections. */
function onward(
  context: Context,
  cell: FossilCell,
  temperatureOn: boolean,
): NonNullable<MarkerCardContent['related']> {
  const genus = cell.genera[0]?.[0];
  return [
    ...fromAFossil(temperatureOn).map((step) => ({
      ...step,
      run: () => {
        context.change((state) => layerTurned(state, 'temperature', true));
      },
    })),
    {
      label: 'Search fossil collections' + (genus === undefined ? '' : ' for ' + genus),
      explain: 'Find collection records by name, including specimens from other sites.',
      run: () => {
        openAustralianMuseums(context, genus);
      },
    },
  ];
}

/** What is told of a cell, with how its finds were dated (#1485): by the rock each was found in. */
function cellTold(
  context: Context,
  cell: FossilCell,
  now: () => FossilsNow,
  pictures: Pictures | null,
  into: Teller,
): MarkerCardContent | null {
  const { fossils, at, temperatureOn } = now();
  if (fossils === null || at === null) return null;
  const { action, related = [] } = routes(context.tree, cell, into.unfold);
  const content: MarkerCardContent = {
    ...fossilCard(fossils, cell, at, pictures),
    fossilAge: `${String(at.from)}–${String(at.to)} Ma`,
    related: [...related, ...onward(context, cell, temperatureOn)],
    ...(action ? { action } : {}),
  };
  const only = showOnly(context);
  return withDating(
    content,
    {
      ...fossilDating(cell.count, () => cellTold(context, cell, now, pictures, into) ?? content),
      only: (method) => {
        only(method);
        into.rise();
      },
      now: () => now().ma * 1e6,
    },
    into.show,
  );
}

/** The fossil explorer's reader: the card open in it, told again once its picture is known. */
function explorerReader(
  { cards }: Context,
  cardOf: (key: string, into: Teller) => MarkerCardContent | null,
): Pick<FossilTeller, 'read' | 'again' | 'unread'> {
  let reading: string | null = null;
  // Whether it has opened a dating method's: a picture coming leaves it be.
  let aside = false;
  const into: Teller = {
    show(card) {
      aside = reading === null || card.title !== cardOf(reading, into)?.title;
      cards.show(card);
    },
    unfold: cards.unfold,
    rise: () => undefined,
  };
  return {
    read(key: string): void {
      const card = cardOf(key, into);
      if (card === null) return;
      cards.atlas?.select(key);
      [reading, aside] = [key, false];
      cards.show(card);
    },
    again(): void {
      const card = reading === null || aside || !cards.open() ? null : cardOf(reading, into);
      if (card !== null) cards.show(card);
    },
    unread(): void {
      reading = null;
    },
  };
}

export function fossilTeller(context: Context, now: () => FossilsNow): FossilTeller {
  const { cards } = context;
  // The genera's pictures, loaded when the first cell is told of, and told when they come.
  const pictures = loadOnce<Pictures>({
    fetch: () => loadPictures(`${context.base}data/fossil-pictures.json`, context.fetchJson),
    what: 'the fossils’ pictures',
    retryInNotice: true,
    context: {
      ...context,
      refresh() {
        corner.again();
        reader.again();
      },
    },
  });

  function cardOf(key: string, into: Teller): MarkerCardContent | null {
    const { at, sites } = now();
    const site = sites.find(({ id }) => id === key);
    if (site !== undefined) return site.card(into.unfold);
    const cell = at?.cells.find((each) => cellKey(each) === key);
    if (cell === undefined) return null;
    pictures.want();
    return cellTold(context, cell, now, pictures.value(), into);
  }

  const { unfold } = cards;
  const corner = markerTeller('fossil', context, {
    card: (key) => cardOf(key, inCorner),
    near: () => NEAR,
    // How many there are, where the land lay then, and the genera found most.
    inSight: 3,
  });
  const inCorner: Teller = {
    show: corner.show,
    // The tree stands where the fossils were told of.
    unfold:
      unfold &&
      ((group, genus, where) => {
        corner.leave();
        unfold(group, genus, where);
      }),
    rise: corner.rise,
  };
  const reader = explorerReader(context, cardOf);

  return {
    go(key) {
      const gone = corner.go(key);
      if (gone) cards.atlas?.select(key);
      return gone;
    },
    keep: corner.keep,
    again: corner.again,
    read: reader.read,
    unread: reader.unread,
  };
}
