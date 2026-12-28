/**
 * The curtain between two futures (#2405). While two paths are compared on the year's page, a
 * line hangs down the globe: left of it the globe wears the map of the path the years follow,
 * right of it the map of the path compared with it. Each side is named with its path and the
 * level of warming whose map it shows. The grip on the line moves it sideways, by hand or with
 * the arrow keys, to uncover more of either future; the globe turns under it as ever.
 */

import { latestLevel } from '../../data/warmingCrossings';
import type { WarmingLevels, WarmingMap } from '../../data/warmingLevels';
import { SCENARIO_LABELS, type ScenarioId, type WarmingLevel } from '../../data/warmingTypes';
import { needing } from '../../globe/layerCapabilities';
import type { GlobeLayer } from '../../globe/layerHost';
import { element } from '../../ui/dom';
import type { ClimateShown } from './shown';
import './curtain.css';

/** One side of the curtain: its path, and the level of its map; null where it has none yet. */
interface CurtainSide {
  readonly path: ScenarioId;
  readonly level: WarmingLevel | null;
}

export interface CurtainSides {
  readonly left: CurtainSide;
  readonly right: CurtainSide;
}

/** What two futures on the globe are made of: the other side's map, and the sides' names. */
interface TwoFutures {
  /** The map beyond the curtain: null for none there yet; undefined with no curtain. */
  readonly other: WarmingMap | null | undefined;
  /** Whether a map shows beyond the curtain. */
  readonly beyond: boolean;
  readonly sides: CurtainSides | null;
}

const WHOLE: TwoFutures = { other: undefined, beyond: false, sides: null };

/** What has the globe: the curtain hangs only over the field's map of the year's page. */
interface Showing {
  /** Whether the year's evidence is shown. */
  readonly year: boolean;
  /** The step of London's plan followed, whose map is the estuary's; null for none. */
  readonly step: number | null;
  /** Whether a row's own map has taken the field's place. */
  readonly row: boolean;
  /** How far the camera is from the Earth's middle, in Earth radii. */
  readonly distance: number;
}

/**
 * How far out the curtain still hangs, in Earth radii: beyond it the Moon comes into the view
 * (`bodies/moon.ts`) and the Earth is a small part of it, with space either side of the line.
 */
const CURTAIN_WITHIN = 12;

/**
 * The curtain for what is shown. The path compared shows the map of the highest level it has
 * passed by the year, as the first does.
 */
export function twoFutures(
  showing: Showing,
  shown: Pick<ClimateShown, 'scenario' | 'compare' | 'year'>,
  maps: {
    readonly index: WarmingLevels | null;
    readonly data: readonly WarmingMap[] | null;
    /** The map of the path the years follow, on the globe. */
    readonly map: WarmingMap | undefined;
  },
): TwoFutures {
  const { compare } = shown;
  const field = showing.year && showing.step === null && !showing.row;
  if (!field || compare === null || showing.distance > CURTAIN_WITHIN) return WHOLE;
  const level = maps.index === null ? null : latestLevel(maps.index, compare, shown.year);
  const other = maps.data?.find((entry) => entry.level === level) ?? null;
  // Before either path has a map there is nothing to hang a curtain between.
  if (other === null && maps.map === undefined) return WHOLE;
  return {
    other,
    beyond: other !== null,
    sides: {
      left: { path: shown.scenario, level: maps.map?.level ?? null },
      right: { path: compare, level: other?.level ?? null },
    },
  };
}

const mapOf = ({ level }: CurtainSide): string =>
  level === null ? 'no map yet' : `map at ${String(level)}°C`;

/** A side's name over the globe: its path, and under it the map it shows. */
function nameTag(side: 'left' | 'right') {
  const path = element('strong');
  const map = element('span');
  const root = element('p', { class: `curtain-name is-${side}`, 'data-side': side }, path, map);
  return {
    root,
    show(shown: CurtainSide): void {
      path.textContent = `${SCENARIO_LABELS[shown.path]} path`;
      map.textContent = mapOf(shown);
    },
  };
}

/** How far across the free space the line hangs when first drawn: down the globe's middle. */
const MIDDLE = 0.5;
/** Room a name needs beside itself, px: the gap to the knob on the line, and to the edge. */
const NAME_ROOM = 32;
/** How far down the free space the grip sits, as in curtain.css: below the globe's middle. */
const GRIP_AT = 0.78;
/** Half the knob drawn on the line, px: how far the grip stops short of what covers the globe. */
const HALF_KNOB = 16;
/** The room across the free space is sounded in hundredths of its width. */
const STEPS = 100;

/** The stretch the grip can travel, as shares of the free width. */
interface Reach {
  readonly from: number;
  readonly to: number;
}

/**
 * How far the grip can go either way of the middle and still be seen and held. A panel over the
 * globe (the one at the left of a wide screen, the rail at its right) stops it at the panel's
 * edge: under a panel it could not be taken hold of again. `clear` says whether nothing covers
 * the curtain at a point. With the middle itself covered, the grip stays there.
 */
function reachOf(box: DOMRect, clear: (x: number, y: number) => boolean): Reach {
  const y = box.top + box.height * GRIP_AT;
  // Within the box: past its far edge is past the screen's, where there is nothing to find.
  const open = (step: number): boolean =>
    clear(Math.min(box.right - 1, box.left + (step / STEPS) * box.width), y);
  const half = STEPS / 2;
  if (!open(half)) return { from: MIDDLE, to: MIDDLE };
  let from = half;
  while (from > 0 && open(from - 1)) from -= 1;
  let to = half;
  while (to < STEPS && open(to + 1)) to += 1;
  // Where something stops it, the whole knob stays clear of it.
  const inset = box.width > 0 ? HALF_KNOB / box.width : 0;
  return {
    from: from === 0 ? 0 : Math.min(MIDDLE, from / STEPS + inset),
    to: to === STEPS ? 1 : Math.max(MIDDLE, to / STEPS - inset),
  };
}

function build() {
  const left = nameTag('left');
  const right = nameTag('right');
  // A slider across the room the grip can travel: only its knob takes the pointer (curtain.css),
  // so the globe under the rest of it turns as ever.
  const grip = element('input', {
    type: 'range',
    class: 'curtain-grip',
    min: '0',
    max: String(STEPS),
    step: '1',
    'aria-label': 'Curtain between the two paths',
  });
  const root = element(
    'div',
    { class: 'futures-curtain', 'data-testid': 'futures-curtain', hidden: '' },
    element('div', { class: 'curtain-line' }, element('span', { class: 'curtain-knob' }, '‹ ›')),
    left.root,
    right.root,
    grip,
  );
  return { root, grip, left, right };
}

export const curtainLayer = needing(['curtainAt'], (host): GlobeLayer<CurtainSides | null> => {
  const { root, grip, left, right } = build();
  host.container.append(root);
  let share = MIDDLE;
  let reach: Reach = { from: 0, to: 1 };
  /** Whether nothing covers the curtain at a point: what is found there is the curtain itself. */
  const clear = (x: number, y: number): boolean => {
    const over = document.elementFromPoint(x, y);
    return over === null || root.contains(over);
  };

  /** Hang the line `share` of the way across the free space, and tell the globe where that is. */
  function place(): void {
    const style = getComputedStyle(host.container);
    const free = Number.parseFloat(style.getPropertyValue('--free-left')) || 0;
    const width = host.container.clientWidth - free;
    root.style.setProperty('--at', String(share));
    // A side too narrow for its name goes without: the name would be cut, or cross the line.
    const room = (side: number): number => side * width - NAME_ROOM;
    left.root.classList.toggle('is-cut', room(share - reach.from) < left.root.offsetWidth);
    right.root.classList.toggle('is-cut', room(reach.to - share) < right.root.offsetWidth);
    host.curtainAt(free + share * width);
  }

  /** Measure how far the grip can travel, keep the line within that, and hang it. */
  function fit(): void {
    if (root.hidden === true) return;
    // While it is sounded the curtain takes the pointer, so that what is found at a point is
    // the curtain wherever nothing lies over it.
    root.style.pointerEvents = 'auto';
    reach = reachOf(root.getBoundingClientRect(), clear);
    root.style.removeProperty('pointer-events');
    root.style.setProperty('--from', String(reach.from));
    root.style.setProperty('--to', String(reach.to));
    // The line keeps its place where it can; the grip's own knob is put on it.
    share = Math.min(reach.to, Math.max(reach.from, share));
    const span = reach.to - reach.from;
    const along = span > 0 ? (share - reach.from) / span : MIDDLE;
    grip.value = String(Math.round(along * STEPS));
    place();
  }

  /** The line goes where the grip is, along the room it can travel. */
  function taken(): void {
    share = reach.from + (Number(grip.value) / STEPS) * (reach.to - reach.from);
    place();
  }

  grip.addEventListener('input', taken);
  // The room changes with the window and with the panels (`shell/layout.ts`, `ui/globePanels.ts`).
  addEventListener('resize', fit);
  document.addEventListener('free-space', fit);
  document.addEventListener('panels-placed', fit);

  let said = '';
  return {
    update(sides) {
      const was = root.hidden === true;
      root.hidden = sides === null;
      if (sides === null) {
        if (!was) host.curtainAt(null);
        return;
      }
      left.show(sides.left);
      right.show(sides.right);
      const names = [sides.left, sides.right].map(
        (side) => `${SCENARIO_LABELS[side.path]} path, ${mapOf(side)}`,
      );
      const saying = `${String(names[0])} on the left; ${String(names[1])} on the right`;
      // Only what changed is laid out again: this runs with every turn of the globe.
      if (!was && saying === said) return;
      said = saying;
      grip.setAttribute('aria-valuetext', saying);
      fit();
    },
    dispose() {
      removeEventListener('resize', fit);
      document.removeEventListener('free-space', fit);
      document.removeEventListener('panels-placed', fit);
      host.curtainAt(null);
      root.remove();
    },
  };
});
