/**
 * What the deep-time stories of finds share on the globe and in their cards and passages: the
 * feathered animals' (#1575) and the flowering plants' (#1599). A marker to tap for each find
 * near the moment, drifting with its plate; the links to the papers its claims rest on; and the
 * anchor a find's passage opens, at its moment, the globe turned to where the plates had it.
 */

import type { FindMark, StoryFinds, StoryFindSite } from '../data/storyFinds';
import { placeAtAge } from '../data/storyFinds';
import { SURFACE_PRIORITY, type LayerFactory } from '../globe/layerHost';
import { SOURCES, type SourceId } from '../sources/registry';
import { MAPS_REACH_MA } from '../state/timeAxis';
import type { Anchor } from '../text/passages';
import { formatMa } from '../time/format';
import './storyFinds.css';

/** A claim and whose papers make it. */
export interface StoryClaim {
  readonly text: string;
  readonly sources: readonly SourceId[];
}

/** The sources claims rest on, as a card's links, each once. */
export function claimLinks(claims: readonly StoryClaim[]): { label: string; href: string }[] {
  const ids = [...new Set(claims.flatMap((claim) => claim.sources))];
  return ids.map((id) => ({ label: SOURCES[id].name, href: SOURCES[id].url }));
}

/** How a story's marks look and are picked. */
export interface FindMarksOptions<Find> {
  /** The layer's own class beside `find-marks`: "feather-marks". */
  readonly className: string;
  /** Reserve the whole name and lead it back to the site if shifted (#1597). */
  readonly spread?: boolean;
  /** The globe's data attribute saying how many are shown, or "off": "feathers". */
  readonly countKey: string;
  /** What a mark's pick starts with: "feather" makes `feather:<id>`. */
  readonly picks: string;
  readonly idOf: (find: Find) => string;
  readonly nameOf: (find: Find, site: StoryFindSite) => string;
  /** A mark's own classes beside `empire-label find-mark`: its colour. */
  readonly classOf: (find: Find) => string;
}

/**
 * A story's finds on the globe: a dot to tap for each, named beside it, `<picks>:<id>` when
 * picked; they drift with their plates. A layer on the globe's host (#379).
 */
export function findMarksLayer<Find>(
  options: FindMarksOptions<Find>,
): LayerFactory<readonly FindMark<Find>[] | null> {
  return (host) => {
    const layer = document.createElement('div');
    layer.className = `empire-labels find-marks ${options.className}`;
    host.container.append(layer);
    host.pickable(layer);
    // With the extinctions': both are deep time's finds, and layerHost.ts may not grow (#625).
    const pins = host.surfaceLabels(SURFACE_PRIORITY.extinctions, layer);
    let shownKey = '';

    return {
      update(marks) {
        const key = marks === null ? 'off' : marks.map(({ find }) => options.idOf(find)).join(' ');
        // The same finds as before (as time plays, they drift with their plates): moved.
        if (key === shownKey) {
          if (marks !== null) pins.move(marks.map(({ point }) => point));
          return;
        }
        shownKey = key;
        pins.show(
          marks?.map(({ find, site, point }) => {
            const name = options.nameOf(find, site);
            const element = document.createElement('button');
            element.type = 'button';
            element.dataset['atlasId'] = options.countKey + ':' + options.idOf(find);
            element.className = `empire-label find-mark ${options.classOf(find)}`;
            element.dataset['pick'] = `${options.picks}:${options.idOf(find)}`;
            const label = document.createElement('span');
            label.className = 'find-name';
            label.textContent = name;
            element.append(label);
            element.setAttribute('aria-label', `${name}: details`);
            if (options.spread === true) {
              const leader = document.createElement('span');
              leader.className = 'find-leader';
              element.append(leader);
              return { element, point, leader };
            }
            return { element, point };
          }) ?? null,
        );
        host.container.dataset[options.countKey] = marks === null ? 'off' : String(marks.length);
      },
    };
  };
}

/**
 * How argued a find is, where its mark and its dot show it (#1765): a dashed outline for one
 * disputed, a hollow, dashed one for one withdrawn; nothing for the rest.
 */
export type FindStanding = 'disputed' | 'withdrawn';

/** A find's standing as a class beside its colour: `is-disputed`, `is-withdrawn` or none. */
export function standingClass(standing: FindStanding | undefined): string {
  return standing === undefined ? '' : `is-${standing}`;
}

/** How far out a find's passage opens, Earth radii: a site and its surroundings. */
const DISTANCE = 2.2;

/**
 * A find's anchor: its moment with `layer` on, the globe at where the plates had it if they
 * did, and `pick` to open its card.
 */
export function findAnchor(
  data: StoryFinds,
  site: StoryFindSite,
  layer: string,
  pick: string,
): Anchor {
  const at = placeAtAge(data, site);
  // Older than the elevation maps, on all of Earth's history: the 540 Myr span stops at them.
  const scale = site.ma > MAPS_REACH_MA ? 'eons' : 'all';
  const moment = `layers=${layer}&ma=${String(site.ma)}&scale=${scale}`;
  const label = `${site.name}, ${formatMa(site.ma)}`;
  if (at === null) return { body: 'earth', label, view: moment, pick };
  const lat = at[0].toFixed(4);
  const lon = at[1].toFixed(4);
  return {
    body: 'earth',
    at: [Number(lat), Number(lon)],
    label,
    view: `${moment}&cam=${lat},${lon},${DISTANCE.toFixed(2)}`,
    pick,
  };
}
