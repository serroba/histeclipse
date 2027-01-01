/**
 * Omega Centauri in the globe's own space, at its place in the Galaxy: its stars once their file
 * is here, the seven fast ones at the centre, and the circles of a mass picked
 * (`clusterCloud.ts`). It tells its owner how wide the view is, as the camera moves.
 */

import { Group, Matrix4, type Points, Vector3 } from 'three';
import { skyAxes } from '../../../astro/starOrbits';
import type { ClusterStars } from '../../../data/clusterStars';
import type { GlobeLayer, LayerHost } from '../../../globe/layerHost';
import { GALAXY_ONLY } from '../blackHoleRings';
import { blackHoleAt } from '../galaxyBlackHoles';
import { KM_PER_KPC, modelToJ2000, sunInModel } from '../galaxyPlacement';
import { OMEGA_CENTAURI_AT } from '../omegaCentauri';
import { spaceLabels } from '../spaceLabels';
import { LAP_SECONDS, seam, yearsAt, yearsPerSecond } from './clusterClock';
import { type CloudUniforms, cloudUniforms, crowd, fastOnes, ringSheet } from './clusterCloud';
import { deeperFor, exposure, fastShown } from './clusterLight';
import { clusterStretchAt, widthFrom } from './clusterWayIn';
import { FAST_STARS, LY_PER_ARCSEC, offsetOf } from './fastStars';

type Triple = readonly [number, number, number];

export interface ClusterInput {
  /** None until their file is here. */
  readonly stars: ClusterStars | null;
  /** The Sun's J2000 km from Earth at the moment. */
  readonly sunKm: Triple;
  /** How far into a lap the stars are, 0 to 1: half way where they stand still, as measured. */
  readonly phase: number;
  /** Where the circles go, arcseconds from the centre: none, one or two. */
  readonly rings: readonly number[];
}

/** Kilometres in an arcsecond at the cluster's distance. */
const KM_PER_ARCSEC = (OMEGA_CENTAURI_AT.kpc * KM_PER_KPC) / 206_264.806;

/**
 * The matrix, as three.js keeps a Matrix4, carrying arcseconds on the sky's axes at the cluster
 * (east, north, away from Earth) to the scene.
 */
export function clusterMatrix(toScene: (km: Triple) => Triple, sunKm: Triple): number[] {
  const sun = sunInModel(0);
  const at = toScene(modelToJ2000(blackHoleAt(OMEGA_CENTAURI_AT, sun), sun, sunKm));
  const zero = toScene([0, 0, 0]);
  const axis = (unit: Triple): number[] => {
    const end = toScene([
      unit[0] * KM_PER_ARCSEC,
      unit[1] * KM_PER_ARCSEC,
      unit[2] * KM_PER_ARCSEC,
    ]);
    return [end[0] - zero[0], end[1] - zero[1], end[2] - zero[2], 0];
  };
  const [north, east, away] = skyAxes(OMEGA_CENTAURI_AT);
  return [...axis(east), ...axis(north), ...axis(away), ...at, 1];
}

/** The question at the middle, which has first call on its room, and the letters round it, where
 * they are at `years`. */
function names(years: number) {
  return [
    { key: 'question', name: 'Black hole?', at: [0, 0, 0] as const },
    ...FAST_STARS.map((star) => {
      const [east, north] = offsetOf(star);
      const [toEast, toNorth] = star.motion;
      return {
        key: star.letter,
        name: star.letter,
        at: [east + toEast * years * 1e-3, north + toNorth * years * 1e-3, 0] as const,
      };
    }),
  ];
}

/** What is drawn, in arcseconds round the cluster's centre, put into the scene out of sight. */
function clusterGroup(host: LayerHost) {
  const group = new Group();
  group.name = 'omega-centauri';
  group.matrixAutoUpdate = false;
  group.visible = false;
  group.layers.enable(GALAXY_ONLY);
  host.scene.add(group);
  const labels = spaceLabels(host, {
    className: 'cluster-labels',
    labelClass: 'cluster-space-name',
    testId: 'cluster-labels',
    pickPrefix: 'cluster',
  });
  // There to read, with nowhere to go: a tap falls through to the view.
  host.container.querySelector('.cluster-labels')?.setAttribute('inert', '');
  const uniforms = cloudUniforms();
  const rings = ringSheet(uniforms);
  group.add(...fastOnes(uniforms), rings);
  return { group, labels, uniforms, rings };
}

/** Set what the stars, their trails and the circles are drawn with in a view `wide` light-years
 * across, whose shorter side is `side` pixels. */
function light(uniforms: CloudUniforms, now: ClusterInput, wide: number, side: number): void {
  const ball = (now.stars?.reach ?? 0) * LY_PER_ARCSEC;
  uniforms.years.value = yearsAt(now.phase, wide);
  uniforms.seam.value = seam(now.phase);
  uniforms.deeper.value = deeperFor(wide);
  uniforms.exposure.value = exposure(now.stars?.count ?? 1, (ball / wide) * side);
  uniforms.fast.value = fastShown(wide);
  uniforms.tail.value = 0.3 * LAP_SECONDS * yearsPerSecond(wide);
  const [first = 0, second = 0] = now.rings;
  uniforms.rings.value.set(first, second);
}

/** `seen`: how wide the view is, light-years, after each frame the cluster is drawn in; null once
 * it is left. */
export function clusterLayer(seen: (lightYears: number | null) => void) {
  return (host: LayerHost): GlobeLayer<ClusterInput | null> => {
    const { group, labels, uniforms, rings } = clusterGroup(host);
    let stars: { readonly of: ClusterStars; readonly points: Points } | null = null;
    let input: ClusterInput | null = null;
    /** How wide the view was when last told of, light-years. */
    let told = -1;
    const centre = new Vector3();
    const axis = new Vector3();
    const { dataset } = host.container;

    const off = (): number =>
      host.camera.position.distanceTo(centre.setFromMatrixPosition(group.matrix));
    /** How far off the camera was when last fitted to. */
    let fitted = 0;

    /** Fit what is drawn to where the camera is, and say so. */
    function fit(now: ClusterInput): void {
      const away = off();
      fitted = away;
      const wide = widthFrom(away);
      const { clientWidth, clientHeight } = host.container;
      uniforms.away.value = away;
      uniforms.unit.value = axis.setFromMatrixColumn(group.matrix, 0).length();
      light(uniforms, now, wide, Math.min(clientWidth, clientHeight));
      rings.visible = now.rings.length > 0;
      const stretch = clusterStretchAt(wide);
      if (stretch === undefined) delete dataset['cluster'];
      else dataset['cluster'] = stretch.id;
      labels.show(fastShown(wide) > 0.5 ? names(yearsAt(now.phase, wide)) : null, group.matrix);
      if (wide === told) return;
      told = wide;
      seen(wide);
    }

    host.afterRender(() => {
      if (input === null || Math.abs(off() / fitted - 1) < 1e-3) return;
      // Drawn for where the camera was: once more for where it is.
      fit(input);
      host.requestRender();
    });

    function hide(): void {
      if (input === null) return;
      input = null;
      told = -1;
      group.visible = false;
      labels.show(null, group.matrix);
      delete dataset['cluster'];
      seen(null);
      host.requestRender();
    }

    function put(next: ClusterStars): void {
      if (stars?.of === next) return;
      const points = crowd(next, uniforms);
      stars = { of: next, points };
      group.add(points);
      dataset['clusterStars'] = String(next.count);
    }

    return {
      update(next) {
        const toScene = host.spaceToScene();
        if (next === null || toScene === null) {
          hide();
          return;
        }
        input = next;
        if (next.stars !== null) put(next.stars);
        group.matrix.copy(new Matrix4().fromArray(clusterMatrix(toScene, next.sunKm)));
        group.matrixWorldNeedsUpdate = true;
        group.visible = true;
        fit(next);
        host.requestRender();
      },
    };
  };
}
