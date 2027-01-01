/**
 * The view of our Galaxy with another's wind drawn on it: the story stands in its corner while the
 * Galaxy fills the view, and zooming away from it, in to the planets or out to the galaxies, leaves
 * the comparison behind.
 */

import type { Matrix3 } from '../../astro/matrix';
import type { WindId } from '../../data/galaxyWinds';
import type { LayerFactory } from '../../globe/layerHost';
import { GALAXY_VIEW } from '../../state/slices/display';
import { withLayer, type GlobeCamera } from '../../state/viewState';
import { element } from '../../ui/dom';
import { famousKey, famousTarget, windGalaxy } from './famousObjects';
import { targetCamera } from './galaxyViews';
import type { SpaceContext } from './outerLayer';
import { windStory } from './windStory';
import '../../ui/told/corner.css';
import './outerSpace.css';

/** Earth radii from Earth between which the Galaxy fills enough of the view to compare. */
const FROM = 4e13;
const TO = 1e15;

const inView = (distance: number): boolean => distance >= FROM && distance <= TO;

interface WindsInput {
  /** The wind drawn, or none. */
  readonly wind: WindId | null;
  readonly turned: Matrix3;
  /** Where the state has the camera, Earth radii from Earth. */
  readonly distance: number;
}

/** Out to the galaxy `wind` blows in, with Earth turned so. */
function goOut(context: SpaceContext, width: number, wind: WindId, turned: Matrix3): void {
  const item = windGalaxy(wind);
  const camera = targetCamera(width, famousTarget(item), turned);
  context.change(
    (state) => ({
      ...state,
      ...GALAXY_VIEW,
      camera,
      cosmos: famousKey(item),
      ageGyr: null,
      cosmicScale: 'physical',
      layers: withLayer(state.layers, 'milkyWay', false),
    }),
    'step',
  );
  context.camera.setCamera(camera);
}

export function windComparison(
  context: SpaceContext,
  /** Where to see it from. */
  vantage: () => GlobeCamera | null,
): LayerFactory<WindsInput> {
  return (host) => {
    let now: WindsInput | null = null;
    let arrived = false;
    const story = windStory({
      choose(outflow) {
        context.change((state) => ({ ...state, outflow }));
      },
      find(wind) {
        if (now !== null) goOut(context, host.container.clientWidth, wind, now.turned);
      },
    });
    const corner = element(
      'section',
      { class: 'sky-notes place-notes wind-notes', 'aria-label': 'This view' },
      story.root,
    );
    /** Shown or put away: on a phone the Galaxy makes room for it (`shell/layout.ts`). */
    function stand(here: boolean): void {
      if (corner.isConnected && corner.hidden !== here) return;
      corner.hidden = !here;
      if (!corner.isConnected) host.container.append(corner);
      corner.dispatchEvent(new Event('science-resize', { bubbles: true }));
    }
    host.afterRender(() => {
      if (now === null || now.wind === null) return;
      const here = inView(host.camera.position.length());
      stand(here);
      if (here) arrived = true;
      else if (arrived) {
        arrived = false;
        queueMicrotask(() => {
          context.change((state) => ({ ...state, outflow: null }));
        });
      }
    });
    return {
      update(input) {
        const before = now?.wind ?? null;
        now = input;
        const { wind } = input;
        if (wind === before) return;
        if (wind === null) {
          arrived = false;
          stand(false);
          corner.remove();
          delete host.container.dataset['winds'];
          return;
        }
        story.show(wind);
        if (before !== null) return;
        host.container.dataset['winds'] = '';
        corner.scrollTop = 0;
        stand(inView(host.camera.position.length()));
        // A link with a view of somewhere else goes out to the Galaxy.
        if (inView(input.distance)) return;
        const camera = vantage();
        if (camera !== null) context.camera.setCamera(camera);
      },
      dispose() {
        corner.remove();
      },
    };
  };
}
