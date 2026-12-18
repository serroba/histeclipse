/**
 * Under the Earthrise view: where it is seen from (#1465), lunar orbit or standing on the Moon's
 * ground; and from orbit, Apollo 8's Earthrise (#1464), a way to the moment Bill Anders took the
 * photograph, 24 December 1968, and there the photograph beside the view, with whose it is and
 * how the view differs from it. The photograph is NASA's, public domain, made smaller here.
 */

import { MOON_SITES } from '../../globe/moonSites';
import { MOON_STANDS, type MoonStand } from '../../state/slices/display';
import { momentFromDate, momentJulianDay, type ViewState } from '../../state/viewState';
import { sourceLink } from '../../ui/sourceImage';
import { element } from '../../ui/dom';
import './earthriseMoment.css';

/**
 * When AS08-14-2383 was taken: 16:39:40 UT, as NASA's Scientific Visualization Studio puts it
 * (frame 4224 of its 4K reconstruction, whose frame 1 is 16:37:19 UT, at 30 frames a second).
 * The page's time is to the minute, so the way there goes to 16:40.
 */
export const EARTHRISE_PHOTO = new Date(Date.UTC(1968, 11, 24, 16, 39, 40));
const GO_TO = new Date(Date.UTC(1968, 11, 24, 16, 40));

/** How near the photograph's moment the view must be for the photograph to show: 30 minutes. */
const NEAR_DAYS = 30 / 1440;

const PHOTO_JD = EARTHRISE_PHOTO.getTime() / 86_400_000 + 2_440_587.5;

const PAGE = 'https://images.nasa.gov/details/as08-14-2383';

/** What is said of the photograph beside the view, opened larger. */
const EARTHRISE_ABOUT = [
  'Bill Anders took this photograph from Apollo 8 in orbit around the Moon on 24 December 1968, at about 16:40 UT: 16:39:40 by the reconstruction of NASA’s Scientific Visualization Studio, which rebuilt the moment from LRO’s maps of the Moon and the mission’s photographs. (NASA’s own caption says 15:40 GMT, but also 10:40 a.m. Houston time, which is 16:40 UT.)',
  'NASA’s caption puts the spacecraft near 110° east, the horizon some 570 km away and the sunset line on Earth crossing Africa, as in the view here. The Moon is turned here as it was, nodding by its libration: Earth then stood some 8° east of the middle of the near side, so the view stands 110 km up at 115.6° east, 0.4° south. That is further round than Apollo 8, as the view keeps Earth low, its centre one width over the horizon, where in the photograph it stands some 5° up. The craft was rolling as the photograph was taken, which is what brought Earth into its window, so Earth leans otherwise in the photograph; it is shown here turned, horizon down, as it is usually printed. Earth’s night side is drawn dim blue here, as across the site; in the photograph it is black.',
] as const;

/** Whether the view is the Earthrise view at the moment of the photograph, give or take. */
export function atEarthrisePhoto(state: ViewState): boolean {
  return Math.abs(momentJulianDay(state.time) - PHOTO_JD) <= NEAR_DAYS;
}

export interface EarthriseMoment {
  readonly root: HTMLElement;
  /** Show the way to the moment, or the photograph at it; nothing away from Earthrise. */
  render(state: ViewState): void;
}

/** The photograph larger, in a dialog of its own: what it is, whose, and how the view differs. */
function photoDialog(large: string): { readonly dialog: HTMLDialogElement; open(): void } {
  const largeImage = element('img', {
    alt: 'The blue Earth, about two-thirds lit, risen over the grey horizon of the Moon, in black sky.',
    width: '1280',
    height: '1280',
  });
  const close = element(
    'button',
    { type: 'button', class: 'famous-close', 'aria-label': 'Close the picture' },
    '×',
  );
  const dialog = element(
    'dialog',
    {
      class: 'famous-dialog picture-view',
      'aria-labelledby': 'earthrise-photo-title',
      'data-testid': 'earthrise-photo-view',
    },
    element(
      'header',
      { class: 'famous-header' },
      element('h2', { id: 'earthrise-photo-title' }, 'Earthrise, 24 December 1968'),
      close,
    ),
    element(
      'div',
      { class: 'picture-view-body' },
      sourceLink(PAGE, largeImage),
      sourceLink(large, 'Full size ↗'),
      ...EARTHRISE_ABOUT.map((text) => element('p', {}, text)),
      element(
        'p',
        { class: 'picture-view-credit' },
        'Picture: NASA/Bill Anders, AS08-14-2383, public domain; ',
        element('a', { href: PAGE, target: '_blank', rel: 'noopener noreferrer' }, 'NASA Images'),
        '; made smaller here.',
      ),
    ),
  );
  close.addEventListener('click', () => {
    dialog.close();
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  return {
    dialog,
    open() {
      largeImage.src = large;
      dialog.showModal();
    },
  };
}

/** What each place to see Earthrise from is called on its button. */
function standName(stand: MoonStand): string {
  return stand === 'orbit' ? 'Lunar orbit' : MOON_SITES[stand].name;
}

/** The choice of where Earthrise is seen from, a button each; `pick` is told which. */
function standChoice(pick: (stand: MoonStand) => void): {
  readonly root: HTMLElement;
  show(stand: MoonStand): void;
} {
  const buttons = MOON_STANDS.map((stand) => {
    const button = element(
      'button',
      { type: 'button', class: 'earthrise-stand', 'data-stand': stand, 'aria-pressed': 'false' },
      standName(stand),
    );
    button.addEventListener('click', () => {
      pick(stand);
    });
    return button;
  });
  const root = element(
    'div',
    { class: 'earthrise-stands', role: 'group', 'aria-label': 'Earthrise seen from' },
    ...buttons,
  );
  return {
    root,
    show(stand) {
      for (const button of buttons) {
        button.setAttribute('aria-pressed', String(button.dataset['stand'] === stand));
      }
    },
  };
}

/** `go` is asked to change the view, given how. */
export function createEarthriseMoment(
  base: string,
  go: (change: (state: ViewState) => ViewState) => void,
): EarthriseMoment {
  const thumb = `${base}pictures/apollo8/as08-14-2383-thumb.webp`;
  const goButton = element(
    'button',
    { type: 'button', class: 'earthrise-go', 'data-testid': 'earthrise-go' },
    'Apollo 8’s Earthrise, 24 December 1968',
  );
  goButton.addEventListener('click', () => {
    go((state) => ({ ...state, time: momentFromDate(GO_TO) }));
  });

  // Each picture is asked for only when first wanted: the small one shown, the large one opened.
  const larger = photoDialog(`${base}pictures/apollo8/as08-14-2383.webp`);
  const dialog = larger.dialog;
  const thumbImage = element('img', { alt: '', width: '96', height: '96' });
  const open = element(
    'button',
    {
      type: 'button',
      class: 'earthrise-thumb',
      'aria-label': 'Earthrise, the photograph: see it larger',
    },
    thumbImage,
  );
  open.addEventListener('click', () => {
    larger.open();
  });
  const photo = element(
    'figure',
    { class: 'earthrise-photo', 'data-testid': 'earthrise-photo' },
    open,
    element(
      'figcaption',
      {},
      'Apollo 8 saw this at 16:40 UT: Earthrise, photographed by Bill Anders. ',
      element('span', { class: 'earthrise-credit' }, sourceLink(PAGE, 'NASA'), ', public domain'),
    ),
  );

  const stands = standChoice((stand) => {
    go((state) => ({ ...state, stand }));
  });
  const standing = element('p', { class: 'earthrise-note' });
  const root = element(
    'div',
    { class: 'earthrise-moment', 'data-testid': 'earthrise-moment', hidden: '' },
    stands.root,
    standing,
    goButton,
    photo,
    dialog,
  );

  return {
    root,
    render(state) {
      const shown = state.mode === 'globe' && state.view === 'earthrise' && state.ma === null;
      root.hidden = !shown;
      if (!shown) {
        if (dialog.open) dialog.close();
        return;
      }
      stands.show(state.stand);
      const orbit = state.stand === 'orbit';
      standing.hidden = orbit;
      standing.textContent = orbit ? '' : MOON_SITES[state.stand].about;
      // Apollo 8 saw it from orbit.
      const there = orbit && atEarthrisePhoto(state);
      goButton.hidden = !orbit || there;
      photo.hidden = !there;
      if (there) thumbImage.src = thumb;
      if (!there && dialog.open) dialog.close();
    },
  };
}
