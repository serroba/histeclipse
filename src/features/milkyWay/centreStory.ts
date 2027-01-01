/**
 * The story of the way in to Sagittarius A*, told beside the view (`heart/wayIn.ts`): its stars
 * can be held still, and at the shadow the Event Horizon Telescope's picture laid over it.
 */

import type { CraftPictureSet } from '../../data/telescopePictures';
import { citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import type { RelatedStep } from '../../ui/markerCard';
import { sourceLink } from '../../ui/sourceImage';
import { auInWords, CENTRE_WAY_IN, type CentreStretch } from './centreWayIn';
import { wayInStory } from './heart/wayIn';
import { waysOn } from '../../ui/told/waysOn';
import '../../ui/told/told.css';

interface CentreGoes {
  /** Glide to a stretch's stop. */
  readonly to: (stretch: CentreStretch) => void;
  /** Hold the stars still, or let them go on. */
  readonly play: () => void;
  /** Lay the telescope's picture over the black hole, or take it away. */
  readonly photo: () => void;
  /** Where else to go from here. */
  readonly ways: readonly RelatedStep[];
}

/** The view as it stands. */
interface CentreShown {
  readonly playing: boolean;
  readonly withPhoto: boolean;
  /** The black hole's pictures, once had. */
  readonly pictures?: CraftPictureSet | undefined;
}

export interface CentreStory {
  readonly root: HTMLElement;
  /** Tells of `stretch`, or nothing, in a view `au` wide. */
  readonly tell: (stretch: CentreStretch | undefined, au: number) => void;
  readonly show: (shown: CentreShown) => void;
}

/** What the picture laid over shows. */
const LAID_OVER =
  'The telescope’s picture, from 2017, at its own size on the sky, as seen from Earth. Its ring is 51.8 ± 2.3 microarcseconds across. The shadow drawn here is 52.8, from the mass and distance the stars give. The two agree ([EHT 2022](ehtSgrA2022)). Picture: EHT Collaboration, via ESO, CC BY 4.0.';

function acting(run: () => void): HTMLButtonElement {
  const button = element('button', { type: 'button' });
  button.addEventListener('click', run);
  return button;
}

/** The pictures, one under another where they are read, each loaded as it is reached. */
function gallery({ source, licence, licenceUrl, pictures }: CraftPictureSet): HTMLElement[] {
  return pictures.map(({ title, about, alt, credit, page, large, width, height }) =>
    element(
      'figure',
      {},
      element('img', {
        src: large,
        alt,
        width: String(width),
        height: String(height),
        loading: 'lazy',
      }),
      element(
        'figcaption',
        {},
        element('strong', {}, title),
        `. ${about} Picture: ${credit}, `,
        sourceLink(page, `${source} ↗`),
        ', ',
        sourceLink(licenceUrl, licence),
        '; made smaller here.',
      ),
    ),
  );
}

function how({ how: paragraphs }: CentreStretch): HTMLElement[] {
  if (paragraphs.length === 0) return [];
  return [
    element(
      'details',
      { class: 'told-more' },
      element('summary', {}, 'How do we know?'),
      ...paragraphs.map((words) => element('p', {}, ...citedText(words))),
    ),
  ];
}

export function centreStory(goes: CentreGoes): CentreStory {
  const play = acting(goes.play);
  play.className = 'heart-link';
  const photo = acting(goes.photo);
  const laidOver = element('p', { class: 'heart-credit', 'aria-live': 'polite' });
  const shelf = element('div', { class: 'told-pictures' });
  const pictures = element(
    'details',
    { class: 'told-more', hidden: '' },
    element('summary', {}, 'The evidence, in pictures'),
    shelf,
  );
  const ways = waysOn(goes.ways);
  let shown: CentreShown = { playing: true, withPhoto: false };
  let hung: CraftPictureSet | undefined;
  const [outermost] = CENTRE_WAY_IN;
  const story = wayInStory<CentreStretch>({
    label: 'The way in to Sagittarius A*',
    stops: CENTRE_WAY_IN,
    out(stretch) {
      if (outermost === undefined || stretch === outermost) return null;
      return {
        label: '← Its stars',
        run() {
          goes.to(outermost);
        },
      };
    },
    to: goes.to,
    more: ({ id }) =>
      id === 'shadow' ? [element('div', { class: 'sky-actions' }, photo), laidOver] : [],
    foot: (stretch) => [
      ...(stretch.id === 'shadow' ? [] : [element('p', {}, play)]),
      ...how(stretch),
      ...(stretch.id === 'pass' ? [] : [pictures]),
      ...(stretch === outermost ? ways : []),
      element('p', { class: 'heart-credit' }, stretch.known),
    ],
  });
  const write = (next: CentreShown) => {
    play.textContent = next.playing ? 'Hold the stars still' : 'Let the stars go on';
    photo.textContent = next.withPhoto
      ? 'Take the picture away'
      : 'Lay the telescope’s picture over it';
    laidOver.replaceChildren(...(next.withPhoto ? citedText(LAID_OVER) : []));
    if (next.pictures === undefined || next.pictures === hung) return;
    hung = next.pictures;
    pictures.hidden = false;
    shelf.replaceChildren(...gallery(hung));
  };
  write(shown);
  return {
    root: story.root,
    tell(stretch, au) {
      const moving = shown.playing && stretch?.id !== 'shadow';
      story.tell(stretch, auInWords(au), moving ? '1 second is 1 year' : undefined);
    },
    show({ playing, withPhoto, pictures: found }) {
      // Called with every frame the stars move in.
      if (playing === shown.playing && withPhoto === shown.withPhoto && found === shown.pictures)
        return;
      shown = { playing, withPhoto, pictures: found };
      write(shown);
    },
  };
}
