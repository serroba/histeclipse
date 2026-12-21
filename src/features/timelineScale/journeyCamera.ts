import { cosmicAgeParam } from '../../deepTime/cosmicTime';
import { GALAXY_VIEW } from '../../state/slices/display';
import type { Store } from '../../state/store';
import { CAMERA_DISTANCE_RANGE, type GlobeCamera, type ViewState } from '../../state/viewState';
import type { JourneyMoment } from './journeyTime';

export type FrameUniverse = (camera: GlobeCamera) => void;
type ClockStore = Pick<Store<ViewState>, 'get' | 'set'>;

/** The camera lives on the interactive map even while the story is open.
 * Its orbit controls report each move to the store. Commit the exact pose
 * at either end and on seek, including hosts without a camera listener. */
export function updateClock(
  store: ClockStore,
  frame: FrameUniverse,
): (m: JourneyMoment, commit: boolean) => void {
  let saved = -1;
  let last: number | undefined;
  return (m, commit) => {
    const state = store.get();
    if (m.pullback) {
      const { distance } = m.pullback;
      if (!commit && last === distance) return;
      const camera = { ...state.camera, distance };
      if (commit || last === undefined || distance === CAMERA_DISTANCE_RANGE.max) {
        store.set({
          ...state,
          ...GALAXY_VIEW,
          camera,
          cosmos: null,
          cosmicScale: 'physical',
          epoch: null,
          ageGyr: null,
          galaxies: 'formed',
        });
      }
      last = distance;
      frame(camera);
      return;
    }
    last = undefined;
    if (commit || m.t - saved >= 0.25) {
      const ageGyr = cosmicAgeParam(m.age);
      if (state.epoch !== m.epoch || ageGyr !== state.ageGyr)
        store.set({ ...state, epoch: m.epoch, ageGyr });
      saved = m.t;
    }
  };
}
