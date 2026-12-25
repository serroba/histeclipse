/**
 * Picking what the halo carries (#2184). Beside the globe, a list of the curves, each with its
 * small drawing and its value in the year shown; on a phone, where the list would cover the
 * globe, a row of buttons over the years' track. Both end in the picked curve's sources.
 *
 * DOM glue; what they say is in `curveList.ts`.
 */

import { HALO_CURVES, HALO_NAMES, type HaloCurveId } from '../../data/haloCurves';
import type { LayerFactory } from '../../globe/layerHost';
import { element } from '../../ui/dom';
import { joinGlobePanels } from '../../ui/globePanels';
import { responsiveSheet } from '../../ui/mobileSheet';
import { SPARK, type CurveRow, type SparkLine } from './curveList';

const SVG = 'http://www.w3.org/2000/svg';
const NAME = 'Round the Earth';
/** Where the list goes in the column of panels: under the others' charts. */
const ORDER = 40;

export interface CurvePickerView {
  readonly picked: HaloCurveId;
  readonly rows: readonly CurveRow[];
  readonly note: string;
  /** Each curve's small drawing, once loaded: the same map until one of them changes. */
  readonly sparks: ReadonlyMap<HaloCurveId, readonly SparkLine[]>;
}

export interface CurveChoices {
  readonly pick: (id: HaloCurveId) => void;
  readonly sources: () => void;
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
function choice(
  id: HaloCurveId,
  { pick }: CurveChoices,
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

function sourcesButton({ sources }: CurveChoices): HTMLButtonElement {
  const button = element('button', { type: 'button', class: 'halo-sources' }, 'Sources');
  button.addEventListener('click', sources);
  return button;
}

/** One way of picking: shown or not, and what it shows. */
interface Way {
  readonly root: HTMLElement;
  readonly buttons: readonly HTMLButtonElement[];
  update(view: CurvePickerView): void;
}

function list(choices: CurveChoices): Way {
  const rows = HALO_CURVES.map((id) => {
    const spark = element('span', { class: 'halo-spark', 'aria-hidden': 'true' });
    const value = element('span', { class: 'halo-value' });
    return { spark, value, button: choice(id, choices, HALO_NAMES[id], spark, value) };
  });
  const note = element('span');
  let drawn: CurvePickerView['sparks'] | null = null;
  return {
    root: element(
      'section',
      { class: 'halo-list', 'aria-label': NAME, 'data-testid': 'halo-list', hidden: '' },
      element('p', { class: 'halo-title' }, NAME),
      ...rows.map(({ button }) => button),
      element('p', { class: 'halo-note' }, note, ' ', sourcesButton(choices)),
    ),
    buttons: rows.map(({ button }) => button),
    update(view) {
      note.textContent = view.note;
      view.rows.forEach((row, i) => {
        const value = rows[i]?.value;
        if (value !== undefined) value.textContent = row.value;
      });
      if (view.sparks === drawn) return;
      drawn = view.sparks;
      HALO_CURVES.forEach((id, i) => {
        const lines = view.sparks.get(id);
        rows[i]?.spark.replaceChildren(...(lines === undefined ? [] : [sparkOf(lines)]));
      });
    },
  };
}

function chips(choices: CurveChoices): Way {
  const buttons = HALO_CURVES.map((id) => choice(id, choices, HALO_NAMES[id]));
  let picked: HaloCurveId | null = null;
  // The ways of life's key's class with its own, so the bar folds and hides them together.
  const root = element(
    'div',
    {
      class: 'ways-legend halo-chips',
      role: 'group',
      'aria-label': NAME,
      'data-testid': 'halo-chips',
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
      const button = buttons[HALO_CURVES.indexOf(picked)];
      if (button !== undefined)
        root.scrollLeft = button.offsetLeft - (root.clientWidth - button.offsetWidth) / 2;
    },
  };
}

/** `overYears` puts the phone's row over the years' track. Null takes both away. */
export function curvePicker(
  choices: CurveChoices,
  overYears: (row: HTMLElement) => void,
): LayerFactory<CurvePickerView | null> {
  return (host) => {
    const beside = list(choices);
    const row = chips(choices);
    joinGlobePanels(host.container, beside.root, ORDER);
    overYears(row.root);
    let phone = false;
    let shown: CurvePickerView | null = null;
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
