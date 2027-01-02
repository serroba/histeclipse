/**
 * The story of a way in to a black hole, told beside the view as the camera gets there: one short
 * text at a time, changing with the zoom, never over what it speaks of. M87's (`story.ts`) and
 * Omega Centauri's (`../cluster/clusterStory.ts`) are told with it. At the black hole every
 * published mass is a button, and the view draws what that one would mean.
 */

import { citedText } from '../../../ui/citedText';
import { element } from '../../../ui/dom';
import '../../../ui/told/story.css';
import './story.css';

/** A stretch of a way in, its widths in whatever its teller measures the view in. */
export interface StretchIn {
  readonly id: string;
  /** It begins where the view is this wide, and lasts to the next. */
  readonly from: number;
  /** How wide the view is at its stop. */
  readonly stop: number;
  /** Its name on the ruler and the buttons. */
  readonly name: string;
  readonly title: string;
  /** Cited, `[Label](sourceId)`. */
  readonly text: string;
}

export interface WayIn<S extends StretchIn> {
  /** What a screen reader calls it. */
  readonly label: string;
  /** Those stopped at, from the outside in. */
  readonly stops: readonly S[];
  /** The way back out from a stretch, if there is one. */
  readonly out: (stretch: S) => { readonly label: string; readonly run: () => void } | null;
  readonly to: (stretch: S) => void;
  /** What follows a stretch's text, and what its foot says. */
  readonly more: (stretch: S) => readonly HTMLElement[];
  readonly foot: (stretch: S) => readonly HTMLElement[];
}

export interface WayInStory<S extends StretchIn> {
  readonly root: HTMLElement;
  /** Tells of `stretch`, or nothing, in a view `width` wide (`widthInWords`), and how fast time
   * passes in it, where something moves. */
  tell(stretch: S | undefined, width: readonly [string, string], pace?: string): void;
}

/** The way on and the way back from a stretch. */
function ways<S extends StretchIn>(way: WayIn<S>, stretch: S): HTMLElement[] {
  const out = way.out(stretch);
  const next = way.stops.find(({ from }) => from < stretch.from);
  const button = (label: string, run: () => void) => {
    const made = element('button', { type: 'button' }, label);
    made.onclick = run;
    return made;
  };
  const buttons = [
    ...(out === null ? [] : [button(out.label, out.run)]),
    ...(next === undefined
      ? []
      : [
          button(`${next.name} →`, () => {
            way.to(next);
          }),
        ]),
  ];
  return buttons.length === 0 ? [] : [element('div', { class: 'sky-actions' }, ...buttons)];
}

const setText = (node: HTMLElement, text: string): void => {
  if (node.textContent !== text) node.textContent = text;
};

export function wayInStory<S extends StretchIn>(way: WayIn<S>): WayInStory<S> {
  const root = element('section', { class: 'heart-story', 'aria-label': way.label, hidden: '' });
  const width = element('strong');
  const against = element('span');
  const time = element('span', { class: 'heart-pace' });
  const title = element('h3');
  const scale = element(
    'p',
    { class: 'heart-scale' },
    element('span', {}, 'This view: '),
    width,
    ', ',
    against,
    time,
  );
  const body = element('div', { class: 'heart-body' });
  root.append(title, scale, body);
  let told: S | undefined;
  return {
    root,
    tell(stretch, [wide, beside], pace) {
      root.hidden = stretch === undefined;
      if (stretch === undefined) {
        told = undefined;
        return;
      }
      setText(width, wide);
      setText(against, beside);
      setText(time, pace === undefined ? '' : `. ${pace}.`);
      if (stretch === told) return;
      told = stretch;
      title.textContent = stretch.title;
      body.replaceChildren(
        element('p', {}, ...citedText(stretch.text)),
        ...way.more(stretch),
        ...ways(way, stretch),
        ...way.foot(stretch),
      );
      if (root.parentElement) root.parentElement.scrollTop = 0;
    },
  };
}

/** A mass to pick, and what is told of it once picked. */
export interface MassToPick {
  readonly button: string;
  /** In full, for a screen reader and a pointer held over it. */
  readonly label: string;
  /** Cited. */
  readonly told: string;
}

export interface Weighing<M extends MassToPick> {
  readonly ask: string;
  readonly group: string;
  readonly masses: readonly M[];
  readonly more: string;
  /** Cited, a paragraph each. */
  readonly why: readonly string[];
  /** The one picked from the start, where the view always draws one: then there is no picking
   * none. */
  readonly first?: M | undefined;
  /** One picked, or none. */
  readonly pick: (mass: M | null) => void;
}

/** Every mass as a button, and what the one picked rests on. */
export function weighing<M extends MassToPick>(of: Weighing<M>): HTMLElement {
  const told = element('p', { class: 'heart-mass-told', 'aria-live': 'polite' });
  const row = element('div', { class: 'heart-masses', role: 'group', 'aria-label': of.group });
  let picked: HTMLButtonElement | null = null;
  for (const mass of of.masses) {
    const button = element(
      'button',
      { type: 'button', 'aria-pressed': 'false', title: mass.label },
      mass.button,
    );
    button.setAttribute('aria-label', mass.label);
    const press = (on: boolean) => {
      picked?.setAttribute('aria-pressed', 'false');
      picked = on ? button : null;
      button.setAttribute('aria-pressed', String(on));
      told.replaceChildren(
        ...(on ? [element('strong', {}, mass.label), ...citedText(mass.told)] : []),
      );
    };
    button.onclick = () => {
      const on = picked !== button;
      if (!on && of.first !== undefined) return;
      press(on);
      of.pick(on ? mass : null);
    };
    if (mass === of.first) press(true);
    row.append(button);
  }
  return element(
    'div',
    { class: 'heart-weighing' },
    element('p', {}, element('strong', {}, 'How heavy is it? '), of.ask),
    row,
    told,
    element(
      'details',
      {},
      element('summary', {}, of.more),
      ...of.why.map((words) => element('p', {}, ...citedText(words))),
    ),
  );
}
