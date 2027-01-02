/**
 * Every name in space, drawn by one rule (#2335). Each kind of thing offers the names it would
 * like shown, where they are in the scene; the board asks `nameRule.ts` which to draw and draws
 * only those, each a button in its own kind's layer. So there are never more buttons in the page
 * than the budget: names were once a phone's main cost (#631).
 *
 * Choosing reads the page (the controls' boxes, a new name's size), so it is not done on every
 * frame: at most a few times a second while the camera moves, less often when frames come
 * slowly, and once more when it rests. Between times the names drawn follow their marks.
 */

import { Vector3, type Matrix4 } from 'three';
import { placeLabel, translation } from '../../globe/labelWrites';
import type { LayerHost } from '../../globe/layerHost';
import type { Box } from '../../globe/spaceFrame';
import {
  chooseNames,
  mayName,
  nameBudget,
  type NameAsked,
  type NameKind,
  type NameSize,
} from './nameRule';
import { LY } from './topicLight';

/** A name a kind would like shown: what the rule asks, and where it is in the scene. */
export interface Offered extends Omit<NameAsked, 'x' | 'y'> {
  readonly kind: NameKind;
  readonly at: Vector3;
  /** What a tap picks (`data-pick`). */
  readonly pick?: string;
  /** Other `data-` attributes a tap is told by. */
  readonly data?: Readonly<Record<string, string>>;
  readonly opacity?: number;
}

/** One kind's names on the board. */
export interface NameSource {
  /** Offer these to the rule; null offers none. */
  offer(names: readonly Offered[] | null): void;
}

interface SourceOptions {
  readonly className: string;
  readonly labelClass: string;
  readonly testId: string;
  /** A layer the kind already has, for its names to go in; else one is made. */
  readonly layer?: HTMLElement;
}

interface Source {
  readonly layer: HTMLElement;
  readonly labelClass: string;
  readonly buttons: Map<string, HTMLButtonElement>;
  readonly sizes: Map<string, NameSize>;
  offered: readonly Offered[];
}

interface Shown {
  readonly at: Vector3;
  readonly button: HTMLButtonElement;
  /** From its mark to where its box starts, and to its middle line, CSS px. */
  readonly dx: number;
  readonly dy: number;
}

/** Names others draw, which count towards the budget: the bodies' markers, and a wide screen's
 * nebulae, each on its own leader. */
const NAMES_OF_OTHERS = '.space-marker, .neb-pin span';
/** The words on the part measured star by star count too, but give way themselves
 * (`measuredMark.ts`): were they in the way, they would keep the Sun's name from its place. */
const GIVES_WAY = '.measured-words';
/** A wide screen's nebulae, each a dot on its sight line (`nebulaMarkers.ts`): no name goes on one
 * (#2309). On a phone they are glints, or the open topic's own marks, named beside themselves. */
const DOTS = '.neb-map:not(.is-dots) .neb-pin i b';
/** What a name may not touch: the controls, the distance beside the zoom's knob (#2431), a wide screen's side panel (#2343), and names drawn
 * by others. */
const CONTROLS = `.hud, .bottom, .galaxy-topics, .galaxy-panel, .host-jump, .zoom-rail :is(button, input, .zoom-reading), .space-name:not(.ruled-name), ${NAMES_OF_OTHERS}, ${GIVES_WAY}`;
/** Milliseconds between choices while the camera moves, and when frames come slowly. */
const EVERY = 160;
const EVERY_SLOW = 480;
/** How long the zoom's names take to fade (`zoomRail.css`), and a little more, ms. */
const RAIL_FADE = 260;
/** A frame this long after the last, ms, is a slow one. */
const SLOW_FRAME = 90;

/** Where `node` is drawn, in the px of what starts at `origin`; null where it is not seen. */
export function boxSeen(node: HTMLElement, origin: DOMRect): Box | null {
  const box = node.getBoundingClientRect();
  if (box.width === 0 || box.height === 0) return null;
  // Not in every test's page (happy-dom): there, what has a box counts.
  const seen =
    typeof node.checkVisibility !== 'function' ||
    node.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  if (!seen) return null;
  return { x: box.left - origin.left, y: box.top - origin.top, w: box.width, h: box.height };
}

function boxesOf(container: HTMLElement): { taken: Box[]; dots: Box[]; markers: number } {
  const origin = container.getBoundingClientRect();
  const taken: Box[] = [];
  const dots: Box[] = [];
  let markers = 0;
  for (const node of container.ownerDocument.querySelectorAll<HTMLElement>(
    `${CONTROLS}, ${DOTS}`,
  )) {
    const box = boxSeen(node, origin);
    if (box === null) continue;
    if (node.matches(`${NAMES_OF_OTHERS}, ${GIVES_WAY}`)) markers += 1;
    if (node.matches(GIVES_WAY)) continue;
    (node.matches(DOTS) ? dots : taken).push(box);
  }
  return { taken, dots, markers };
}

/** Read a name's size where no reader or test finds it: in a layer of its own, never shown. */
function measure(
  source: Source,
  { name, kind }: Pick<NameAsked, 'name' | 'kind'>,
  probes: HTMLElement,
): NameSize {
  const had = source.sizes.get(name);
  if (had !== undefined) return had;
  const probe = document.createElement('button');
  probe.className = `space-name ${source.labelClass}`;
  probe.textContent = name;
  probe.dataset['nameKind'] = kind;
  probes.append(probe);
  const size = { width: probe.offsetWidth, height: probe.offsetHeight };
  probe.remove();
  source.sizes.set(name, size);
  return size;
}

function button(source: Source, name: string): HTMLButtonElement {
  const made = document.createElement('button');
  made.type = 'button';
  made.className = `space-name ruled-name ${source.labelClass}`;
  made.textContent = name;
  source.layer.append(made);
  return made;
}

function dress(made: HTMLButtonElement, { name, kind, pick, data, opacity }: Offered): void {
  // How far a name stands off its mark depends on what is marked (`blackHoleList.css`).
  made.dataset['nameKind'] = kind;
  if (made.textContent !== name) made.textContent = name;
  if (pick !== undefined) made.dataset['pick'] = pick;
  for (const [key, value] of Object.entries(data ?? {})) made.dataset[key] = value;
  const faded = opacity === undefined ? '' : String(opacity);
  if (made.style.opacity !== faded) made.style.opacity = faded;
}

function sameOffer(a: readonly Offered[], b: readonly Offered[]): boolean {
  return (
    a.length === b.length &&
    a.every((one, index) => {
      const other = b[index];
      if (other === undefined) return false;
      return (
        one.key === other.key &&
        one.name === other.name &&
        one.selected === other.selected &&
        one.topic === other.topic &&
        one.weight === other.weight &&
        one.opacity === other.opacity &&
        one.at.equals(other.at)
      );
    })
  );
}

class Board {
  readonly #host: LayerHost;
  readonly #sources: Source[] = [];
  readonly #probes: HTMLElement;
  #shown: Shown[] = [];
  #view = '';
  #dirty = false;
  #chosenAt = -Infinity;
  #frameAt = 0;
  #later: ReturnType<typeof setTimeout> | null = null;
  #rail: MutationObserver | null = null;

  constructor(host: LayerHost) {
    this.#host = host;
    this.#probes = document.createElement('div');
    this.#probes.className = 'empire-labels';
    this.#probes.inert = true;
    this.#probes.style.visibility = 'hidden';
    host.container.append(this.#probes);
    host.afterRender(() => {
      this.#frame();
    });
  }

  source(options: SourceOptions): NameSource {
    const layer = options.layer ?? document.createElement('div');
    if (options.layer === undefined) {
      layer.className = `empire-labels ${options.className}`;
      layer.dataset['testid'] = options.testId;
      this.#host.container.append(layer);
      this.#host.pickable(layer);
    }
    const source: Source = {
      layer,
      labelClass: options.labelClass,
      buttons: new Map(),
      sizes: new Map(),
      offered: [],
    };
    this.#sources.push(source);
    return {
      offer: (names) => {
        const next = names ?? [];
        // A kind may offer the same names at every frame: only a change asks for a new choice.
        if (sameOffer(source.offered, next)) return;
        source.offered = next;
        this.#dirty = true;
        this.#host.requestRender();
      },
    };
  }

  /** Where a point of the scene falls on screen, CSS px; null behind the camera. */
  #onScreen(at: Vector3, width: number, height: number): readonly [number, number] | null {
    const { camera } = this.#host;
    const seen = at.clone().applyMatrix4(camera.matrixWorldInverse);
    if (seen.z >= 0) return null;
    seen.applyMatrix4(camera.projectionMatrix);
    return [((1 + seen.x) * width) / 2, ((1 - seen.y) * height) / 2];
  }

  #frame(): void {
    const now = performance.now();
    const slow = now - this.#frameAt > SLOW_FRAME;
    this.#frameAt = now;
    const { camera, container } = this.#host;
    const view = [
      container.clientWidth,
      container.clientHeight,
      ...camera.matrixWorld.elements,
      ...camera.projectionMatrix.elements,
    ].join();
    const moved = view !== this.#view;
    this.#view = view;
    // Any frame late enough chooses again, moved or not: a control may have come or gone.
    if (now - this.#chosenAt >= (slow ? EVERY_SLOW : EVERY)) {
      this.#choose(now);
      return;
    }
    if (!moved && !this.#dirty) return;
    if (moved) this.#follow();
    // The camera may rest before the next choice is due: a frame then, to make it.
    if (this.#later !== null) return;
    this.#later = setTimeout(() => {
      this.#later = null;
      this.#host.requestRender();
    }, EVERY_SLOW);
  }

  /** A phone's zoom shows its stops' names for a moment after a move, then fades them: the room
   * they took is free again, with no frame to say so. Ask for one once they have faded. */
  #watchRail(): void {
    if (this.#rail !== null || typeof MutationObserver === 'undefined') return;
    const rail = this.#host.container.ownerDocument.querySelector('.zoom-rail');
    if (rail === null) return;
    this.#rail = new MutationObserver(() => {
      setTimeout(() => {
        this.#host.requestRender();
      }, RAIL_FADE);
    });
    this.#rail.observe(rail, { attributes: true, attributeFilter: ['data-labels-idle'] });
  }

  #choose(now: number): void {
    this.#chosenAt = now;
    this.#dirty = false;
    this.#watchRail();
    const { camera, container } = this.#host;
    const [width, height] = [container.clientWidth, container.clientHeight];
    const ly = camera.position.length() / LY;
    const asked: NameAsked[] = [];
    const from = new Map<string, { source: Source; offered: Offered }>();
    const marks = new Map<string, readonly [number, number]>();
    this.#sources.forEach((source, index) => {
      if (source.layer.hidden === true) return;
      for (const offered of source.offered) {
        const key = `${String(index)}:${offered.key}`;
        const one = { ...offered, key, x: 0, y: 0 };
        if (!mayName(one, ly)) continue;
        const on = this.#onScreen(offered.at, width, height);
        if (on === null) continue;
        asked.push({ ...one, x: on[0], y: on[1] });
        marks.set(key, on);
        from.set(key, { source, offered });
      }
    });
    const { taken, dots, markers } =
      asked.length === 0 ? { taken: [], dots: [], markers: 0 } : boxesOf(container);
    const drawn = chooseNames(asked, {
      ly,
      width,
      height,
      budget: Math.max(0, nameBudget(width) - markers),
      taken,
      dots,
      size: (one) => {
        const source = from.get(one.key)?.source;
        return source === undefined ? { width: 0, height: 0 } : measure(source, one, this.#probes);
      },
    });
    const kept = new Set<HTMLButtonElement>();
    this.#shown = drawn.flatMap(({ key, box, left }) => {
      const found = from.get(key);
      if (found === undefined) return [];
      const { source, offered } = found;
      const made = source.buttons.get(offered.key) ?? button(source, offered.name);
      source.buttons.set(offered.key, made);
      dress(made, offered);
      made.classList.toggle('is-left', left);
      placeLabel(made, translation(box.x, box.y + box.h / 2, 'translate(0, -50%)'));
      kept.add(made);
      const mark = marks.get(key) ?? [box.x, box.y + box.h / 2];
      // Where its mark is, for whoever asks where the thing itself is drawn: a name may lie
      // a line above or below it.
      if (offered.kind === 'magnetar')
        made.style.setProperty('--mark-offset', String(mark[1] - box.y - box.h / 2) + 'px');
      made.dataset['mark'] = `${String(Math.round(mark[0]))},${String(Math.round(mark[1]))}`;
      return [
        { at: offered.at, button: made, dx: box.x - mark[0], dy: box.y + box.h / 2 - mark[1] },
      ];
    });
    for (const source of this.#sources) {
      for (const [key, made] of source.buttons) {
        if (kept.has(made)) continue;
        made.remove();
        source.buttons.delete(key);
      }
      source.layer.dataset['named'] = String(source.buttons.size);
    }
  }

  /** Keep the names drawn beside their marks as the camera moves. */
  #follow(): void {
    const { clientWidth: width, clientHeight: height } = this.#host.container;
    for (const { at, button: made, dx, dy } of this.#shown) {
      const on = this.#onScreen(at, width, height);
      placeLabel(
        made,
        on === null ? null : translation(on[0] + dx, on[1] + dy, 'translate(0, -50%)'),
      );
    }
  }
}

const boards = new WeakMap<HTMLElement, Board>();

/** A kind's names on the one board of the globe `host` draws. */
export function nameSource(host: LayerHost, options: SourceOptions): NameSource {
  let board = boards.get(host.container);
  if (board === undefined) {
    board = new Board(host);
    boards.set(host.container, board);
  }
  return board.source(options);
}

/** A name at a place in a group's own space: the Galaxy's model, say. */
export interface RuledName extends Omit<Offered, 'at' | 'pick'> {
  readonly at: readonly [number, number, number];
}

/** A kind's names, each given where it is before the group's matrix; a tap picks
 * `${pickPrefix}:${key}`. */
export function ruledLabels(
  host: LayerHost,
  options: SourceOptions & { readonly pickPrefix: string },
): { show(found: readonly RuledName[] | null, matrix: Matrix4): void } {
  const source = nameSource(host, options);
  return {
    show(found, matrix) {
      source.offer(
        found?.map((one) => ({
          ...one,
          at: new Vector3(...one.at).applyMatrix4(matrix),
          pick: `${options.pickPrefix}:${one.key}`,
        })) ?? null,
      );
    },
  };
}
