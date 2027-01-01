/**
 * The story of the way in to a galaxy's black hole, told beside the view as the camera gets
 * there, in the corner the galaxy's card leaves: one short text at a time, changing with the
 * zoom, never over what it speaks of. At the black hole every published mass is a button; the
 * view draws how wide that one's shadow would be (`heartView.ts`).
 */

import { citedText } from '../../../ui/citedText';
import { element } from '../../../ui/dom';
import { sourceLink } from '../../../ui/sourceImage';
import type { CentralBlackHole, WeighedMass } from '../centralBlackHoles';
import { M87_PAGES, M87_WAY_IN, type Stretch, widthInWords } from './m87Story';
import './story.css';

interface StoryGoes {
  /** Glide to a stretch's stop, or out to the whole galaxy. */
  readonly to: (stretch: Stretch | null) => void;
  /** A mass picked, or none. */
  readonly pick: (mass: WeighedMass | null) => void;
}

export interface HeartStory {
  readonly root: HTMLElement;
  /** Tells of `stretch`, or nothing, in a view `lightYears` wide. */
  readonly tell: (stretch: Stretch | undefined, lightYears: number) => void;
}

/** Every mass as a button, heaviest first, and what the one picked rests on. */
function weighing(hole: CentralBlackHole, pick: StoryGoes['pick']): HTMLElement {
  const told = element('p', { class: 'heart-mass-told', 'aria-live': 'polite' });
  const row = element('div', {
    class: 'heart-masses',
    role: 'group',
    'aria-label': 'Its mass by each paper, in billions of Suns',
  });
  let picked: HTMLButtonElement | null = null;
  for (const mass of hole.mass.values) {
    const button = element(
      'button',
      { type: 'button', 'aria-pressed': 'false', title: mass.value },
      Number.isInteger(mass.billion) ? mass.billion.toFixed(1) : String(mass.billion),
    );
    button.setAttribute('aria-label', mass.value);
    button.onclick = () => {
      const on = picked !== button;
      picked?.setAttribute('aria-pressed', 'false');
      picked = on ? button : null;
      button.setAttribute('aria-pressed', String(on));
      told.replaceChildren(
        ...(on
          ? [element('strong', {}, mass.value), ', ', mass.method, ' · ', ...citedText(mass.source)]
          : []),
      );
      pick(on ? mass : null);
    };
    row.append(button);
  }
  return element(
    'div',
    { class: 'heart-weighing' },
    element(
      'p',
      {},
      element('strong', {}, 'How heavy is it? '),
      'Papers disagree. Tap a mass, in billions of Suns, to see how wide its shadow would be.',
    ),
    row,
    told,
    element(
      'details',
      {},
      element('summary', {}, 'Why do they differ? How wide is it?'),
      element('p', {}, ...citedText(hole.reading)),
      element('p', {}, ...citedText(hole.size)),
      element(
        'p',
        {},
        'The circle is our own sum from each mass, at the distance its paper takes, for a black hole that does not spin. Spin changes it by 4% at most. The ring itself is a little wider than the shadow inside it.',
      ),
    ),
  );
}

function credits({ id, seen, credit }: Stretch): HTMLElement[] {
  if (seen === undefined || credit === undefined) return [];
  return [
    element(
      'p',
      { class: 'heart-credit' },
      `${seen} Picture: ${credit}, cut to what was seen · `,
      ...M87_PAGES[id].flatMap((page, index) => [
        ...(index === 0 ? [] : [' · ']),
        sourceLink(page, 'ESO ↗'),
      ]),
      ' · CC BY 4.0',
    ),
  ];
}

/** The way on and the way back from a stretch. */
function ways(stretch: Stretch, to: StoryGoes['to']): HTMLElement {
  const index = M87_WAY_IN.indexOf(stretch);
  const out = element('button', { type: 'button' }, '← Whole galaxy');
  out.onclick = () => {
    to(null);
  };
  // The stretch with no picture is passed through, not stopped at.
  const next = M87_WAY_IN.slice(index + 1).find(({ credit }) => credit !== undefined);
  if (next === undefined) return element('div', { class: 'sky-actions' }, out);
  const on = element('button', { type: 'button' }, `${next.name} →`);
  on.onclick = () => {
    to(next);
  };
  return element('div', { class: 'sky-actions' }, out, on);
}

export function heartStory(hole: CentralBlackHole, goes: StoryGoes): HeartStory {
  const root = element('section', {
    class: 'heart-story',
    'aria-label': 'The way in to the black hole',
    hidden: '',
  });
  const width = element('strong');
  const against = element('span');
  const title = element('h3');
  const scale = element(
    'p',
    { class: 'heart-scale' },
    element('span', {}, 'This view: '),
    width,
    ', ',
    against,
  );
  const body = element('div', { class: 'heart-body' });
  root.append(title, scale, body);
  const masses = weighing(hole, goes.pick);
  let told: Stretch | undefined;
  return {
    root,
    tell(stretch, lightYears) {
      root.hidden = stretch === undefined;
      if (stretch === undefined) {
        told = undefined;
        return;
      }
      const [wide, beside] = widthInWords(lightYears);
      if (width.textContent !== wide) width.textContent = wide;
      if (against.textContent !== beside) against.textContent = beside;
      if (stretch === told) return;
      told = stretch;
      title.textContent = stretch.title;
      body.replaceChildren(
        element('p', {}, ...citedText(stretch.text)),
        ...(stretch.id === 'hole' ? [masses] : []),
        ways(stretch, goes.to),
        ...credits(stretch),
      );
      if (root.parentElement) root.parentElement.scrollTop = 0;
    },
  };
}
