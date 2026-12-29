import type { TopicId } from './topics';
import type { FishSource } from './fishPlan';
import type { CropSource } from './cropSource';
import { coasts } from './coasts';
import type { ElevationGrid } from '../../data/landSea';
import type { InlandSource } from './inlandSource';
import type { Gauges } from './gauges';
import type { OvershootSource } from './overshoot';
import type { HeatWorkFile } from './heatWorkGlobe';
import type { ThamesFile } from './thamesGlobe';
import type { FireSource } from './fireOutlook';
import type { DeficitSource } from './deficits';
import type { Exposure } from './exposure';
import type { Regions } from './regional';
import type { WarmingSeries } from '../../data/warmingSeries';
/** Compare all four projections at one point. Only the chosen level colours the globe. */
import type { Pathways } from '../../data/emissions';
import { crossingText } from '../../data/warmingCrossings';
import { coordinates } from './coordinates';
import { outsideNotice, type Measurements } from './measurements';
import { forecasts, type RowAsks } from './forecasts';
import { gridSize } from './placePlan';
import type { LocalFields } from './readings';
import type { GeoPoint } from '../../core/geo';
import {
  formatWarming,
  sampleWarming,
  type WarmingMap,
  type WarmingLevels,
} from '../../data/warmingLevels';
import { WARMING_LEVELS, type WarmingVariable } from '../../data/warmingTypes';
import type { LayerFactory } from '../../globe/layerHost';
import type { Change, ClimateShown } from './shown';
import { element } from '../../ui/dom';
import { joinGlobePanels, sayOnStrip } from '../../ui/globePanels';
import { amocOutlook } from './amocOutlook';
import type { CurtainSides } from './curtain';
import { placeLine } from './placeLine';
import { planSteps, type StepBeside } from './planSteps';
import { isSubject, subjectHead, SUBJECTS } from './subjects';
import './panel.css';

export interface ClimateView {
  readonly fields: LocalFields;
  readonly curtain?: CurtainSides | null;
  readonly shelf?: ElevationGrid | null;
  readonly coastFailed?: boolean;
  readonly regions?: Regions;
  readonly fisheries?: FishSource;
  readonly crops?: CropSource;
  readonly inland?: InlandSource;
  readonly gauges?: Gauges;
  readonly overshoot?: OvershootSource;
  readonly thames: ThamesFile;
  readonly heatWork: HeatWorkFile;
  readonly exposure?: Exposure;
  readonly rainfall?: Exposure;
  readonly fire?: FireSource;
  readonly deficits?: DeficitSource;
  readonly topic: TopicId;
  readonly selection: ClimateShown;
  readonly warming?: WarmingSeries | null;
  readonly pathways: Pathways | null;
  readonly emissionsFailed: boolean;
  readonly index: WarmingLevels | null;
  readonly point: GeoPoint;
  readonly picked: boolean;
  readonly data: readonly WarmingMap[] | null;
  readonly failed: boolean;
}

const VARIABLES = [
  ['temperature', 'Temperature'],
  ['precipitation', 'Rainfall'],
] as const;

export const AGREEMENT = {
  robust: 'Models agree on the direction of change.',
  notRobust: 'Natural variation can mask the change here.',
  conflicting: 'Models disagree on the direction of change.',
};

function button(label: string, choose: () => void): HTMLButtonElement {
  const control = element('button', { type: 'button', class: 'climate-pick' }, label);
  control.addEventListener('click', choose);
  return control;
}

function heading(close: () => void): HTMLElement {
  const exit = button('Close', close);
  exit.className = 'climate-close';
  exit.setAttribute('aria-label', 'Close climate futures');
  return element('header', {}, element('h2', {}, 'Climate futures'), exit);
}

/** A field's colour scale, as the globe paints it: the panel's, and the key's past today. */
export function scale(variable: WarmingVariable): HTMLElement {
  const temperature = variable === 'temperature';
  const ticks = temperature
    ? ['0°C', '+2', '+4', '+6', '+8', '≥10']
    : ['≤−40%', '−20', '0', '+20', '≥40%'];
  return element(
    'div',
    { class: `climate-scale is-${variable}` },
    element('div', { class: 'climate-ramp' }),
    element('div', { class: 'climate-ticks' }, ...ticks.map((tick) => element('span', {}, tick))),
  );
}

export function agreementKey(): HTMLElement {
  return element(
    'div',
    { class: 'climate-key' },
    element('span', { class: 'is-clear' }, 'Agree'),
    element('span', { class: 'is-weak' }, 'Weak signal'),
    element('span', { class: 'is-conflict' }, 'Disagree'),
  );
}

function agreementControls(agreement: HTMLInputElement, showSources: () => void): HTMLElement {
  const sources = button('IPCC sources', showSources);
  sources.className = 'climate-sources';
  sources.setAttribute('aria-label', 'IPCC sources and method');
  return element(
    'div',
    { class: 'climate-options' },
    element('label', {}, agreement, 'Show model agreement'),
    sources,
  );
}

const PINNED = 'Tap another place to move the pin.';
const FOLLOWING = 'Following the globe centre. Tap to pin a place.';

/** Keep the same four buttons focused as the view changes. Their values line up below. */
function comparison(change: Change, clearPlace: () => void) {
  const cells = WARMING_LEVELS.map((level) => ({
    level,
    pick: button(`${String(level)}°C`, () => {
      change({ level });
    }),
    reading: element('span'),
  }));
  const place = element('span');
  const unpin = button('Unpin', clearPlace);
  unpin.className = 'climate-unpin';
  unpin.setAttribute('aria-label', 'Unpin and follow the globe centre');
  const when = element('p', { class: 'climate-fine climate-level-years' });
  const guide = element('p', { class: 'climate-guide' });
  const status = element('p', { class: 'climate-status', role: 'status' });
  const root = element(
    'div',
    { class: 'climate-comparison' },
    element('p', {}, 'The world this much warmer than 1850–1900, whenever that is'),
    element(
      'div',
      { class: 'climate-row', role: 'group', 'aria-label': 'Global warming level' },
      ...cells.map(({ pick }) => pick),
    ),
    when,
    element(
      'div',
      { class: 'climate-local' },
      element('p', { class: 'climate-place' }, place, unpin),
      element(
        'div',
        { class: 'climate-row climate-values', role: 'group', 'aria-label': 'Local annual change' },
        ...cells.map(({ reading }) => reading),
      ),
      status,
      guide,
    ),
  );
  return {
    root,
    update({ selection, point, picked, data, failed, index }: ClimateView) {
      when.textContent = index === null ? '' : crossingText(index, selection.level);
      const { variable } = selection;
      let message = failed ? 'Could not load these projections.' : 'Loading projections…';
      let location = '';
      let footprint = '';
      for (const { level, pick, reading } of cells) {
        const selected = level === selection.level;
        pick.setAttribute('aria-pressed', String(selected));
        reading.classList.toggle('is-selected', selected);
        const map = data?.find((item) => item.level === level && item.variable === variable);
        if (map === undefined) {
          reading.textContent = '—';
          pick.removeAttribute('aria-description');
          continue;
        }
        const sample = sampleWarming(map, point.latitude, point.longitude);
        const value = formatWarming(variable, sample.value);
        reading.textContent = value;
        const evidence = `Mean of ${String(map.models)} simulations over 20-year periods.`;
        pick.setAttribute(
          'aria-description',
          `${value} here. ${evidence} ${AGREEMENT[sample.agreement]}`,
        );
        if (selected) {
          location = coordinates(sample.lat, sample.lon);
          footprint = gridSize(sample.lat) + '. ';
          message = `${evidence} ${AGREEMENT[sample.agreement]}`;
        }
      }
      unpin.hidden = !picked;
      place.textContent = location === '' ? 'Annual change' : `Annual change near ${location}`;
      guide.textContent = footprint + (picked ? PINNED : FOLLOWING);
      if (status.textContent !== message) status.textContent = message;
    },
  };
}

function mapFields(change: Change) {
  const variables = VARIABLES.map(([variable, name]) => ({
    variable,
    pick: button(name, () => {
      change({ variable });
    }),
    legend: scale(variable),
  }));
  const variablesRow = element(
    'div',
    { class: 'climate-row', role: 'group', 'aria-label': 'Climate variable' },
    ...variables.map(({ pick }) => pick),
  );
  return {
    variablesRow,
    legends: variables.map(({ legend }) => legend),
    update(selection: ClimateShown) {
      variablesRow.hidden = selection.page !== 'map';
      for (const { variable, pick, legend } of variables) {
        const active = selection.variable === variable;
        pick.setAttribute('aria-pressed', String(active));
        legend.hidden = !active || variablesRow.hidden;
      }
    },
  };
}
/**
 * What the panel is given: a year to show the evidence of, one no path covers, or the step of
 * London's plan that is followed (#2395).
 */
export type PanelView =
  | ClimateView
  | { readonly outside: number }
  /** A step of London's plan, with what is told beside it. */
  | ({ readonly step: number } & StepBeside);

/** What the panel is given, told apart. */
function sorted(given: PanelView | null): {
  readonly view: ClimateView | null;
  /** The year no path covers. */
  readonly year: number | null;
  readonly step: number | null;
  readonly beside?: StepBeside;
} {
  const none = { view: null, year: null, step: null };
  if (given === null) return none;
  if ('outside' in given) return { ...none, year: given.outside };
  if ('step' in given) return { ...none, step: given.step, beside: given };
  return { ...none, view: given };
}

/** The box that asks for the hatching where the models agree or not. */
function agreementBox(change: Change): HTMLInputElement {
  const box = element('input', { type: 'checkbox' });
  box.addEventListener('change', () => {
    change({ agreement: box.checked });
  });
  return box;
}

/**
 * The panel's line for the place (#2403). None with the hours heat takes on the globe: a
 * field's figure is not what is drawn then.
 */
function lineFor(view: ClimateView | null, heat: RowAsks['heat']): string | null {
  return view === null || heat.shown() !== null ? null : placeLine(view);
}

/**
 * Over a subject's own page, the way back to the topic its row is in (#2404). Going from one
 * page to another, the reader is kept where they are: at the head of the subject opened, or
 * back at the row that led to it. On a phone it is the sheet that scrolls, not the panel. The
 * control that was tapped is put away with its page, so the one that undoes it is held.
 */
function subjectOver(change: Change, { leads }: ReturnType<typeof forecasts>) {
  const head = subjectHead((page) => {
    change({ page: 'timeline', topic: SUBJECTS[page].topic });
  });
  /** What stands for the page left, on the page shown. */
  const place = (page: ClimateShown['page'], from: string): HTMLElement | null => {
    if (isSubject(page)) return head.back;
    return isSubject(from) ? leads[from] : null;
  };
  return {
    root: head.root,
    /** The panel shows `page`, and showed `from` before. */
    show(page: ClimateShown['page'], from: string | undefined): void {
      const held = document.activeElement;
      head.show(page);
      const to = from === undefined || from === page ? null : place(page, from);
      if (to === null) return;
      to.scrollIntoView({ block: 'nearest' });
      if (held === head.back || Object.values(leads).some((lead) => lead === held)) to.focus();
    },
  };
}

export function climatePanel(
  change: Change,
  close: () => void,
  clearPlace: () => void,
  showSources: () => void,
  asks: RowAsks,
  visit: Measurements,
): LayerFactory<PanelView | null> {
  return (host) => {
    const fields = mapFields(change);
    const compare = comparison(change, clearPlace);
    const agreement = agreementBox(change);
    const key = agreementKey();
    const amoc = amocOutlook();
    const coast = coasts(host, change);
    const outside = outsideNotice(change, visit);
    const projections = forecasts(change, clearPlace, asks);
    const subject = subjectOver(change, projections);
    const head = heading(close);
    const steps = planSteps(asks.plan, projections.wholePlan);
    const options = agreementControls(agreement, showSources);
    const evidence = element(
      'div',
      { class: 'climate-ahead-years' },
      subject.root,
      fields.variablesRow,
      compare.root,
      ...fields.legends,
      ...projections.nodes,
      options,
      amoc.root,
      coast.root,
      key,
    );
    const root = element(
      'section',
      { class: 'climate-panel', 'aria-label': 'Climate futures', hidden: '' },
      head,
      steps.root,
      outside.root,
      evidence,
    );
    joinGlobePanels(host.container, root, 0);

    function show(view: ClimateView): void {
      const { page } = view.selection;
      const from = root.dataset['page'];
      if (from !== page) root.scrollTop = 0;
      root.dataset['page'] = page;
      amoc.root.hidden = page !== 'amoc';
      options.hidden = page === 'coasts' || page === 'amoc' || page === 'timeline';
      compare.root.hidden = options.hidden;
      fields.update(view.selection);
      projections.update(view);
      compare.update(view);
      agreement.checked = view.selection.agreement;
      key.hidden = !agreement.checked || page !== 'map';
      subject.show(page, from);
    }
    return {
      update(given) {
        const { view, year, step, beside } = sorted(given);
        amoc.update(view?.selection.page === 'amoc' ? view : null);
        coast.update(view);
        root.hidden = given === null;
        evidence.hidden = view === null;
        if (view === null) delete root.dataset['page'];
        else show(view);
        // The plan followed has the panel to itself, under its own heading (#2395).
        head.hidden = step !== null;
        steps.update(step, view !== null, beside);
        sayOnStrip(root, outside.update(year) ?? lineFor(view, asks.heat));
      },
      dispose() {
        outside.dispose();
        coast.update(null);
        sayOnStrip(root, null);
        root.remove();
      },
    };
  };
}
