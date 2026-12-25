/**
 * Picking what the halo carries (#2184). Beside the globe, a list of the curves, each with its
 * small drawing and its value in the year shown; on a phone, where the list would cover the
 * globe, a row of buttons over the years' track. Both end in the picked curve's sources. The
 * metals' halo (#2075) is picked with the same two.
 *
 * DOM glue; what they say is in `curveList.ts`.
 */

import type { HaloCurveId } from '../../data/haloCurves';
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

export interface CurvePickerView<Id extends string = HaloCurveId> {
  readonly picked: Id;
  readonly rows: readonly CurveRow<Id>[];
  readonly note: string;
  /** Each curve's small drawing, once loaded: the same map until one of them changes. */
  readonly sparks: ReadonlyMap<Id, readonly SparkLine[]>;
  /** Whether the list offers its door, if it has one. */
  readonly door?: boolean;
}

export interface CurveChoices<Id extends string = HaloCurveId> {
  readonly pick: (id: Id) => void;
  readonly sources: () => void;
  /** Another way to see what is picked, offered under the list (the metals' cubes, #2075). */
  readonly door?: { readonly label: string; readonly open: () => void };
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
  { pick }: CurveChoices<Id>,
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

function doorButton<Id extends string>({ door }: CurveChoices<Id>): HTMLButtonElement | null {
  if (door === undefined) return null;
  const button = element('button', { type: 'button', class: 'halo-door' }, door.label);
  button.addEventListener('click', door.open);
  return button;
}

/** One way of picking: shown or not, and what it shows. */
interface Way<Id extends string> {
  readonly root: HTMLElement;
  readonly buttons: readonly HTMLButtonElement[];
  update(view: CurvePickerView<Id>): void;
}

function list<Id extends string>(from: PickedFrom<Id>, choices: CurveChoices<Id>): Way<Id> {
  const rows = from.choices.map(({ id, name }) => {
    const spark = element('span', { class: 'halo-spark', 'aria-hidden': 'true' });
    const value = element('span', { class: 'halo-value' });
    return { spark, value, button: choice(id, choices, name, spark, value) };
  });
  const note = element('span');
  const door = doorButton(choices);
  let drawn: CurvePickerView<Id>['sparks'] | null = null;
  return {
    root: element(
      'section',
      {
        class: 'halo-list',
        'aria-label': from.title,
        'data-testid': `${from.testId}-list`,
        hidden: '',
      },
      element('p', { class: 'halo-title' }, from.title),
      ...rows.map(({ button }) => button),
      ...(door === null ? [] : [door]),
      element('p', { class: 'halo-note' }, note, ' ', sourcesButton(choices)),
    ),
    buttons: rows.map(({ button }) => button),
    update(view) {
      note.textContent = view.note;
      if (door !== null) door.hidden = view.door !== true;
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

function chips<Id extends string>(from: PickedFrom<Id>, choices: CurveChoices<Id>): Way<Id> {
  const buttons = from.choices.map(({ id, name }) => choice(id, choices, name));
  let picked: Id | null = null;
  // The ways of life's key's class with its own, so the bar folds and hides them together.
  const root = element(
    'div',
    {
      class: 'ways-legend halo-chips',
      role: 'group',
      'aria-label': from.title,
      'data-testid': `${from.testId}-chips`,
      hidden: '',
    },
    ...buttons,
    sourcesButton(choices),
  );
  return {
    root,
    buttons,
    update(view) {
      if (view.picked === picked) return;
      picked = view.picked;
      // The one picked in view, wherever along the row it is.
      const button = buttons[from.choices.findIndex(({ id }) => id === picked)];
      if (button !== undefined)
        root.scrollLeft = button.offsetLeft - (root.clientWidth - button.offsetWidth) / 2;
    },
  };
}

/** `overYears` puts the phone's row over the years' track. Null takes both away. */
export function curvePicker<Id extends string>(
  from: PickedFrom<Id>,
  choices: CurveChoices<Id>,
  overYears: (row: HTMLElement) => void,
): LayerFactory<CurvePickerView<Id> | null> {
  return (host) => {
    const beside = list(from, choices);
    const row = chips(from, choices);
    joinGlobePanels(host.container, beside.root, ORDER);
    overYears(row.root);
    let phone = false;
    let shown: CurvePickerView<Id> | null = null;
    function show(): void {
      beside.root.hidden = shown === null || phone;
      row.root.hidden = shown === null || !phone;
      if (shown === null) return;
      const { picked } = shown;
      const way = phone ? row : beside;
      way.buttons.forEach((button) => {
        button.setAttribute('aria-pressed', String(button.dataset['curve'] === picked));
      });
      way.update(shown);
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
        row.root.remove();
      },
    };
  };
}
