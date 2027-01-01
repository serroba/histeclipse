import { hasLocalBalance, overseas } from './territoryRates';
import { type Visit } from './balanceNotes';
import { isContext, isGroup, hasIEA } from './historicRates';
import { eurostat, hasEarlier } from './earlyEurope';
import { annualEnergy } from './taiwan';
import { amount } from './estimatedRates';
import { button, link } from './societyReadings';
import { elementAt } from '../../util/arrays';
import type { ViewState, GeoPoint } from '../../state/viewState';
import { element as el } from '../../ui/dom';
import type { FeatureContext } from '../feature';
import type { EnergyNeeds } from './needs';
import { nationalYears, industryYears } from '../../data/societyPlaces';
import type { Records } from './societyData';
type Context = FeatureContext<EnergyNeeds>;
interface Actions {
  fly(point: GeoPoint): void;
}
export function list(
  label: string,
  options: [string, string][],
  pick: (text: string) => void,
): HTMLSelectElement {
  const menu = el(
    'select',
    { 'aria-label': label },
    ...options.map(([id, name]) => el('option', { value: id }, name)),
  );
  menu.onchange = () => {
    pick(menu.value);
  };
  return menu;
}
export function selectors(
  context: Context,
  actions: Actions,
  state: ViewState,
  { areas, selected }: Records,
): HTMLElement[] {
  const metric = list(
    'Power measure',
    [
      ['person', 'W per person'],
      ['power', 'Total GW'],
    ],
    (value) => {
      context.change((s) => ({ ...s, energyBy: value === 'power' ? 'power' : 'person' }));
    },
  );
  metric.value = state.energyBy === 'person' ? 'person' : 'power';
  if (state.energyView === 'accounts') return [metric];
  if (areas.length <= 2) {
    const basis = list(
      'Energy inputs',
      [
        ['all', 'All inputs'],
        ['fuels', 'No food or feed'],
        ['coal', 'Coal only'],
      ],
      (value) => {
        context.change((s) => ({
          ...s,
          energyBasis: value === 'coal' || value === 'fuels' ? value : 'all',
        }));
      },
    );
    basis.value = state.energyBasis;
    return [metric, basis];
  }
  const display = list(
    '3D display',
    [
      ['spikes', 'All spikes'],
      ['clear', 'No labels'],
      ['pair', 'Pair only'],
      ['coverage', 'Coverage'],
      ['columns', 'Classic columns'],
    ],
    (value) => {
      context.change((s) => ({
        ...s,
        energyDisplay:
          value === 'coverage' || value === 'pair' || value === 'clear' || value === 'columns'
            ? value
            : 'spikes',
      }));
    },
  );
  display.value = state.energyDisplay;
  const menus = selected.map((code, i) => {
    const choices: [string, string][] = areas.map((a) => [a.code, a.name]);
    const menu = list(i === 0 ? 'First area' : 'Second area', choices, (value) => {
      const other = elementAt(selected, 1 - i);
      const peer = other === value ? code : other;
      const point = areas.find((a) => a.code === value)?.point;
      context.change(
        (s) => ({ ...s, energyArea: i === 0 ? value : peer, energyPeer: i === 0 ? peer : value }),
        'step',
      );
      if (point) actions.fly(point);
    });
    menu.classList.add('coverage-area');
    menu.value = code;
    return menu;
  });
  return [metric, display, ...menus, milestones(context, areas, selected, state.energyBy)];
}

function milestones(
  context: Context,
  areas: Records['areas'],
  selected: string[],
  measure: ViewState['energyBy'],
) {
  const metric = measure === 'person' ? 'person' : 'power';
  const pair = selected.map((code) => areas.find((a) => a.code === code));
  const heading = selected.join(' / ') + (metric === 'person' ? ' · W per person' : ' · GW');
  const dates = [1990, 2000, 2010, 2024].map((year) => {
    const step = button(String(year), () => {
      context.yearsTrack.visit(year, nationalYears);
    });
    step.dataset['year'] = String(year);
    for (const area of pair) {
      const label = amount(
        area?.series.find((p) => p.year === year),
        metric,
      );
      step.append(el('span', {}, label));
    }
    return step;
  });
  return el(
    'details',
    { class: 'energy-steps' },
    el('summary', {}, 'Follow this pair through time'),
    el('div', {}, heading),
    el('div', { class: 'energy-dates' }, ...dates),
    el('small', {}, 'Select a year to see it on Earth. A dash means no matching value.'),
  );
}

export function visitBalance(context: Context, actions: Actions, records: Records): Visit {
  return (slot, code, year) => {
    const current = elementAt(records.selected, slot);
    const other = elementAt(records.selected, 1 - slot);
    const peer = other === code ? current : other;
    if (current !== code) {
      context.change(
        (s) => ({
          ...s,
          energyArea: slot === 0 ? code : peer,
          energyPeer: slot === 1 ? code : peer,
        }),
        'step',
      );
      const point = records.areas.find((a) => a.code === code)?.point;
      if (point) actions.fly(point);
    }
    if (current === code)
      context.yearsTrack.visit(year, code === 'EW' ? industryYears : nationalYears);
  };
}

function sourceLinks(selected: string[], year: number) {
  const european = selected.some((code) => hasEarlier(code, year));
  if (selected.includes('TWN') || european)
    return el(
      'div',
      { class: 'energy-source' },
      ...(selected.includes('TWN')
        ? [link(annualEnergy(year), 'Taiwan national series ↗'), ' · ']
        : []),
      ...(european ? [link(eurostat, 'Eurostat balance ↗'), ' · '] : []),
      link('data/#energy-metabolism', 'UN series credits ↗'),
    );
  if (
    selected.some(
      (c) =>
        isContext(c) ||
        c === 'MHL' ||
        overseas(c) ||
        isGroup(c) ||
        hasIEA(c, year) ||
        hasLocalBalance(c, year) ||
        (c === 'UKR' && year >= 2015 && year <= 2020),
    )
  )
    return el(
      'div',
      { class: 'energy-source' },
      'Globe supplement. Country charts keep the original UN series.',
    );
  return null;
}

export function links(state: ViewState, { areas, selected, cases }: Records): HTMLElement {
  const year = state.time.date.year,
    planet = state.energyView === 'planet';
  if (state.energyView === 'accounts')
    return el(
      'div',
      { class: 'energy-source' },
      link(
        'compare/?view=history&a=united-states&b=sweden&year=' + String(year),
        'Compare accounts ↗',
      ),
      ' · ',
      link('downloads/comparison/sources.txt', 'Credits ↗'),
    );
  const supplements = sourceLinks(selected, year);
  if (supplements) return supplements;
  if (areas.length === 2 && year > 1914)
    return el(
      'div',
      { class: 'energy-source' },
      link('downloads/comparison/industry.csv', 'Annual inputs ↗'),
      ' · ',
      link('downloads/comparison/sources.txt', 'Credits ↗'),
    );
  const view = chartView(planet, areas.length);
  const params = new URLSearchParams({
    view,
    year: String(year),
    metric: state.energyBy === 'person' ? 'person' : 'power',
  });
  if (view === 'industry') params.set('basis', state.energyBasis);
  if (view === 'final')
    selected.forEach((id, i) => {
      params.set(i === 0 ? 'a' : 'b', id);
    });
  if (view === 'history' && cases[0]) params.set('a', cases[0].id);
  return el(
    'div',
    { class: 'energy-source' },
    link(
      'compare/?' + params.toString(),
      view === 'history' ? 'Compare accounts ↗' : 'Charts and methods ↗',
    ),
    ' · ',
    link(
      planet
        ? 'data/#world-energy'
        : view === 'final'
          ? 'data/#energy-metabolism'
          : 'downloads/comparison/sources.txt',
      'Credits ↗',
    ),
  );
}

function chartView(planet: boolean, count: number) {
  if (planet) return 'world';
  if (count === 2) return 'industry';
  return count ? 'final' : 'history';
}
