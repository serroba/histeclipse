import { Vector3, type Group } from 'three';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { ARM_PATTERN_SPEED, patternTurned, patternsShown } from '../../astro/galaxyModel';
import { J2000_TO_GALACTIC } from '../../astro/galactic';
import { IDENTITY } from '../../astro/matrix';
import { ARMS, armRadius, LY_PER_KPC, type Arm } from '../../astro/milkyWay';
import type { LayerHost } from '../../globe/layerHost';
import type { GlobeCamera } from '../../state/viewState';
import { MAGNETAR } from './flareGalaxy';
import { galaxyNames } from './galaxyPlacement';
import { cameraAlong } from './galaxyViews';

// An even number of segments puts a sample exactly halfway along the measured azimuths.
const SEGMENTS = 96;

/** Trace only the measured arc. Its pattern rotates with the model's young stars. */
export function armTrace(arm: Arm, ma: number): { trace: Vector3[]; middle: Vector3 } {
  const turn = patternTurned(ARM_PATTERN_SPEED, ma);
  const [from, to] = arm.beta;
  const point = (i: number) => {
    const beta = from + ((to - from) * i) / SEGMENTS;
    const r = armRadius(arm, beta);
    const angle = (beta * Math.PI) / 180 - turn;
    return new Vector3(r * Math.sin(angle), r * Math.cos(angle), 0);
  };
  return {
    trace: Array.from({ length: SEGMENTS + 1 }, (_, i) => point(i)),
    middle: point(SEGMENTS / 2),
  };
}

/** Face on, with room for the arm's width and a margin inside the 40° narrow field. */
export function armVantage(arm: Arm): GlobeCamera {
  const { trace, middle } = armTrace(arm, 0);
  const reach = Math.max(...trace.map((point) => point.distanceTo(middle)));
  return cameraAlong(J2000_TO_GALACTIC[2], (reach + arm.width) * 3.8 * LY_PER_KPC, IDENTITY);
}

/** Show the stellar black hole's label and surroundings in the Galactic plane. */
export function stellarVantage(): GlobeCamera {
  return cameraAlong(J2000_TO_GALACTIC[2], 2500, IDENTITY);
}

/** The selected arm shares the Galaxy's transform, including the Sun's motion in deep time. */
export function galacticGuide(
  host: LayerHost<'holdPoint'>,
  group: Group,
): (id: string | null, ma: number) => void {
  const line = new Line2(
    new LineGeometry(),
    new LineMaterial({
      linewidth: 2.5,
      color: 0xffd678,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    }),
  );
  line.name = 'selected-arm';
  line.renderOrder = 1;
  line.frustumCulled = false;
  line.layers.mask = group.layers.mask;
  line.visible = false;
  group.add(line);
  let placed: { arm: Arm; ma: number; middle: Vector3 } | null = null;
  let held: `galactic:${string}` | null = null;
  return (id, ma) => {
    const arm = ARMS.find((each) => each.id === id);
    const key = id !== null ? (`galactic:${id}` as const) : null;
    if (held !== null && held !== key) host.holdPoint(held, null);
    held = key;
    line.visible = arm !== undefined;
    if (key === null) return;
    if (!arm) {
      const at =
        id === 'flare' ? MAGNETAR : galaxyNames(0, false).find((item) => item.key === id)?.at;
      if (at) host.holdPoint(key, new Vector3(...at).applyMatrix4(group.matrix));
      return;
    }
    if (placed?.arm !== arm || placed.ma !== ma) {
      const { trace, middle } = armTrace(arm, ma);
      placed = { arm, ma, middle };
      line.geometry.dispose();
      line.geometry.setPositions(trace.flatMap((point) => point.toArray()));
      line.material.opacity = 0.85 * patternsShown(ma);
    }
    host.holdPoint(key, placed.middle.clone().applyMatrix4(group.matrix));
  };
}
