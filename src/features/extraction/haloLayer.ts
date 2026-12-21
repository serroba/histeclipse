/**
 * The halo (#2076): the world's fossil CO₂ each year, by fuel, flaring out from a circle round the
 * Earth that always faces the reader (`haloShape.ts`). Drawn to the year shown, the rest a faint
 * line; fitted, each frame, to the room the screen leaves, so the Great Acceleration stays in view
 * as the reader zooms.
 *
 * Three.js glue; its shape is worked out in `haloShape.ts`.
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

import type { LayerCore, LayerFactory } from '../../globe/layerHost';
import type { Extraction } from './model';
import {
  haloBands,
  haloLines,
  haloMarks,
  haloTurn,
  MOST_REACH,
  reachToFit,
  type HaloMark,
  type Screen,
} from './haloShape';
import { earthAnchor, floatingNames, type EarthAnchor } from './pieces';

export interface HaloInput {
  readonly extraction: Extraction;
  readonly year: number;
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
  group.add(bands, circle, ahead, halfway);
  return { group, bands, circle, ahead, halfway };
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

/** The screen as the halo sees it: its size, and how many pixels an Earth radius is across. */
function screenOf(host: LayerCore, anchor: EarthAnchor, centre: Vector3): Screen {
  const width = host.container.clientWidth;
  const height = host.container.clientHeight;
  const distance = host.camera.position.distanceTo(anchor.centre(centre));
  const halfView = Math.tan((host.camera.fov * Math.PI) / 360);
  const perRadius = (anchor.radius() / Math.max(distance * halfView, 1e-9)) * (height / 2);
  return { width, height, perRadius };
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
  let marks: (HaloMark & { readonly local: Vector3; readonly world: Vector3 })[] = [];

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
    const screen = screenOf(host, anchor, centre);
    const fits = reachToFit(screen);
    if (Math.abs(fits - reach) > 0.02 || tall !== screen.height > screen.width) {
      reach = fits;
      tall = screen.height > screen.width;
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

  function draw({ extraction, year }: HaloInput): void {
    const key = `${String(year)} ${String(tall)} ${reach.toFixed(2)}`;
    if (key === drawn) return;
    drawn = key;
    const turn = haloTurn(tall);
    const bands = haloBands(extraction, turn, year, reach);
    reshape(parts.bands, bands.positions, bands.colours);
    const lines = haloLines(extraction, turn, year, reach);
    reshape(parts.circle, lines.circle);
    reshape(parts.ahead, lines.ahead);
    reshape(parts.halfway, lines.halfway);
    marks = haloMarks(extraction, turn, year, reach).map((mark) => {
      const local = new Vector3(...mark.at);
      return { ...mark, local, world: local.clone().applyMatrix4(parts.group.matrixWorld) };
    });
    names.set(marks.map(({ text, world, kind }) => ({ text, at: world, kind })));
    host.requestRender();
  }

  return {
    update(input) {
      shown = input;
      parts.group.visible = input !== null;
      if (input === null) {
        drawn = '';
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
