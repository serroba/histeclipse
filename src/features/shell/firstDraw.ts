/**
 * The page's first draw: the view it opened with, and then whatever the reader picked before its
 * catalogues had come. That second part is a change like any other, so the camera goes where it
 * says, and Back returns to the view the page opened with. Drawn as one, it took the place of
 * that view in the browser's history, and the camera stayed centred on Earth.
 */

import type { Store } from '../../state/store';
import { drawAll, type Drawn } from '../../state/redraws';
import type { GlobeCamera, ViewState } from '../../state/viewState';

export function firstDraw(
  drawn: readonly Drawn[],
  store: Pick<Store<ViewState>, 'get'>,
  opened: ViewState,
  globe: { setCamera(camera: GlobeCamera): void },
): void {
  const start = performance.now();
  drawAll(drawn, opened, null);
  const now = store.get();
  if (now !== opened) {
    drawAll(drawn, now, opened);
    if (now.camera !== opened.camera) globe.setCamera(now.camera);
  }
  performance.measure('viewer.draw', { start });
}
