/**
 * One rule for which names show in space, from the whole Galaxy in to the stars round the Sun
 * (#2335). Each kind of thing used to place its own names by its own rule, and together they
 * covered the picture and one another. Now every kind asks here:
 *
 * - **A budget**: at most 6 names on a phone and 12 on a wide screen.
 * - **A priority**: the thing picked; then the Sun and Sagittarius A*; then the open topic's own
 *   in view; then the best of what is left, a kind at a time in turn.
 * - **No touching**: a name that would touch another name or a control is not drawn.
 * - **A range of distances for each kind**: which kinds may be named from how far.
 * - **Proper names first**: a catalogue number is never a resting name. It stays in its list and
 *   on its card, and shows in space only for the thing picked or the topic open.
 *
 * Every name not drawn is still in its topic's list. `nameBoard.ts` draws what this chooses.
 *
 * Pure.
 */

import { clearOf, type Box } from '../../globe/spaceFrame';

/** The kinds of thing named in space, in the order they take turns for the room left. */
export const NAME_KINDS = [
  'sun',
  'centre',
  'arm',
  'star',
  'magnetar',
  'system',
  'black-hole',
  'nebula',
  'figure',
  'patch',
] as const;
export type NameKind = (typeof NAME_KINDS)[number];

/** Below this width, CSS px, the screen is a phone's. */
const PHONE_BELOW = 650;
/** The most names at once: on a phone, and on a wide screen. */
export const NAME_BUDGET = { phone: 6, wide: 12 } as const;

/** The most names a screen `width` px wide may show. */
export function nameBudget(width: number): number {
  return width < PHONE_BELOW ? NAME_BUDGET.phone : NAME_BUDGET.wide;
}

/**
 * From how far each kind may be named: the camera's distance from Earth, light-years, nearest and
 * farthest. The stars and their planets belong to the neighbourhood; the Galaxy's parts to the
 * view of it whole.
 */
const NAMED_FROM: Readonly<Record<NameKind, readonly [number, number]>> = {
  sun: [0.5, Infinity],
  centre: [300, Infinity],
  arm: [10_000, Infinity],
  star: [0.5, 3000],
  magnetar: [4000, Infinity],
  system: [0.5, 300],
  'black-hole': [300, Infinity],
  nebula: [600, 400_000],
  figure: [0, Infinity],
  // The part measured star by star (`measuredMark.ts`), where its mark shows.
  patch: [4600, 404_000],
};

/** Whether `kind` may be named with the camera `ly` light-years from Earth. */
export function inRange(kind: NameKind, ly: number): boolean {
  const [near, far] = NAMED_FROM[kind];
  return ly >= near && ly <= far;
}

/** A catalogue's letters, then its number: HD 145377, GJ 338 B, TOI-700, BD+05 1668, NGC 3372. */
const NUMBERED = /^[A-Za-z]{1,6}[ -]?[+-]?\d[\w.+-]*( \d+)?( [A-Za-z]{1,2})?$/;
/** A Flamsteed number in a constellation: 55 Cnc, 61 Vir. */
const FLAMSTEED = /^\d+ [A-Z][A-Za-z]{2}\b/;
/** A Bayer letter, shortened, in a constellation: omi UMa, psi1 Dra, alf Cen B. */
const BAYER = /^[a-z]{2,3}\d? [A-Z][A-Za-z]{2}( [A-D])?$/;
/** A variable star's letters in a constellation: AU Mic, YZ Cet. */
const VARIABLE = /^[A-Z]{2} [A-Z][a-z]{2}$/;

/**
 * Whether `name` is a place in a catalogue and not a name of its own: a catalogue's number, or a
 * star's letter or number within its constellation as catalogues shorten it.
 */
export function isCatalogueNumber(name: string): boolean {
  const text = name.trim();
  return [NUMBERED, FLAMSTEED, BAYER, VARIABLE].some((pattern) => pattern.test(text));
}

/** A name asked for: what it is, its words, and where its mark is on screen, CSS px. */
export interface NameAsked {
  readonly key: string;
  readonly kind: NameKind;
  readonly name: string;
  readonly x: number;
  readonly y: number;
  /** The thing picked: named first, whatever its kind's range, and by its catalogue number too. */
  readonly selected?: boolean;
  /** One of the open topic's own: named before the rest, by its catalogue number too. */
  readonly topic?: boolean;
  /** Among its kind, the higher first: the brighter, or the nearer. */
  readonly weight?: number;
}

/** A name's size on screen, CSS px, measured where it is drawn. */
export interface NameSize {
  readonly width: number;
  readonly height: number;
}

/** The screen names go on. */
export interface NameView {
  /** The camera's distance from Earth, light-years. */
  readonly ly: number;
  readonly width: number;
  readonly height: number;
  /** The most names: `nameBudget`, less those already drawn by others. */
  readonly budget: number;
  /** What a name may not touch: the controls, and names drawn by others. */
  readonly taken: readonly Box[];
  /** Marks drawn by others, a wide screen's nebulae: no name goes on one (#2309), but those the
   * rule always draws, the Sun's, the centre's and the one picked, which keep their places. */
  readonly dots?: readonly Box[];
  /** The size of a name's words, read only for those that reach their turn. */
  size(asked: NameAsked): NameSize;
}

/** A name to draw: its box, and whether it lies left of its mark. */
export interface NameDrawn {
  readonly key: string;
  readonly box: Box;
  readonly left: boolean;
}

/** How near two names, or a name and a control, may come without touching, CSS px. */
export const NAME_GAP = 4;

/** Whether the rule lets `asked` be named at all from `ly`: its range, and a name of its own. */
export function mayName(asked: NameAsked, ly: number): boolean {
  if (asked.selected === true) return true;
  if (!inRange(asked.kind, ly)) return false;
  return asked.topic === true || !isCatalogueNumber(asked.name);
}

function byWeight(a: NameAsked, b: NameAsked): number {
  return (b.weight ?? 0) - (a.weight ?? 0);
}

/** What is left, a kind at a time in turn, each kind's best first. */
function inTurn(rest: readonly NameAsked[]): NameAsked[] {
  const queues = NAME_KINDS.map((kind) => rest.filter((asked) => asked.kind === kind)).filter(
    (queue) => queue.length > 0,
  );
  const order: NameAsked[] = [];
  for (let round = 0; order.length < rest.length; round++) {
    for (const queue of queues) {
      const next = queue[round];
      if (next !== undefined) order.push(next);
    }
  }
  return order;
}

/** Those the rule lets be named from `ly`, in the order they get room. */
export function nameOrder(asked: readonly NameAsked[], ly: number): NameAsked[] {
  const seen = new Set<string>();
  const may = asked.filter((one) => {
    if (seen.has(one.key) || !mayName(one, ly)) return false;
    seen.add(one.key);
    return true;
  });
  const first = may.filter((one) => one.selected === true);
  const left = may.filter((one) => one.selected !== true);
  const always = left.filter(({ kind }) => kind === 'sun' || kind === 'centre');
  const others = left.filter(({ kind }) => kind !== 'sun' && kind !== 'centre');
  return [
    ...first,
    ...always.sort((a, b) => NAME_KINDS.indexOf(a.kind) - NAME_KINDS.indexOf(b.kind)),
    ...others.filter((one) => one.topic === true).sort(byWeight),
    ...inTurn(others.filter((one) => one.topic !== true).sort(byWeight)),
  ];
}

/** `box` with the gap round it. */
function padded({ x, y, w, h }: Box): Box {
  return { x: x - NAME_GAP, y: y - NAME_GAP, w: w + 2 * NAME_GAP, h: h + 2 * NAME_GAP };
}

/** Whether a name drawn at `box` touches nothing in `taken`, with the gap between them. */
export function hasRoom(box: Box, taken: readonly Box[]): boolean {
  return clearOf(padded(box), taken);
}

/** Where a name goes beside its mark: to the right, or to the left where the right is taken;
 * failing both, the same a line above, then a line below. */
function fit(asked: NameAsked, size: NameSize, view: NameView, taken: readonly Box[]) {
  const line = size.height + NAME_GAP;
  for (const lift of [0, -line, line]) {
    const y = asked.y - size.height / 2 + lift;
    for (const left of [false, true]) {
      const box = { x: left ? asked.x - size.width : asked.x, y, w: size.width, h: size.height };
      const inView =
        box.x >= 0 && box.y >= 0 && box.x + box.w <= view.width && box.y + box.h <= view.height;
      if (inView && hasRoom(box, taken)) return { box, left };
    }
  }
  return null;
}

/**
 * The names to draw of those asked for: in the rule's order, each beside its mark where it
 * touches nothing drawn before it, until the budget is spent.
 */
export function chooseNames(asked: readonly NameAsked[], view: NameView): NameDrawn[] {
  const taken = [...view.taken];
  const dots = view.dots ?? [];
  const drawn: NameDrawn[] = [];
  const ordered = nameOrder(asked, view.ly);
  // From most directions the magnetar lies right beside Sagittarius A*.
  // Give its dot room when choosing which side the centre's name goes on.
  const star = ordered.find((one) => one.kind === 'magnetar');
  for (const one of ordered) {
    if (drawn.length >= view.budget) break;
    const onScreen = one.x >= 0 && one.x <= view.width && one.y >= 0 && one.y <= view.height;
    if (!onScreen) continue;
    const always = one.selected === true || one.kind === 'sun' || one.kind === 'centre';
    const size = view.size(one);
    const clear =
      one.kind === 'centre' && star
        ? fit(one, size, view, [...taken, { x: star.x - 5, y: star.y - 5, w: 10, h: 10 }])
        : null;
    const place = clear ?? fit(one, size, view, always ? taken : [...taken, ...dots]);
    if (place === null) continue;
    taken.push(place.box);
    drawn.push({ key: one.key, ...place });
  }
  return drawn;
}
