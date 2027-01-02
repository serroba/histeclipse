/**
 * What the zoom's ruler measures from where the camera goes round a point in space, and what is
 * there to stop at: Sagittarius A*, a black hole a star left, a spiral arm, a constellation in 3D
 * or a body beyond the Galaxy. Each stop is where the view arrives, so pressing it comes back.
 */

import { OMEGA_CENTAURI } from '../../astro/blackHoleNames';
import { ARMS, galacticName, LY_PER_KPC, R0_KPC } from '../../astro/milkyWay';
import { closeFocus, focusOf, nearest } from '../../globe/focus';
import { closeKey, type CloseTarget } from '../../state/slices/display';
import type { ViewState } from '../../state/viewState';
import type { RailPoint } from '../../ui/pointTrack';
import type { ZoomStop } from '../../ui/railScale';
import type { ZoomRail } from '../../ui/zoomRail';
import type { FeatureContext } from '../feature';
import { armVantage, stellarVantage } from './armView';
import { CENTRE_WAY_IN, centreStop } from './centreWayIn';
import { closeNearest, closeTarget } from './closeTargets';
import { CLUSTER_WAY_IN, clusterStop } from './cluster/clusterWayIn';
import { famousByKey } from './famousObjects';
import { vantage, type FigureInSpace } from './figureInSpace';
import { figureView, type FigureView } from './figureView';
import { RADII_PER_LIGHT_YEAR } from './galaxyViews';
import { type GiantStretch, giantStop, giantStops } from './giants/giantStretches';
import { heartStop } from './heart/heartStop';
import { M87_WAY_IN } from './heart/m87Story';
import { NEIGHBOURS } from './neighbours';

const RADII_PER_MLY = 1e6 * RADII_PER_LIGHT_YEAR;

/** As far as the Galaxy's middle: from anywhere in it, only the whole Galaxy takes in both it
 * and us. */
const IN_THE_GALAXY = R0_KPC * LY_PER_KPC * RADII_PER_LIGHT_YEAR;

/** Where to stop on the way in to a galaxy's black hole, nearest it first: where there is a
 * picture. */
const HEART_STOPS = M87_WAY_IN.filter(({ credit }) => credit !== undefined).toReversed();

/** Where to stop on the way in to Sagittarius A*, its shadow first. */
const CENTRE: readonly ZoomStop[] = CENTRE_WAY_IN.map((stretch) => ({
  distance: centreStop(stretch),
  label: stretch.name,
  title: stretch.title,
})).toReversed();

/** Where to stop on the way in to Omega Centauri, the fast stars at its centre first. */
const CLUSTER: readonly ZoomStop[] = CLUSTER_WAY_IN.map((stretch) => ({
  distance: clusterStop(stretch),
  label: stretch.name,
  title: stretch.title,
})).toReversed();

/** The view of one thing, by name; lit from `reached` on the way out, where that is said. */
const whole = (name: string, distance: number, reached?: number): ZoomStop[] => [
  { distance, label: name, title: name, ...(reached === undefined ? {} : { reached }) },
];

function galactic(id: string): Pick<RailPoint, 'name' | 'own'> | null {
  const name = galacticName(id);
  if (name === undefined) return null;
  if (id === OMEGA_CENTAURI.key) return { name, own: CLUSTER };
  const arm = ARMS.find((each) => each.id === id);
  return { name, own: whole(name, (arm ? armVantage(arm) : stellarVantage()).distance) };
}

function closeName(close: CloseTarget): string | undefined {
  return close.kind === 'famous'
    ? famousByKey(closeKey(close))?.name
    : NEIGHBOURS.find(({ id }) => id === close.id)?.name;
}

/** The stops on the way on in to the black hole of a body gone to, nearest it first. */
function inward(close: CloseTarget, distanceMly: number): ZoomStop[] {
  if (closeFocus(close) !== 'heart') return [];
  if (close.kind === 'galaxy')
    return HEART_STOPS.map((stretch) => ({
      distance: heartStop(stretch, distanceMly),
      label: stretch.name,
      title: stretch.title,
    }));
  const stops = giantStops(close.id).toReversed();
  return stops.map(({ stop, name, title }, k) => ({
    distance: giantStop(stop),
    label: name,
    title,
    reached: leaves(stops[k - 1]),
  }));
}

/** Each stop's name is lit for as long as the story tells of it: from where the next one in
 * starts. */
function leaves(next: GiantStretch | undefined): number {
  return next === undefined ? 0 : giantStop(next.from);
}

function beyondGalaxy(close: CloseTarget): RailPoint | null {
  const [target, name] = [closeTarget(close), closeName(close)];
  if (target === undefined || name === undefined) return null;
  const first = close.kind === 'famous' ? giantStops(close.id)[0] : undefined;
  return {
    near: closeNearest(close, target),
    name,
    own: [
      ...inward(close, target.distanceMly),
      ...whole(name, target.standOff * RADII_PER_MLY, first && leaves(first)),
    ],
    off: target.distanceMly * RADII_PER_MLY,
  };
}

/** `figure` is the constellation in view, once found; `toGalaxy` goes to the Galaxy's own view. */
export function railPoint(
  state: ViewState,
  figure: FigureInSpace | null,
  toGalaxy: () => void,
): RailPoint | null {
  const focus = focusOf(state);
  const near = nearest(focus, false);
  const inside = { near, off: IN_THE_GALAXY };
  if (focus === 'galactic:arrival')
    return { near, name: 'Wavefront', own: whole('Earth and Moon', 140), off: 140, toGalaxy };
  if (focus === 'centre') return { ...inside, name: 'Sagittarius A*', own: CENTRE, toGalaxy };
  if (focus === 'figure')
    return (
      figure && { ...inside, name: figure.name, own: whole(figure.name, vantage(figure).distance) }
    );
  if (state.galactic !== null) {
    const found = galactic(state.galactic);
    return found && { ...inside, ...found, toGalaxy };
  }
  return (focus === 'close' || focus === 'heart') && state.close !== null
    ? beyondGalaxy(state.close)
    : null;
}

/** Tell the rail of the point the view goes round, whenever it, or the constellation, changes. */
export function pointTeller(
  rail: Pick<ZoomRail, 'setPoint'>,
  toGalaxy: () => void,
): {
  readonly state: (state: ViewState) => void;
  readonly figure: (found: FigureInSpace | null) => void;
} {
  let now: ViewState | null = null;
  let figure: FigureInSpace | null = null;
  let told: readonly [string, FigureInSpace | null] = ['earth', null];
  const tell = () => {
    if (now === null) return;
    const focus = focusOf(now);
    const key =
      (focus === 'close' || focus === 'heart') && now.close !== null ? closeKey(now.close) : focus;
    if (key === told[0] && figure === told[1]) return;
    told = [key, figure];
    rail.setPoint(railPoint(now, figure, toGalaxy));
  };
  return {
    state(state) {
      now = state;
      tell();
    },
    figure(found) {
      figure = found;
      tell();
    },
  };
}

/** The constellations in 3D, the rail told of the one in view and of every other point. */
export function ruledFigures(
  context: FeatureContext<'cards' | 'camera' | 'zoomRail'>,
  fly: Parameters<typeof figureView>[1],
  toGalaxy: () => void,
  load: Parameters<typeof figureView>[3],
): FigureView {
  const point = pointTeller(context.zoomRail, toGalaxy);
  const figures = figureView(context, fly, point.figure, load);
  return {
    ...figures,
    show(state, sunKm, jdTT) {
      point.state(state);
      figures.show(state, sunKm, jdTT);
    },
  };
}
