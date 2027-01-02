/**
 * The card a marker on the globe opens: a title, what the source says of it, links to read
 * more, and a small picture where the source has one. A dialog (a bottom sheet on phones); a
 * picture of its own opened larger (#798) is a dialog within it, over it and gone with it.
 */

import type { CardImage } from '../data/pictures';
import { sourceImage } from './sourceImage';
import { citedText } from './citedText';
import { element } from './dom';
import { eventVignette, type EventVignette } from './eventVignette';
import { createPictureViewer, pictureStrip, type CardPictures } from './pictureStrip';
import { fossilReader, openMarker } from './markerSheet';
import './markerCard.css';

export interface MarkerCardContent {
  readonly title: string;
  readonly fossilAge?: string;
  readonly guide?: readonly HTMLElement[];
  readonly vignette?: EventVignette;
  readonly facts: readonly (readonly [string, string])[];
  readonly links: readonly { readonly label: string; readonly href: string }[];
  /** A thumbnail, with whose it is. */
  readonly image?: CardImage;
  /** Pictures of its own, such as those a telescope took (#798): a strip, each opening larger. */
  readonly pictures?: CardPictures;
  /** A 3D model of it (#797), drawn while the card is open. */
  readonly model?: CardModel;
  /** A word on what the source can and cannot say. */
  readonly note?: string;
  /** Something to do with it, such as playing an impact: the card closes first, to show it. */
  readonly action?: { readonly label: string; readonly run: () => void };
  /** A few next views (#731), each saying where it goes. */
  readonly related?: readonly RelatedStep[];
}

/**
 * A 3D model in a card: what it shows, a word on how it was made, and how to draw it into a box
 * (giving back how to stop). Shown again with the same model, the card keeps the view it has.
 */
export interface CardModel {
  readonly label: string;
  readonly caption: string;
  /**
   * It holds controls of its own, such as a slider (#1489): a group named by its label, not a
   * picture, so the controls can be reached.
   */
  readonly controls?: boolean;
  mount(host: HTMLElement): () => void;
}

/** A next view from a card: what it is, where it goes (and any change of time), and going. */
export interface RelatedStep {
  /** Another find replaces this one in the same reader once its layer loads. */
  readonly evidenceLayer?: string;
  readonly label: string;
  readonly explain: string;
  readonly run: () => void;
  /** It leads back to the story this is a step within. In the corner it stands over the title. */
  readonly back?: true;
}

export interface MarkerCard {
  readonly dialog: HTMLDialogElement;
  readonly show: (content: MarkerCardContent) => void;
}

/** A picture is drawn from the web or from the site itself (#1685), never from anything else. */
function safeImage(src: string): boolean {
  try {
    const url = new URL(src, window.location.href);
    return url.protocol === 'https:' || url.origin === window.location.origin;
  } catch {
    return false;
  }
}

/** Only web links leave the page: anything else in a data file is not followed. */
function safeLink(href: string): boolean {
  try {
    return new URL(href).protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * A thumbnail with its credit; gone without a trace if its host will not serve it. Asked for
 * without a referrer: the Smithsonian refuses photos to other sites' pages (403), and the
 * hosts need not learn which page a reader is on.
 */
export function cardPicture(image?: CardImage): HTMLElement[] {
  if (!image || !safeImage(image.src)) return [];
  const img = element('img', { src: image.src, alt: image.alt, referrerpolicy: 'no-referrer' });
  const figure = element(
    'figure',
    { class: 'marker-card-image' },
    sourceImage(img, {
      page: safeImage(image.page) ? image.page : image.src,
      credit: image.credit,
      ...(image.large !== undefined && safeImage(image.large) ? { large: image.large } : {}),
    }),
    element('figcaption', {}, image.credit),
  );
  img.addEventListener('error', () => {
    figure.remove();
  });
  return [figure];
}

/** Related (#731): each next view, and where it goes. */
function relatedList(steps: readonly RelatedStep[], card: MarkerCard): HTMLElement {
  return element(
    'section',
    { class: 'marker-card-related', 'aria-label': 'Related' },
    // A label, not a heading: the card's one heading is its title.
    element('p', { class: 'marker-card-related-title', 'aria-hidden': 'true' }, 'Related'),
    element(
      'ul',
      {},
      ...steps.map((step) => {
        const go = element('button', { type: 'button' }, step.label);
        go.addEventListener('click', () => {
          followRelated(card, step);
        });
        return element('li', {}, go, element('span', {}, ...citedText(step.explain)));
      }),
    ),
  );
}

/** Something to do with it: the card closes first, to show it. */
function actionButton(
  action: NonNullable<MarkerCardContent['action']>,
  close: () => void,
): HTMLButtonElement {
  const button = element('button', { type: 'button', class: 'marker-card-action' }, action.label);
  button.addEventListener('click', () => {
    close();
    action.run();
  });
  return button;
}

/** The same cited observations on a marker card or beside a journey. */
export function cardFacts(facts: MarkerCardContent['facts']): HTMLElement {
  return element(
    'dl',
    { class: 'marker-card-facts' },
    ...facts.flatMap(([label, value]) => [
      element('dt', {}, label),
      element('dd', {}, ...citedText(value)),
    ]),
  );
}

/** Where to read more, if anywhere. */
export function cardLinks(sources: MarkerCardContent['links']): HTMLElement[] {
  const links = sources.filter((link) => safeLink(link.href));
  if (links.length === 0) return [];
  return [
    element(
      'p',
      { class: 'marker-card-links' },
      'Read more: ',
      ...links.flatMap((link, index) => [
        ...(index === 0 ? [] : [' · ']),
        element('a', { href: link.href, target: '_blank', rel: 'noopener noreferrer' }, link.label),
      ]),
    ),
  ];
}

/**
 * The card's 3D model: its figure, drawn once it is in the page and has a width, kept while the
 * card shows the same model again, and stopped when it shows another or closes.
 */
function modelSlot(dialog: HTMLDialogElement): {
  figure(model: CardModel | undefined): HTMLElement[];
  draw(): void;
} {
  let drawn: {
    model: CardModel;
    figure: HTMLElement;
    host: HTMLElement;
    stop: (() => void) | null;
  } | null = null;
  function stop(): void {
    drawn?.stop?.();
    drawn = null;
  }
  // The close event comes a task late: a step that closes the card and shows the next one has
  // opened it again by then, its model drawn, which must not be stopped.
  dialog.addEventListener('close', () => {
    if (!dialog.open) stop();
  });
  return {
    figure(model) {
      if (model !== undefined && drawn?.model === model) return [drawn.figure];
      stop();
      if (model === undefined) return [];
      const host = element('div', {
        class: 'marker-card-model-view',
        role: model.controls === true ? 'group' : 'img',
        'aria-label': model.label,
      });
      const figure = element(
        'figure',
        { class: 'marker-card-model' },
        host,
        element('figcaption', {}, ...citedText(model.caption)),
      );
      drawn = { model, figure, host, stop: null };
      return [figure];
    },
    draw() {
      if (drawn?.stop === null) drawn.stop = drawn.model.mount(drawn.host);
    },
  };
}

function cardShell() {
  const close = element(
    'button',
    { type: 'button', class: 'famous-close', 'aria-label': 'Close' },
    '×',
  );
  const title = element('h2', { id: 'marker-card-title' });
  const body = element('div', { class: 'marker-card-body' });
  const viewer = createPictureViewer();
  const header = element('header', { class: 'famous-header' }, title, close);
  const dialog = element(
    'dialog',
    {
      class: 'famous-dialog marker-card',
      'aria-labelledby': 'marker-card-title',
      'data-testid': 'marker-card',
    },
    header,
    body,
    viewer.dialog,
  );
  close.addEventListener('click', () => {
    dialog.close();
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  return { dialog, title, body, viewer, header, close };
}
function followRelated(card: MarkerCard, step: RelatedStep) {
  if (step.evidenceLayer !== undefined) {
    const status = element(
      'p',
      { role: 'status', class: 'journey-loading', 'data-layer': step.evidenceLayer },
      'Loading evidence…',
    );
    const restore = element(
      'button',
      { type: 'button', class: 'marker-card-action' },
      'Return to previous fossil',
    );
    restore.addEventListener(
      'click',
      () => {
        window.history.back();
      },
      { once: true },
    );
    card.show({
      title: step.label,
      fossilAge: 'Fossil evidence',
      facts: [],
      links: [],
      guide: [element('p', {}, ...citedText(step.explain)), status, restore],
    });
  } else card.dialog.close();
  step.run();
}

function continuesReader(
  dialog: HTMLDialogElement,
  body: HTMLElement,
  guide: readonly HTMLElement[],
) {
  if (!dialog.open) return false;
  if (dialog.hasAttribute('data-restoring-find')) {
    dialog.removeAttribute('data-restoring-find');
    return true;
  }
  return (
    guide.some((node) => node.matches('.journey-loading[data-layer]')) ||
    body.querySelector('.journey-loading[data-layer]') !== null ||
    (guide.length > 0 && body.querySelector('nav[data-stop]') !== null)
  );
}

/**
 * Focus for the card about to show in place of this one. A step taken within a card replaces the
 * button that took it, which would drop the reader's place to the page: it moves to the title.
 */
function placeKeeper(dialog: HTMLDialogElement, body: HTMLElement, title: HTMLElement) {
  const within = dialog.open && body.contains(document.activeElement);
  return (continuing: boolean): void => {
    if (!continuing && !within) return;
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
  };
}

export function createMarkerCard(hold?: () => (() => void) | undefined): MarkerCard {
  const { dialog, title, body, viewer, header, close } = cardShell();
  const models = modelSlot(dialog);
  const reader = fossilReader(dialog, body, header, close, hold);
  const card: MarkerCard = {
    dialog,
    show({
      title: text,
      fossilAge,
      facts,
      links,
      image,
      pictures,
      model,
      note,
      action,
      related,
      guide = [],
      vignette,
    }) {
      // Another card starts at its top; the same one again (its picture loaded) stays put.
      const another = title.textContent !== text;
      const restoring = dialog.hasAttribute('data-restoring-find');
      const continuing = continuesReader(dialog, body, guide);
      const keepPlace = placeKeeper(dialog, body, title);
      reader(fossilAge, another && !continuing, Boolean(related?.length), restoring || another);
      title.textContent = text;
      body.replaceChildren(
        ...(vignette === undefined ? [] : [eventVignette(vignette)]),
        ...guide,
        ...cardPicture(image),
        ...models.figure(model),
        cardFacts(facts),
        ...(pictures === undefined ? [] : [pictureStrip(pictures, viewer)]),
        ...(note === undefined
          ? []
          : [element('p', { class: 'marker-card-note' }, ...citedText(note))]),
        ...(action === undefined
          ? []
          : [
              actionButton(action, () => {
                dialog.close();
              }),
            ]),
        ...(related === undefined || related.length === 0 ? [] : [relatedList(related, card)]),
        ...cardLinks(links),
      );
      // A closed dialog has no scroll box. Reset it once visible, before the first paint.
      const opening = !dialog.open;
      if (opening) openMarker(dialog);
      if (another || opening) {
        dialog.scrollTop = 0;
        body.scrollTop = 0;
      }
      if (another) keepPlace(continuing);
      models.draw();
    },
  };
  return card;
}
