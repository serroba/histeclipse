/**
 * Omega Centauri gone to: its stars fetched, its layer drawn, its stars kept moving and its story
 * told beside the view. Nothing opens over it: the nearer the camera, the more there is to see
 * and read.
 */

import { type ClusterStars, loadClusterStars } from '../../../data/clusterStars';
import { loadOnce } from '../../../state/loadOnce';
import { element } from '../../../ui/dom';
import { animationLoop, type AnimationScheduler } from '../../../util/animationLoop';
import type { FeatureContext } from '../../feature';
import { LAP_SECONDS } from './clusterClock';
import { clusterLayer, type ClusterInput } from './clusterLayer';
import { clusterStory } from './clusterStory';
import { clusterStop, clusterStretchAt } from './clusterWayIn';
import { FAST_STARS, holdsWithin } from './fastStars';
// The corner the story is told in looks and lies as it does beyond the Galaxy.
import '../../../ui/told/corner.css';
import '../outerSpace.css';

type Triple = readonly [number, number, number];

/** How fast the fastest of them goes, km/s. */
const QUICKEST = Math.max(...FAST_STARS.map(({ speed }) => speed));

export interface ClusterView {
  /** Draw it with the Sun there, J2000 km from Earth, or put it away. */
  show(sunKm: Triple | null): void;
}

const lessMotion = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function clusterView(
  context: FeatureContext<'camera'>,
  smallHole: () => void,
  scheduler?: AnimationScheduler,
): ClusterView {
  let sunKm: Triple | null = null;
  let phase = 0.5;
  let rings: readonly number[] = [];
  const story = clusterStory({
    to(stretch) {
      context.camera.zoomTo(clusterStop(stretch));
    },
    pick(mass) {
      rings = (mass?.suns ?? []).map((suns) => holdsWithin(suns, QUICKEST));
      draw();
    },
    smallHole,
  });
  const corner = element(
    'section',
    { class: 'sky-notes cluster-notes', 'aria-label': 'Omega Centauri' },
    story.root,
  );
  const layer = context.globe.addLayer((host) => {
    const made = clusterLayer((lightYears) => {
      const stretch = lightYears === null ? undefined : clusterStretchAt(lightYears);
      story.tell(stretch, lightYears ?? 0, !lessMotion());
      // In the page only while it tells something.
      if (stretch === undefined) corner.remove();
      else if (!corner.isConnected) host.container.append(corner);
    })(host);
    return {
      update(input: ClusterInput | null) {
        made.update(input);
      },
    };
  });
  const load = loadOnce<ClusterStars>({
    fetch: () => loadClusterStars(context.fetchJson),
    what: 'Omega Centauri’s stars',
    context: {
      // Its story says so, where they would be seen.
      notify: () => undefined,
      refresh: draw,
    },
  });
  const loop = animationLoop(
    (seconds) => {
      phase = (phase + seconds / LAP_SECONDS) % 1;
      draw();
    },
    0,
    scheduler,
  );

  function draw(): void {
    const report = load.report(true);
    story.loading(report?.state === 'failed' ? { retry: report.retry } : report && {});
    layer.update(sunKm && { stars: load.value(), sunKm, phase, rings });
  }

  return {
    show(at) {
      if (at === null) {
        if (sunKm === null) return;
        sunKm = null;
        phase = 0.5;
        loop.stop();
        layer.update(null);
        return;
      }
      sunKm = at;
      load.want();
      draw();
      if (lessMotion()) loop.stop();
      else loop.start();
    },
  };
}
