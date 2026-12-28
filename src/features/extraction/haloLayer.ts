/**
 * The halo (#2076): the world's fossil CO₂ each year, by fuel, flaring out from a circle round the
 * Earth that always faces the reader (`haloShape.ts`). Drawn to the year shown, the rest a faint
 * line; fitted, each frame, to the room the screen leaves, so the Great Acceleration stays in view
 * as the reader zooms. Past the record, the five paths to 2100 run on as dashed lines (#2178),
 * under the measured years, so a projection never reads as a measurement. Past today the path
 * the reader picked is the bright one, as far as the year shown (#2189). It may carry another
 * curve in fossil CO₂'s place (#2184), or the gases' warming with the aerosols' cooling inside
 * the circle (#2062, `haloSplit.ts`).
 *
 * Three.js glue; its shape is worked out in `haloShape.ts`, its names in `haloMarks.ts`.
 */

import {
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Line,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  Vector3,
} from 'three';

import type { LayerFactory } from '../../globe/layerHost';
import type { HaloDrawing } from './curve';
import { haloMarks, type HaloMark } from './haloMarks';
import { haloFrame, haloLines, MOST_REACH, type Triangles } from './haloShape';
import { haloAhead, haloRecord } from './haloSplit';
import { haloRoom } from './haloRoom';
import type { YearAhead } from './paths';
import { earthAnchor, floatingNames, type FloatingName } from './pieces';

export interface HaloInput {
  /** What it carries, with the paths ahead (#2184). */
  readonly curve: HaloDrawing;
  readonly year: number;
  /** Past today (#2189): the year, and the path picked to follow there. Else null. */
  readonly ahead: YearAhead | null;
  /**
   * Told at each frame how many times further than `from`, in Earth radii, the camera has to stand
   * for the halo to fit between the panels (#2186): 1 where it does from there.
   */
  readonly stand?: { readonly from: number; readonly tell: (times: number) => void };
}

/** The halo's parts, in one group that faces the reader. */
function haloParts() {
  const group = new Group();
  group.name = 'extraction-halo';
  group.visible = false;
  const faint = () => new LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3 });
  const bands = new Mesh(
    new BufferGeometry(),
    new MeshBasicMaterial({
      vertexColors: true,
      side: DoubleSide,
      transparent: true,
      opacity: 0.9,
    }),
  );
  const circle = new Line(new BufferGeometry(), faint());
  const ahead = new Line(new BufferGeometry(), faint());
  const halfway = new LineSegments(
    new BufferGeometry(),
    new LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 }),
  );
  // The paths are drawn first: the measured years cover them.
  const paths = new Mesh(
    new BufferGeometry(),
    new MeshBasicMaterial({
      vertexColors: true,
      side: DoubleSide,
      transparent: true,
      opacity: 0.95,
    }),
  );
  paths.name = 'extraction-halo-paths';
  paths.renderOrder = -1;
  group.add(bands, circle, ahead, halfway, paths);
  return { group, bands, circle, ahead, halfway, paths };
}

/** Give an object new corners (and colours), letting the old ones go. */
function reshape(
  object: Mesh | Line,
  positions: readonly number[],
  colours?: readonly number[],
): void {
  object.geometry.dispose();
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  if (colours !== undefined) geometry.setAttribute('color', new Float32BufferAttribute(colours, 3));
  object.geometry = geometry;
}

/** Give a mesh new triangles, each corner in its colour. */
function fill(mesh: Mesh, { positions, colours }: Triangles): void {
  reshape(mesh, positions, colours);
}

/** A mark with its place in the halo's own space and in the scene. */
type Placed = HaloMark & { readonly local: Vector3; readonly world: Vector3 };

/** A mark with its places, the halo's group as it stands. */
function placedIn(group: Group, mark: HaloMark): Placed {
  const local = new Vector3(...mark.at);
  return { ...mark, local, world: local.clone().applyMatrix4(group.matrixWorld) };
}

/**
 * How far from a wide screen's right edge the followed path's figure ends at most, pixels: clear
 * of the names of the scales beside the zoom rail, which a high path's later years stand under.
 */
const CLEAR_OF_SCALES = 190;

/** A mark as a name floating at its place in the scene. */
function nameOf(
  { text, world, kind, colour, shifts, clears }: Placed,
  tall: boolean,
  paths: boolean,
): FloatingName {
  return {
    ...(tall && kind.startsWith('is-now') ? { caption: paths ? 'top' : 'bottom' } : {}),
    text,
    at: world,
    kind,
    ...(colour === undefined ? {} : { colour }),
    // The highest path is named first. Stack away from the nearest panel.
    ...(shifts === undefined
      ? {}
      : { shifts: kind === 'is-path' ? (tall ? 'up' : 'down') : shifts }),
    ...((clears === true || kind.includes('is-ahead')) && !tall ? { aside: CLEAR_OF_SCALES } : {}),
    ...(kind.startsWith('is-now') ? { lifts: true } : {}),
    ...(kind.includes('is-within') ? { over: true, ends: !tall } : {}),
  };
}

export const haloLayer: LayerFactory<HaloInput | null> = (host) => {
  const anchor = earthAnchor(host);
  const parts = haloParts();
  host.scene.add(parts.group);
  const centre = new Vector3();
  let shown: HaloInput | null = null;
  let tall = false;
  let reach = MOST_REACH;
  let drawn = '';
  let pathsDrawn = '';
  let carried: HaloDrawing | null = null;
  const roomFor = haloRoom(host, anchor);
  let marks: Placed[] = [];

  // Face the reader, fit the room, and carry the names, before the names are placed.
  host.afterRender(() => {
    const now = shown;
    if (now === null) return;
    const { group } = parts;
    const turned = group.quaternion.clone();
    const was = group.position.clone();
    anchor.centre(group.position);
    group.quaternion.copy(host.camera.quaternion);
    group.scale.setScalar(anchor.radius());
    const room = roomFor(now, centre);
    if (room !== null && (Math.abs(room.reach - reach) > 0.02 || tall !== room.tall)) {
      ({ reach, tall } = room);
      draw(now);
    }
    group.updateMatrixWorld();
    for (const mark of marks) mark.world.copy(mark.local).applyMatrix4(group.matrixWorld);
    if (!turned.equals(group.quaternion) || !was.equals(group.position)) host.requestRender();
  });
  const names = floatingNames(host, 'is-halo', () => ({
    centre: anchor.centre(centre),
    radius: anchor.radius(),
  }));

  function draw({ curve, year, ahead: follows }: HaloInput): void {
    if (curve !== carried) {
      carried = curve;
      drawn = '';
      pathsDrawn = '';
    }
    const followed = follows === null ? '' : `${String(follows.year)} ${follows.picked}`;
    // The paths move only with the frame, and past today with the year and path followed.
    const laid = `${String(tall)} ${reach.toFixed(2)} ${followed}`;
    const key = `${String(year)} ${laid}`;
    if (key === drawn) return;
    drawn = key;
    const frame = haloFrame(curve, tall, reach);
    fill(parts.bands, haloRecord(curve, frame, year));
    const { circle, ahead, halfway } = haloLines(curve, frame, year);
    reshape(parts.circle, circle);
    reshape(parts.ahead, ahead);
    reshape(parts.halfway, halfway);
    if (laid !== pathsDrawn) {
      pathsDrawn = laid;
      fill(parts.paths, haloAhead(curve, frame, follows));
    }
    marks = haloMarks(curve, frame, year, follows).map((mark) => placedIn(parts.group, mark));
    names.set(marks.map((mark) => nameOf(mark, tall, curve.paths.length > 0)));
    host.requestRender();
  }

  return {
    update(input) {
      shown = input;
      parts.group.visible = input !== null;
      if (input === null) {
        drawn = '';
        pathsDrawn = '';
        marks = [];
        names.set([]);
        host.requestRender();
        return;
      }
      draw(input);
    },
    dispose() {
      names.dispose();
      host.scene.remove(parts.group);
    },
  };
};
