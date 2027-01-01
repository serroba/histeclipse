/**
 * What the corner tells while a ray of light is followed on its way to us: whose it is, what it is
 * doing now, how far away everything is, and how that is worked out.
 */

import { HORIZON } from '../../../astro/expansion';
import { citedParagraph } from '../../../ui/citedText';
import { element } from '../../../ui/dom';
import type { Landmark } from '../distantReading';
import { OLDEST_LIGHT, type LightMoment, type LightSource, type Spacing } from './lightAt';
import { leaving, listed, momentWords, PACE_WORDS, scaleWords, whenLeft } from './lightWords';
import { SQUARE_GLY } from './lightSky';
import '../../../ui/told/story.css';
import '../../../ui/told/told.css';
import '../../../ui/told/things.css';
import './light.css';

/** What is known of the light followed. */
interface Told {
  /** Null until the measured galaxies have come. */
  readonly source: LightSource | null;
  readonly moment: LightMoment;
  readonly spacing: Spacing;
  /** With the galaxies lit as we observe them. */
  readonly observed: boolean;
}

interface Does {
  /** Follow the light of another. */
  readonly choose: (id: string) => void;
  /** The clock to an age. */
  readonly goTo: (ageGyr: number) => void;
  readonly space: (spacing: Spacing) => void;
  readonly leave: () => void;
}

export interface LightStory {
  readonly root: HTMLElement;
  tell(told: Told): void;
  /** The measured galaxies to choose from: on their way, come, or failed, with what tries again. */
  catalogue(records: readonly Landmark[] | 'loading' | (() => void)): void;
}

const button = (text: string, press: () => void): HTMLButtonElement => {
  const node = element('button', { type: 'button' }, text);
  node.addEventListener('click', press);
  return node;
};

const setText = (node: HTMLElement, text: string): void => {
  if (node.textContent !== text) node.textContent = text;
};

/** The four distances, each with the mark it has in the view. */
function distances() {
  const row = (mark: string, name: string) => {
    const value = element('dd');
    const root = element(
      'div',
      { class: 'light-row', 'data-mark': mark },
      element('dt', {}, name),
      value,
    );
    return { root, value };
  };
  const light = row('light', 'The light');
  const source = row('source', 'The place it left');
  const oldest = row('oldest', 'Where the oldest light left');
  const horizon = row('horizon', 'The horizon: as far as light had come');
  const scale = element('p', { class: 'light-scale' });
  return {
    root: [
      scale,
      element('dl', { class: 'light-rows' }, light.root, source.root, oldest.root, horizon.root),
    ],
    show({ source: of, moment, spacing }: Told) {
      setText(scale, scaleWords(moment.ageGyr, spacing));
      setText(light.value, of === null ? '…' : listed(moment.light));
      setText(source.value, of === null ? '…' : listed(moment.source));
      // The oldest light's own place is told of once.
      source.root.hidden = of === OLDEST_LIGHT;
      setText(oldest.value, listed(moment.oldest));
      setText(horizon.value, listed(moment.horizon));
    },
  };
}

/** How the redshift was measured, or what the oldest light is. */
function measured(record: Landmark | undefined): HTMLElement {
  if (!record)
    return citedParagraph(
      'The [cosmic microwave background](nasaWebbBigBang) reaches us from every direction. One ray of it is drawn here, from the dashed sphere.',
    );
  return element(
    'p',
    {},
    `The light of ${record.name} is stretched to ${(1 + record.redshift).toFixed(1)} times its length. `,
    element(
      'a',
      { href: record.reference, target: '_blank', rel: 'noopener noreferrer' },
      `Measured redshift: ${String(record.redshift)} ↗`,
    ),
  );
}

function explanation(about: HTMLElement): HTMLElement {
  const more = element(
    'details',
    { class: 'told-more' },
    element('summary', {}, 'How this is worked out'),
    about,
    citedParagraph(
      `The place, the sky and the redshift are measured. The distances are worked out from them in a model of the universe’s expansion, with the numbers of [Planck 2018](planck2018Cosmology). [Hogg](hogg1999Distances) sets out the kinds of distance.`,
    ),
    citedParagraph(
      'Light always passes what is near it at the speed of light. Its distance from us can still grow, because the space in between is stretching, as [Davis and Lineweaver](davis2004Horizons) show.',
    ),
    element(
      'p',
      {},
      `The horizon is the farthest place light could have come from since the Big Bang: ${HORIZON.toFixed(1)} billion light-years off today. The universe may go on far beyond it. Anyone elsewhere has a horizon of their own, around them.`,
    ),
    element(
      'p',
      {},
      `The grid is drawn for scale and is no thing in space. Its squares are ${String(SQUARE_GLY)} billion light-years across today and were smaller before. Galaxies hold together, and do not stretch with it.`,
    ),
    element(
      'p',
      {},
      element(
        'a',
        {
          href: 'https://github.com/serroba/histeclipse/blob/main/docs/cosmic-expansion.md',
          target: '_blank',
          rel: 'noopener noreferrer',
        },
        'Calculations and checks ↗',
      ),
    ),
  );
  // Opened, it takes more of a phone: the layout makes the room (`shell/layout.ts`).
  more.addEventListener('toggle', () => {
    more.dispatchEvent(new Event('science-resize', { bubbles: true }));
  });
  return more;
}

/** Whose light: the measured galaxies and quasars, farthest first, after the oldest light. */
function chooser(choose: (id: string) => void) {
  const select = element(
    'select',
    {},
    element('option', { value: OLDEST_LIGHT.id }, OLDEST_LIGHT.name),
  );
  select.addEventListener('change', () => {
    choose(select.value);
  });
  return {
    root: element('label', { class: 'light-choose' }, 'Follow the light of', select),
    select,
    fill(records: readonly Landmark[]) {
      const farthest = [...records].sort((a, b) => b.redshift - a.redshift);
      select.append(...farthest.map(({ id, name }) => element('option', { value: id }, name)));
    },
  };
}

export function lightStory(does: Does): LightStory {
  let told: Told | undefined;
  let records: readonly Landmark[] = [];
  const title = element('h3');
  const put = button('×', does.leave);
  put.className = 'thing-put';
  put.setAttribute('aria-label', 'Stop following this light');
  const source = chooser(does.choose);
  const notice = element('p', { role: 'status', hidden: '' });
  const words = element('p', { class: 'light-moment' });
  const pace = element('p', { class: 'light-pace' }, PACE_WORDS);
  const far = distances();
  const when = button('When it left', () => {
    if (told?.source) does.goTo(told.source.ageGyr);
  });
  const spaced = button('Today’s spacing', () => {
    does.space(told?.spacing === 'today' ? 'true' : 'today');
  });
  const about = element('div');
  const root = element(
    'section',
    // Hidden until one is followed: shown, it is told of alone (`ui/told/story.css`).
    { class: 'heart-story light-story', 'aria-label': 'Light on its way to us', hidden: '' },
    element('div', { class: 'thing-name' }, title, put),
    element(
      'div',
      { class: 'heart-body' },
      words,
      notice,
      element('div', { class: 'sky-actions' }, when, spaced),
      ...far.root,
      pace,
      source.root,
      explanation(about),
    ),
  );
  let shown: LightSource | null | undefined;
  return {
    root,
    catalogue(state) {
      notice.hidden = typeof state === 'object';
      if (state === 'loading') notice.textContent = 'Loading the measured galaxies…';
      else if (typeof state === 'function')
        notice.replaceChildren(
          'The measured galaxies could not be loaded. ',
          button('Try again', state),
        );
      else {
        records = state;
        source.fill(state);
        shown = undefined;
      }
    },
    tell(next) {
      told = next;
      const { source: of, moment, spacing, observed } = next;
      words.hidden = of === null;
      when.disabled = of === null;
      if (of !== null) {
        setText(words, momentWords(of, moment, spacing, observed));
        when.setAttribute('aria-pressed', String(leaving(of, moment.ageGyr)));
      }
      spaced.setAttribute('aria-pressed', String(spacing === 'today'));
      far.show(next);
      if (of === shown) return;
      shown = of;
      source.select.value = of?.id ?? '';
      setText(when, whenLeft(of));
      setText(
        title,
        of === null
          ? 'Light on its way to us'
          : of === OLDEST_LIGHT
            ? of.name
            : `Light from ${of.name}`,
      );
      about.replaceChildren(measured(records.find(({ id }) => id === of?.id)));
    },
  };
}
