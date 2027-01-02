/**
 * The way in to a giant black hole beyond the Galaxy: its model drawn round the camera's own
 * target once telescopes show no more, the story beside it, and its gas or stars kept moving. A
 * part of the view beyond the Milky Way, as M87's black hole is (`../heart/heartView.ts`).
 */

import { equatorial, type Projection } from '../../../globe/galaxyProjection';
import type { LayerHost } from '../../../globe/layerHost';
import { element } from '../../../ui/dom';
import { animationLoop, type AnimationScheduler } from '../../../util/animationLoop';
import { famousCloseTarget } from '../closeTargets';
import { famousByKey, famousDistanceMly, type FamousObject } from '../famousObjects';
import { RADII_PER_LIGHT_YEAR } from '../galaxyViews';
import type { SpaceContext } from '../outerLayer';
import { type GiantPass, giantPass } from './giantPass';
import { type Giant, giantOf, INNER_EDGE, horizonRadius, lapYears } from './giants';
import { axesOf, sightOf } from './giantSight';
import { type GiantStory, giantStory } from './giantStory';
import { giantPace, giantStop, giantStops, giantStretchAt, wideFrom } from './giantStretches';

/** The disc's inner edge turns no faster than this, radians a second watched. */
const FASTEST = 0.9;
/** How fast the knots in its jets go out, in lengths of their own pattern a second. */
const BLOWS = 0.05;

/** One of them, made the first time it is gone to. */
interface Held {
  readonly giant: Giant;
  readonly place: ReturnType<typeof equatorial>;
  readonly axes: ReturnType<typeof axesOf>;
  readonly story: GiantStory;
  readonly pass: GiantPass;
  billion: number;
}

export interface GiantView {
  /** The way on in, for the card of a famous object that has one. */
  readonly entrance: (item: string) => HTMLElement | null;
  /** Draws the giant that `key` selects, if it is one and the view is near enough; how much it
   * hides of what is behind it, 0 to 1. */
  draw(view: Projection, key: string | null): number;
  /** The view beyond the Galaxy is left, from wherever in it. */
  leave(): void;
  dispose(): void;
}

const lessMotion = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

interface Goes {
  readonly camera: Pick<SpaceContext['camera'], 'zoomTo'>;
  readonly requestRender: () => void;
}

/** The giant a selection names, made with its story in `notes` the first time it is gone to. */
function giantsMade(host: LayerHost, { camera, requestRender }: Goes, notes: HTMLElement) {
  const made = new Map<string, Held>();
  function make(giant: Giant, item: FamousObject): Held {
    const story = giantStory(giant, item, {
      to(stretch) {
        const whole = famousCloseTarget(item).standOff * 1e6 * RADII_PER_LIGHT_YEAR;
        camera.zoomTo(stretch === null ? whole : giantStop(stretch.stop));
      },
      weigh(billion) {
        held.billion = billion;
        requestRender();
      },
    });
    const held: Held = {
      giant,
      place: equatorial(item.ra, item.dec, famousDistanceMly(item)),
      axes: axesOf(item, giant),
      story,
      pass: giantPass(host, giant),
      billion: giant.billions[0],
    };
    notes.prepend(story.root);
    made.set(giant.id, held);
    return held;
  }
  return {
    of(key: string | null): Held | undefined {
      const item = famousByKey(key);
      const giant = item && giantOf(item);
      return giant && (made.get(giant.id) ?? make(giant, item));
    },
    dispose() {
      for (const { pass, story } of made.values()) {
        pass.dispose();
        story.root.remove();
      }
      made.clear();
    },
  };
}

/** Keeps its gas and its jets going, as long as it is in view and motion is not unwelcome. */
function giantClock(requestRender: () => void, scheduler?: AnimationScheduler) {
  let waited = 0;
  let turned = 0;
  let blown = 0;
  const loop = animationLoop(
    (seconds) => {
      waited = Math.min(0.3, waited + seconds);
      requestRender();
    },
    1 / 40,
    scheduler,
  );
  return {
    run(still: boolean) {
      if (still) loop.stop();
      else loop.start();
    },
    stop() {
      loop.stop();
      waited = 0;
    },
    /** The years gone by since it was last drawn, and how far they took its gas and its jets. */
    pass(yearsASecond: number, billion: number) {
      const years = waited * yearsASecond;
      const lap = lapYears(billion, INNER_EDGE * horizonRadius(billion));
      turned += Math.min(FASTEST * waited, (2 * Math.PI * years) / lap);
      blown += BLOWS * waited;
      waited = 0;
      return { years, turned, blown };
    },
  };
}

/** The button on its card that goes all the way in. */
function entranceTo(id: string, zoomTo: (distance: number) => void): HTMLElement | null {
  const last = giantStops(id).at(-1);
  if (last === undefined) return null;
  const button = element('button', { type: 'button' }, 'Zoom in to its black hole');
  button.onclick = () => {
    zoomTo(giantStop(last.stop));
  };
  return element('div', { class: 'sky-actions heart-entrance' }, button);
}

export function giantView(
  host: LayerHost,
  camera: Goes['camera'],
  notes: HTMLElement,
  scheduler?: AnimationScheduler,
): GiantView {
  const requestRender = () => {
    host.requestRender();
  };
  const giants = giantsMade(host, { camera, requestRender }, notes);
  const clock = giantClock(requestRender, scheduler);
  const { container } = host;
  let now: Held | undefined;

  function leave(): void {
    clock.stop();
    if (now === undefined) return;
    now.story.tell(undefined, 0, null);
    now = undefined;
    delete container.dataset['heart'];
    delete container.dataset['modelled'];
  }

  /** Tells of what is in a view this wide; the years that pass in it each second. */
  function tell({ giant, billion, story }: Held, wide: number): number {
    const stretch = giantStretchAt(giant.id, wide);
    const years = giantPace(giant, stretch, wide, billion);
    const still = lessMotion();
    story.tell(stretch, wide, still || stretch?.passed === true ? null : years);
    if (stretch === undefined) delete container.dataset['heart'];
    else container.dataset['heart'] = stretch.id;
    clock.run(still);
    return years;
  }

  return {
    entrance: (id) => entranceTo(id, camera.zoomTo),
    draw(view, key) {
      const next = giants.of(key);
      if (next !== now) leave();
      const sight = next && sightOf(view, next.place, next.axes);
      const wide = sight ? wideFrom(sight.away) : Infinity;
      if (next === undefined || !sight || wide >= next.giant.takesOver[0]) {
        leave();
        return 0;
      }
      now = next;
      const years = tell(next, wide);
      const { billion } = next;
      const side = Math.min(view.width, view.height);
      const cover = next.pass.draw({
        sight,
        billion,
        wide,
        side,
        ...clock.pass(years, billion),
      });
      // What is far behind it is not seen through it: nor are the names of what is there.
      container.toggleAttribute('data-modelled', cover > 0.5);
      return cover;
    },
    leave,
    dispose() {
      leave();
      giants.dispose();
    },
  };
}
