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
  if (areas.length === 2) {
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
