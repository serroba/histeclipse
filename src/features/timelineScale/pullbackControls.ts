import { wrap } from '../../atlas/world';
import type { Store } from '../../state/store';
import type { ViewState } from '../../state/viewState';
import { element } from '../../ui/dom';
import { REVEAL, type JourneyMoment } from './journeyTime';
import { TRAVEL } from './pullback';
import { bindVolume } from './volumeControls';

// During the pullback, a zoom moves the camera along the existing route.
// Keeping the same clock parameter also keeps distance rings and the map aligned.
export function pullbackControls(
  store: Pick<Store<ViewState>, 'get' | 'set'>,
  sky: { heading: HTMLElement; orbit(dx: number, dy: number): void },
  controls: { hold: (active: boolean) => void; travel(t: number): void },
): { surface: HTMLElement; show(m: JourneyMoment): void } {
  const surface = element('div', {
    class: 'cosmic-route',
    tabindex: '0',
    role: 'group',
    'aria-label':
      'Pullback camera. Arrow keys orbit, plus and minus travel, Home returns to the start.',
  });
  const hint = element(
    'span',
    { class: 'cosmic-route-hint' },
    'Drag to orbit · Scroll or pinch to retrace the pullback',
  );
  sky.heading.append(hint);
  surface.hidden = hint.hidden = true;
  let t = REVEAL,
    initial = store.get().camera.target;
  let angle = 0,
    tilt = 0;
  function turn(dx: number, dy: number) {
    const state = store.get();
    const { latitude, longitude } = state.camera.target;
    const target = {
      latitude: Math.max(-89.99, Math.min(89.99, latitude + (dy * 180) / Math.PI)),
      longitude: wrap(longitude - (dx * 180) / Math.PI),
    };
    angle += dx;
    tilt += dy;
    sky.orbit(dx, dy);
    store.set({ ...state, camera: { ...state.camera, target } });
    controls.travel(t);
  }
  bindVolume(surface, {
    hold: controls.hold,
    orbit: turn,
    zoom(factor) {
      controls.travel(Math.min(REVEAL + TRAVEL, Math.max(REVEAL, t - 1.4 * Math.log(factor))));
    },
    focus() {
      /* The live survey keeps the centre of its orbit at Earth. */
    },
    reset() {
      const state = store.get();
      store.set({ ...state, camera: { ...state.camera, target: initial } });
      sky.orbit(-angle, -tilt);
      angle = tilt = 0;
      controls.travel(REVEAL);
    },
  });
  return {
    surface,
    show(m) {
      if (surface.hidden === true && m.pullback !== null) {
        initial = store.get().camera.target;
        angle = tilt = 0;
      }
      t = m.t;
      surface.hidden = hint.hidden = !m.pullback;
    },
  };
}
