import type { Globe } from '../../globe/globe';
import { DEFAULT_CAMERA, pinnedPlace, type ViewState } from '../../state/viewState';
import { formatYear } from '../../time/year';
import { element } from '../../ui/dom';
import { placeText } from '../../ui/placeText';
import { timeOnReturn } from './zooming';

/** A reader's pin stays at its coordinates. Unlike a mapped find, it has no plate path. */
export function createDeepPin(
  globe: Pick<Globe, 'flyTo' | 'zoomTo'>,
  read: () => ViewState,
  leave: () => void,
): { readonly root: HTMLElement; render(state: ViewState | null): void } {
  const note = element('span');
  const go = element('button', { class: 'deep-note-go', type: 'button' });
  const root = element(
    'p',
    { class: 'deep-note', 'data-testid': 'deep-pin', hidden: '' },
    note,
    ' ',
    go,
  );
  go.addEventListener('click', () => {
    // A camera turn or zoom alone does not redraw the time bar.
    const { location, camera, ma } = read();
    if (root.hidden === true || !location || ma === null) return;
    leave();
    globe.flyTo(location);
    if (camera.distance > DEFAULT_CAMERA.distance) globe.zoomTo(DEFAULT_CAMERA.distance);
  });
  return {
    root,
    render(state: ViewState | null) {
      root.hidden = !state?.location;
      if (!state?.location) return;
      const where = placeText(state.location);
      const fixed = pinnedPlace(state) !== null;
      const text = fixed ? `Pin fixed at ${where}.` : 'Pin hidden. We can’t trace its plate.';
      const year = formatYear(timeOnReturn(state).date.year);
      const action = `Show pin in ${year}` + (fixed ? '' : ' · ' + where);
      if (note.textContent !== text) note.textContent = text;
      if (go.textContent !== action) go.textContent = action;
    },
  };
}
