/**
 * What the extraction layers share (#2076): where the Earth is in the scene, and names that float
 * at places in it, hidden behind the Earth and where they would cover a name before them.
 *
 * Three.js and DOM glue.
 */

import { Object3D, Quaternion, Vector3 } from 'three';

import type { LayerCore } from '../../globe/layerHost';

/** The Earth's centre and the way its axis points, in the scene, read each frame. */
export interface EarthAnchor {
  centre(target: Vector3): Vector3;
  /** The Earth's radius in scene units. */
  radius(): number;
  /** Turns the scene's up onto the Earth's axis, without its spin. */
  upright(target: Quaternion): Quaternion;
}

const UP = new Vector3(0, 1, 0);

/** Pixels a panel takes of the page's `edge`, as the page's layout says; none if it does not. */
export function taken(container: HTMLElement, edge: 'top' | 'bottom'): number {
  const app = container.closest<HTMLElement>('#app');
  return parseFloat(app?.style.getPropertyValue(`--free-${edge}`) ?? '') || 0;
}

export function earthAnchor(host: LayerCore): EarthAnchor {
  const anchor = new Object3D();
  anchor.name = 'extraction-anchor';
  const pole = new Object3D();
  pole.position.set(0, 1, 0);
  host.onEarth.add(anchor, pole);
  const turn = new Quaternion();
  const axis = new Vector3();
  const centre = new Vector3();
  const top = new Vector3();
  return {
    centre: (target) => anchor.getWorldPosition(target),
    radius: () => pole.getWorldPosition(top).distanceTo(anchor.getWorldPosition(centre)),
    upright(target) {
      anchor.getWorldQuaternion(turn);
      axis.copy(UP).applyQuaternion(turn);
      return target.setFromUnitVectors(UP, axis);
    },
  };
}

/** A name at a place in the scene. */
export interface FloatingName {
  readonly text: string;
  readonly at: Vector3;
  /** Extra class names, for its look. */
  readonly kind?: string;
  /** Its colour, when it is named for a line of that colour. */
  readonly colour?: string;
  /**
   * May stand a few lines above or below its place, where it would cover another name; `down`,
   * below first, for names given from the top of a stack to its foot (#2186); `near`, by half a
   * line at most, for the name of the very place it is at (#2077).
   */
  readonly shifts?: boolean | 'down' | 'up' | 'near';
  /** How far from the screen's right edge it ends at most, pixels, where the buttons' room is too little. */
  readonly aside?: number;
  /** On portrait phones keep the figure away from the pin, paths and cube button. */
  readonly caption?: 'top' | 'bottom';
  /** Set, it ends at its place, instead of starting there. */
  readonly ends?: boolean;
  /** Set, it lies over the Earth: shown though its place is behind the near side. */
  readonly over?: boolean;
  /** Set, it stands over the panel at the page's foot, where its place would put it under. */
  readonly lifts?: boolean;
  /** Set, it is hidden where its place is off the screen, instead of kept at the edge. */
  readonly inView?: boolean;
  /** Set, a dot marks its place (`is-mine`): hidden where it could not stand right beside it. */
  readonly pinned?: boolean;
  /** Set, its place is on the ground: hidden near the Earth's edge, where the ground is seen edge on. */
  readonly grounded?: boolean;
}

/** Where a name that may shift is tried, in its own heights from its place: nearest first. */
const SHIFTS = [0, -1, 1, -2, 2, -3, 3];
/** A place's own name stays by it: further off it would name another. */
const SHIFTS_NEAR = [0, -0.5, 0.5];
const SHIFTS_DOWN = [0, 1, 2, 3, 4, -1, -2, -3];

function shiftsOf({ shifts }: FloatingName): readonly number[] {
  if (shifts === 'up') return [0, -1, -2, -3, -4, -5];
  if (shifts === 'down') return SHIFTS_DOWN;
  if (shifts === 'near') return SHIFTS_NEAR;
  return shifts === true ? SHIFTS : [0];
}

const toPoint = new Vector3();
const toCentre = new Vector3();

/** Whether the Earth stands between the eye and a point. */
function behindEarth(
  eye: Vector3,
  at: Vector3,
  earth: { readonly centre: Vector3; readonly radius: number },
): boolean {
  toPoint.copy(at).sub(eye);
  const distance = toPoint.length();
  toPoint.normalize();
  toCentre.copy(earth.centre).sub(eye);
  const along = toCentre.dot(toPoint);
  if (along < 0 || along > distance) return false;
  return toCentre.lengthSq() - along * along < earth.radius * earth.radius * 0.98;
}

/** The least the ground at a name's place faces the eye, the cosine of the angle between them. */
const FACES = 0.25;

/** Whether the ground at a point is seen edge on, or not at all. */
function edgeOn(eye: Vector3, at: Vector3, centre: Vector3): boolean {
  toPoint.copy(eye).sub(at).normalize();
  toCentre.copy(at).sub(centre).normalize();
  return toPoint.dot(toCentre) < FACES;
}

/**
 * The boxes each set of names took in the last frame, on each globe, in the order the sets were
 * made: two layers' names on at once keep clear of each other, the first made first.
 */
const taking = new WeakMap<HTMLElement, (readonly number[])[][]>();

/** A name shown, with its size once measured. */
interface Shown {
  readonly name: FloatingName;
  readonly element: HTMLElement;
  width: number;
  height: number;
}

/** Pixels a name that lifts keeps over the panel at the page's foot. */
const OVER_FOOT = 6;

/** How far from the screen's right edge a name ends at most, pixels: the zoom buttons' room. */
const EDGE = 72;

/** Whether two boxes, left, top, right and bottom, cover each other. */
export function overlaps(a: readonly number[], b: readonly number[]): boolean {
  const [ax0 = 0, ay0 = 0, ax1 = 0, ay1 = 0] = a;
  const [bx0 = 0, by0 = 0, bx1 = 0, by1 = 0] = b;
  return ax0 < bx1 && bx0 < ax1 && ay0 < by1 && by0 < ay1;
}

/** Its size, measured the first time it is shown. */
function measured(each: Shown): Shown {
  if (each.width === 0) {
    each.element.hidden = false;
    each.width = each.element.offsetWidth;
    each.height = each.element.offsetHeight;
  }
  return each;
}

/** The box a name takes, clear of those taken before it; none if it would cover one. */
function clearOf(
  each: Shown,
  [x, y]: readonly [number, number],
  sets: readonly (readonly (readonly number[])[])[],
): readonly number[] | undefined {
  for (const shift of shiftsOf(each.name)) {
    const middle = y + shift * each.height;
    const box = [x, middle - each.height / 2, x + each.width + 8, middle + each.height / 2];
    if (!sets.some((set) => set.some((other) => overlaps(box, other)))) return box;
  }
  return undefined;
}

/** Clamp projected labels to the map. On portrait screens paths end above the year bar. */
function fitName(
  each: Shown,
  container: HTMLElement,
  screen: Vector3,
  width: number,
  height: number,
): [number, number] | null {
  const place = ((screen.x + 1) / 2) * width;
  const x = each.name.ends === true ? place - measured(each).width : place;
  const y = ((1 - screen.y) / 2) * height;
  if (each.name.shifts === 'up') {
    const bottom = height - taken(container, 'bottom') - OVER_FOOT;
    return [place, Math.min(y, bottom - measured(each).height / 2)];
  }
  const lowest =
    each.name.lifts === true
      ? height - taken(container, 'bottom') - OVER_FOOT - measured(each).height / 2
      : Infinity;
  each.element.classList.toggle('is-lifted', y > lowest);
  const kept = Math.max(4, Math.min(x, width - measured(each).width - (each.name.aside ?? EDGE)));
  return each.name.pinned === true && kept !== x ? null : [kept, Math.min(y, lowest)];
}

/**
 * Names laid over the scene where their places are, after each frame; hidden behind the Earth,
 * and where they would cover one placed before them (the years after the rest), or one of a set
 * made before this. `earth` gives the Earth's centre and radius in the scene; `covered`, the boxes
 * the page's panels take of the screen, where no name goes.
 */
export function floatingNames(
  host: Pick<LayerCore, 'container' | 'camera' | 'afterRender' | 'requestRender'>,
  className: string,
  earth: () => { readonly centre: Vector3; readonly radius: number },
  covered: () => readonly (readonly number[])[] = () => [],
): { set(names: readonly FloatingName[]): void; dispose(): void } {
  const layer = document.createElement('div');
  layer.className = `extraction-names ${className}`;
  host.container.append(layer);
  let shown: Shown[] = [];
  /** Boxes already placed this frame, so a later name that would cover one is left out. */
  const placed: (readonly number[])[] = [];
  const sets = taking.get(host.container) ?? [];
  taking.set(host.container, sets);
  const before = [...sets, placed];
  sets.push(placed);
  const screen = new Vector3();
  let live = true;

  /** Where a name goes on the screen, kept on it and clear of the zoom buttons; null if hidden. */
  function spot(each: Shown, width: number, height: number): [number, number] | null {
    if (each.name.caption !== undefined && width <= 600) {
      const box = measured(each);
      const inset = OVER_FOOT + box.height / 2;
      const y =
        each.name.caption === 'top'
          ? taken(host.container, 'top') + inset
          : height - taken(host.container, 'bottom') - inset;
      return [width - box.width - 10, y];
    }
    screen.copy(each.name.at).project(host.camera);
    if (screen.z > 1) return null;
    if (each.name.inView === true && Math.max(Math.abs(screen.x), Math.abs(screen.y)) > 1)
      return null;
    const eye = host.camera.position;
    if (each.name.over !== true && behindEarth(eye, each.name.at, earth())) return null;
    if (each.name.grounded === true && edgeOn(eye, each.name.at, earth().centre)) return null;
    return fitName(each, host.container, screen, width, height);
  }

  function place(): void {
    if (!live) return;
    const width = host.container.clientWidth;
    const height = host.container.clientHeight;
    placed.length = 0;
    for (const each of shown) {
      const at = spot(each, width, height);
      const free = at === null ? undefined : clearOf(each, at, [covered(), ...before]);
      each.element.hidden = free === undefined;
      if (free === undefined) continue;
      placed.push(free);
      const [x = 0, top = 0] = free;
      const y = top + each.height / 2;
      // Centred on its point, as its box is, however many lines it runs to.
      each.element.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translateY(-50%)`;
    }
  }
  host.afterRender(place);

  return {
    set(names) {
      layer.replaceChildren();
      // Ticks give way to the figures when they would cover them.
      const ordered = [
        ...names.filter((name) => name.kind !== 'is-tick'),
        ...names.filter((name) => name.kind === 'is-tick'),
      ];
      shown = ordered.map((name) => {
        const element = document.createElement('span');
        element.className = `extraction-name ${name.kind ?? ''}`.trim();
        element.textContent = name.text;
        if (name.colour !== undefined) element.style.color = name.colour;
        layer.append(element);
        return { name, element, width: 0, height: 0 };
      });
      host.requestRender();
    },
    dispose() {
      live = false;
      sets.splice(sets.indexOf(placed), 1);
      placed.length = 0;
      layer.remove();
    },
  };
}
