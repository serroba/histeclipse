/**
 * Picking what the halo carries (#2184). Beside the globe, a list of the curves, each with its
 * small drawing and its value in the year shown; on a phone, where the list would cover the
 * globe, a row of buttons over the years' track. Both end in the picked curve's sources. The
 * metals' halo (#2075) is picked with the same two.
 *
 * DOM glue; what they say is in `curveList.ts`.
 */

import type { HaloCurveId } from '../../data/haloCurves';
import type { FuelSide } from '../../state/slices/extraction';
import type { LayerFactory } from '../../globe/layerHost';
import { element } from '../../ui/dom';
import { joinGlobePanels } from '../../ui/globePanels';
import { responsiveSheet } from '../../ui/mobileSheet';
import { SPARK, type CurveRow, type SparkLine } from './curveList';

const SVG = 'http://www.w3.org/2000/svg';
/** Where the list goes in the column of panels: under the others' charts. */
const ORDER = 40;

/** What there is to pick from, in its order. */
export interface PickedFrom<Id extends string> {
  /** The list's title, and what a screen reader calls the list and the row. */
  readonly title: string;
  /** The tests find them by `<testId>-list` and `<testId>-chips`. */
  readonly testId: string;
  readonly choices: readonly { readonly id: Id; readonly name: string }[];
}

/** A colour, and what it is of. */
interface KeyColour {
  readonly name: string;
  readonly colour: string;
}

export interface CurvePickerView<Id extends string = HaloCurveId, Side extends string = FuelSide> {
  readonly picked: Id;
  readonly rows: readonly CurveRow<Id>[];
  readonly note: string;
  /** The dates of the curve and the ground can differ from each other and the clock. */
  readonly evidence?: string;
  readonly returnTo?: { readonly label: string; readonly go: () => void };
  /** Each curve's small drawing, once loaded: the same map until one of them changes. */
  readonly sparks: ReadonlyMap<Id, readonly SparkLine[]>;
  /** Which side of the lights' switch is on; without one, the switch is not offered. */
  readonly side?: Side;
  /** What the lights' colours mean, after the note; none where it is not said. */
  readonly key?: readonly KeyColour[];
  /** What the halo's own bands are, on a phone, which has no note to say it (#2062). */
  readonly bands?: readonly KeyColour[];
  /** Whether the list offers its door, if it has one. */
  readonly door?: boolean;
}

export interface CurveChoices<Id extends string = HaloCurveId, Side extends string = FuelSide> {
  readonly pick: (id: Id) => void;
  readonly sources: () => void;
  /** Another way to see what is picked, offered under the list (the metals' cubes, #2075). */
  readonly door?: { readonly label: string; readonly open: () => void };
  /** What the lights on the ground show (#2077, #2078): a switch on the list and the row. */
  readonly lights?: LightsSwitch<Side>;
}

interface LightsSwitch<Side extends string> {
  /** What the switch is called, before the side that is on. */
  readonly title: string;
  readonly sides: readonly {
    readonly id: Side;
    readonly name: string;
    /** What a phone's one button says while it is on. */
    readonly chip: string;
  }[];
  readonly pick: (id: Side) => void;
}

/** A curve's drawing: its paths in their colours, its record over them. */
function sparkOf(lines: readonly SparkLine[]): SVGSVGElement {
  const root = document.createElementNS(SVG, 'svg');
  root.setAttribute('viewBox', `0 0 ${String(SPARK.width)} ${String(SPARK.height)}`);
  root.append(
    ...lines.map(({ d, colour }) => {
      const line = document.createElementNS(SVG, 'path');
      line.setAttribute('d', d);
      if (colour === null) line.setAttribute('class', 'is-record');
      else line.style.stroke = colour;
      return line;
    }),
  );
  return root;
}

/** A button that says whether it is the one picked, and picks its curve. */
function choice<Id extends string>(
  id: Id,
  { pick }: Pick<CurveChoices<Id>, 'pick'>,
  ...parts: readonly (Node | string)[]
): HTMLButtonElement {
  const button = element(
    'button',
    { type: 'button', 'data-curve': id, 'aria-pressed': 'false' },
    ...parts,
  );
  button.addEventListener('click', () => {
    pick(id);
  });
  return button;
}

function sourcesButton({ sources }: Pick<CurveChoices, 'sources'>): HTMLButtonElement {
  const button = element('button', { type: 'button', class: 'halo-sources' }, 'Sources');
  button.addEventListener('click', sources);
  return button;
}

function doorButton({ door }: Pick<CurveChoices, 'door'>): HTMLButtonElement | null {
  if (door === undefined) return null;
  const button = element('button', { type: 'button', class: 'halo-door' }, door.label);
  button.addEventListener('click', door.open);
  return button;
}

/** The lights' switch: how it is drawn, and which side is on. */
interface Switched<Side extends string> {
  readonly root: HTMLElement;
  update(side: Side | undefined): void;
}

/** Beside the globe: every side, the one on pressed. */
function everySide<Side extends string>({
  title,
  sides,
  pick,
}: LightsSwitch<Side>): Switched<Side> {
  const buttons = sides.map(({ id, name }) => {
    const button = element('button', { type: 'button', 'data-side': id }, name);
    button.addEventListener('click', () => {
      pick(id);
    });
    return button;
  });
  const root = element(
    'div',
    { class: 'halo-lights', role: 'group', 'aria-label': title },
    element('span', {}, title),
    ...buttons,
  );
  return {
    root,
    update(side) {
      root.hidden = side === undefined;
      for (const button of buttons)
        button.setAttribute('aria-pressed', String(button.dataset['side'] === side));
    },
  };
}

/** On a phone, where the row is short: one button that says the side on, and turns to the next. */
function oneButton<Side extends string>({ sides, pick }: LightsSwitch<Side>): Switched<Side> {
  const button = element('button', { type: 'button', class: 'halo-lights-chip' });
  let on: Side | undefined;
  button.addEventListener('click', () => {
    const next = sides[(sides.findIndex(({ id }) => id === on) + 1) % sides.length];
    if (next !== undefined) pick(next.id);
  });
  return {
    root: button,
    update(side) {
      on = side;
      button.hidden = side === undefined;
      button.textContent = sides.find(({ id }) => id === side)?.chip ?? '';
    },
  };
}

/** What the colours mean: a dot of each, and its word. */
function keyOf() {
  const root = element('span', { class: 'halo-key' });
  return {
    root,
    update({ key = [] }: Pick<CurvePickerView, 'key'>): void {
      root.replaceChildren(
        ...key.map(({ name, colour }) => {
          const each = element('span', {}, name);
          each.style.setProperty('--fuel', colour);
          return each;
        }),
      );
    },
  };
}

/** Keep dates in sight while the choices scroll. At a gap, return to the same subject. */
function evidenceLine(phone: boolean) {
  const dates = element('span');
  const back = element('button', { type: 'button', hidden: '' });
  const root = element(
    'div',
    {
      class: phone ? 'ways-legend halo-evidence' : 'halo-evidence',
      hidden: '',
    },
    dates,
    back,
  );
  let action: CurvePickerView['returnTo'];
  let shown: string | undefined;
  back.addEventListener('click', () => action?.go());
  return {
    root,
    update(
      view: Pick<CurvePickerView, 'evidence' | 'returnTo'> | null,
      selected: HTMLElement | undefined,
    ) {
      action = view?.returnTo;
      if (action === undefined && document.activeElement === back)
        selected?.focus({ preventScroll: true });
      root.hidden = view?.evidence === undefined;
      if (shown !== view?.evidence) {
        shown = view?.evidence;
        dates.replaceChildren(
          ...(shown?.split(' · ') ?? []).map((part) => element('span', {}, part)),
        );
      }
      back.hidden = action === undefined;
      if (action && back.textContent !== action.label) back.textContent = action.label;
    },
  };
}

/** One way of picking: shown or not, and what it shows. */
interface Way<Id extends string, Side extends string> {
  readonly root: HTMLElement;
  readonly buttons: readonly HTMLButtonElement[];
  update(view: CurvePickerView<Id, Side>): void;
}

function list<Id extends string, Side extends string>(
  from: PickedFrom<Id>,
  choices: CurveChoices<Id, Side>,
): Way<Id, Side> {
  const rows = from.choices.map(({ id, name }) => {
    const spark = element('span', { class: 'halo-spark', 'aria-hidden': 'true' });
    const value = element('span', { class: 'halo-value' });
    return { spark, value, button: choice(id, choices, name, spark, value) };
  });
  const evidence = evidenceLine(false);
  const note = element('span');
  const key = keyOf();
  const door = doorButton(choices);
  const lights = choices.lights === undefined ? null : everySide(choices.lights);
  let drawn: CurvePickerView<Id>['sparks'] | null = null;
  return {
    root: element(
      'section',
      {
        class: `halo-list is-${from.testId}-list`,
        'aria-label': from.title,
        'data-testid': `${from.testId}-list`,
        hidden: '',
      },
      element('p', { class: 'halo-title' }, from.title),
      ...rows.map(({ button }) => button),
      ...(door === null ? [] : [door]),
      ...(lights === null ? [] : [lights.root]),
      evidence.root,
      element('p', { class: 'halo-note' }, note, ' ', key.root, sourcesButton(choices)),
    ),
    buttons: rows.map(({ button }) => button),
    update(view) {
      evidence.update(
        view,
        rows.find(({ button }) => button.dataset['curve'] === view.picked)?.button,
      );
      note.textContent = view.note;
      key.update(view);
      if (door !== null) door.hidden = view.door !== true;
      lights?.update(view.side);
      view.rows.forEach((row, i) => {
        const value = rows[i]?.value;
        if (value !== undefined) value.textContent = row.value;
      });
      if (view.sparks === drawn) return;
      drawn = view.sparks;
      from.choices.forEach(({ id }, i) => {
        const lines = view.sparks.get(id);
        rows[i]?.spark.replaceChildren(...(lines === undefined ? [] : [sparkOf(lines)]));
      });
    },
  };
}

function chips<Id extends string, Side extends string>(
  from: PickedFrom<Id>,
  choices: CurveChoices<Id, Side>,
): Way<Id, Side> {
  const buttons = from.choices.map(({ id, name }) => choice(id, choices, name));
  const lights = choices.lights === undefined ? null : oneButton(choices.lights);
  let picked: Id | null = null;
  let side: Side | undefined;
  const sources = sourcesButton(choices);
  // The ways of life's key's class with its own, so the bar folds and hides them together.
  const root = element(
    'div',
    {
      class: `ways-legend halo-chips is-${from.testId}`,
      role: 'group',
      'aria-label': from.title,
      'data-testid': `${from.testId}-chips`,
      hidden: '',
    },
    ...(lights === null ? [] : [lights.root]),
    ...buttons,
    sources,
  );
  return {
    root,
    buttons,
    update(view) {
      lights?.update(view.side);
      if (view.picked === picked && view.side === side) return;
      side = view.side;
      picked = view.picked;
      // The one picked in view, wherever along the row it is; the first, with what stands before it.
      const i = from.choices.findIndex(({ id }) => id === picked);
      const button = buttons[i];
      if (i === 0) root.scrollLeft = 0;
      else if (button !== undefined) {
        // Centre the selected metal between the sticky Lights and Sources buttons.
        const left = from.testId === 'metals' ? (lights?.root.offsetWidth ?? 0) : 0;
        const room = root.clientWidth - left - sources.offsetWidth;
        root.scrollLeft = button.offsetLeft - left - (room - button.offsetWidth) / 2;
      }
    },
  };
}

/** `overYears` puts the phone's row over the years' track. Null takes both away. */
export function curvePicker<Id extends string, Side extends string = FuelSide>(
  from: PickedFrom<Id>,
  choices: CurveChoices<Id, Side>,
  overYears: (row: HTMLElement) => void,
): LayerFactory<CurvePickerView<Id, Side> | null> {
  return (host) => {
    const beside = list(from, choices);
    const row = chips(from, choices);
    const evidence = evidenceLine(true);
    // Over the phone's row, the ways of life's key's class so the bar folds and hides it too.
    const bands = keyOf();
    const over = element('div', { class: 'ways-legend halo-bands', hidden: '' }, bands.root);
    joinGlobePanels(host.container, beside.root, ORDER);
    overYears(evidence.root);
    overYears(over);
    overYears(row.root);
    let phone = false;
    let shown: CurvePickerView<Id, Side> | null = null;
    function show(): void {
      beside.root.hidden = shown === null || phone;
      row.root.hidden = shown === null || !phone;
      over.hidden = !phone || shown?.bands === undefined;
      evidence.update(
        phone ? shown : null,
        row.buttons.find((button) => button.dataset['curve'] === shown?.picked),
      );
      if (shown === null) return;
      const { picked } = shown;
      const way = phone ? row : beside;
      way.buttons.forEach((button) => {
        button.setAttribute('aria-pressed', String(button.dataset['curve'] === picked));
      });
      way.update(shown);
      bands.update({ key: shown.bands ?? [] });
    }
    responsiveSheet((mobile) => {
      phone = mobile;
      show();
      return () => undefined;
    });
    return {
      update(view) {
        shown = view;
        show();
      },
      dispose() {
        beside.root.remove();
        evidence.root.remove();
        over.remove();
        row.root.remove();
      },
    };
  };
}
