import { link } from './societyReadings';
import { elementAt } from '../../util/arrays';
import type { ViewState, GeoPoint } from '../../state/viewState';
import { element as el } from '../../ui/dom';
import type { FeatureContext } from '../feature';
import type { EnergyNeeds } from './needs';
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
): HTMLSelectElement[] {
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
    menu.value = code;
    return menu;
  });
  return [metric, ...menus];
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
  if (areas.length === 1)
    return el(
      'div',
      { class: 'energy-source' },
      link('downloads/comparison/industry.csv', 'Annual inputs ↗'),
      ' · ',
      link('downloads/comparison/sources.txt', 'Credits ↗'),
    );
  const view = planet
    ? 'world'
    : areas.length === 2
      ? 'industry'
      : areas.length
        ? 'final'
        : 'history';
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
