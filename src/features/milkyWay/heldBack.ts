/**
 * A black hole asked for when the black holes' file does not come (#2309). Its place is in that
 * file, so the camera has nowhere to go: Earth stayed on screen under the black hole's name. So
 * the pick is let go of, with the close-up asked for with it, and the view says what it shows.
 * It is kept, though: once the file comes, on Try again, the reader is taken where they asked.
 *
 * Picking another while the file is missing asks for it again, as Try again would.
 */

import { blackHoleName } from '../../astro/blackHoleNames';
import type { LoadOnce } from '../../state/loadOnce';
import type { ViewState } from '../../state/viewState';
import { STELLAR_BLACK_HOLES } from './galaxyBlackHoles';

type Asked = Pick<ViewState, 'galactic' | 'hole'>;
type Camera = ViewState['camera'];

/** The view, as a feature lent the camera may change it (`FeatureContext`). */
export interface HeldView {
  change(update: (state: ViewState) => ViewState): void;
  readonly camera: { setCamera(camera: Camera, transition: 'instant'): void };
}

/** Those the Galaxy places itself (`galaxyPlacement.ts`): they need no file to be gone to. */
const PLACED = new Set(STELLAR_BLACK_HOLES.map(({ key }) => key));

/** Whether only the file says where `key` is. */
function fromFile(key: string | null): key is string {
  return key !== null && blackHoleName(key) !== undefined && !PLACED.has(key);
}

export interface HeldBack {
  /** The one picked in the Galaxy now, or none. */
  picked(key: string | null): void;
  /** The one gone in to now, or none. */
  closeUp(key: string | null): void;
  /** The file's load ended, either way. */
  settled(): void;
}

export function heldBack(
  view: HeldView,
  load: Pick<LoadOnce<unknown>, 'status' | 'report'>,
): HeldBack {
  let now: Asked = { galactic: null, hole: null };
  let kept: Asked | null = null;

  function letGo(): void {
    const lost = fromFile(now.galactic);
    if (!lost && now.hole === null) return;
    kept = now;
    const seen: Camera[] = [];
    view.change((state) => {
      seen.push(state.camera);
      return { ...state, galactic: lost ? null : state.galactic, hole: null };
    });
    // The camera waited at Earth for the black hole's place (`cameraRig.ts`), while the scale
    // read the link's distance: with Earth in focus again, it goes where the link says.
    const [camera] = seen;
    if (lost && camera !== undefined) view.camera.setCamera(camera, 'instant');
  }

  function giveBack(): void {
    const back = kept;
    kept = null;
    if (back === null) return;
    // Not if the reader has gone on to something else meanwhile.
    view.change((state) =>
      state.galactic === null || state.galactic === back.galactic ? { ...state, ...back } : state,
    );
  }

  return {
    picked(key) {
      if (key === now.galactic) return;
      now = { ...now, galactic: key };
      if (!fromFile(key)) return;
      const report = load.report(true);
      if (report?.state === 'failed') report.retry();
    },
    closeUp(key) {
      now = { ...now, hole: key };
    },
    settled() {
      const status = load.status();
      if (status === 'failed') letGo();
      else if (status === 'loaded') giveBack();
    },
  };
}
