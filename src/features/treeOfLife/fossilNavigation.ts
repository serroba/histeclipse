import { element } from '../../ui/dom';
import { uiIcon } from '../../ui/icons';
import type { horizonMotion } from '../../ui/horizonMotion';
import type { TrackPoint } from '../../data/lineages';
import type { EntryGlobe } from './fossilEntry';
import type { createFossilSky } from './fossilSky';
import type { PartContext } from '../part';
import { wholePlanetDistance } from './wholePlanet';
import { fossilFocus } from './fossilFocus';

export function centre(
  globe: EntryGlobe,
  point: Pick<TrackPoint, 'latitude' | 'longitude'>,
  distance: number,
): void {
  const { latitude, longitude } = point;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  globe.setCamera({ target: { latitude, longitude }, distance }, reduce ? 'instant' : 'glide');
}

type Motion = ReturnType<typeof horizonMotion>;
type Sky = ReturnType<typeof createFossilSky>;

function planetControls(root: HTMLElement, motion: Motion, sky: Sky, fit: () => void) {
  const planet = element(
    'button',
    { type: 'button', class: 'unfold-planet' },
    uiIcon('orbit'),
    'Whole planet',
  );
  const rise = element('button', { type: 'button', class: 'unfold-rise' }, '3D through time ↑');
  root.append(planet, rise);
  planet.addEventListener('click', () => {
    motion.travel(0, false);
    fit();
  });
  rise.addEventListener('click', () => {
    motion.travel(1);
  });
  window.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Escape' && motion.depth() > 0) {
        if (document.querySelector('dialog[open]')) return;
        event.stopImmediatePropagation();
        if (sky.dismiss()) return;
        motion.travel(0);
      }
    },
    true,
  );
}

interface Navigation {
  root: HTMLElement;
  slot: HTMLElement | undefined;
  store: PartContext['store'];
  globe: EntryGlobe;
  motion: Motion;
  sky: Sky;
  hold: () => void;
}

export function navigation({
  root,
  slot,
  store,
  globe,
  motion,
  sky,
  hold,
}: Navigation): ReturnType<typeof fossilFocus> {
  const focus = fossilFocus(
    () => {
      store.set((state) => ({ ...state, finds: null }));
    },
    () => {
      root.hidden = false;
      motion.travel(1);
    },
    ({ ma, point }) => {
      sky.stop();
      hold();
      store.set((state) => ({ ...state, ma }));
      centre(globe, point, store.get().camera.distance);
    },
  );
  slot?.append(focus.root);
  sky.root.append(focus.gap);
  planetControls(root, motion, sky, () => {
    sky.stop();
    centre(globe, store.get().camera.target, wholePlanetDistance(root));
  });
  return focus;
}
