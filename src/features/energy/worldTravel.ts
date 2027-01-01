import { WORLD_SPANS, type WorldAccount } from '../../data/worldYears';
import type { ViewState } from '../../state/viewState';
import { astronomicalYear } from '../../time/year';
import { moveToYear } from '../../time/yearInput';
import type { FeatureContext } from '../feature';
import type { EnergyNeeds } from './needs';

type Context = FeatureContext<EnergyNeeds>;
export function returnToMap(context: Context, previous: ViewState | null): void {
  if (previous) context.camera.setCamera(previous.camera, 'instant');
  context.change((state) => {
    const year = Math.min(2024, Math.max(1990, state.time.date.year));
    return (
      previous ?? {
        ...state,
        energyChapter: null,
        energyView: 'countries',
        time: moveToYear(state.time, astronomicalYear(year)),
        yearsWindow: { first: 1990, last: 2024 },
      }
    );
  }, 'step');
}

export function switchAccount(context: Context, account: WorldAccount): void {
  context.change((state) => {
    const span = WORLD_SPANS[account];
    const year = state.time.date.year;
    return {
      ...state,
      energyChapter: null,
      energyView: account,
      yearsWindow: {
        first: Math.min(year, span.first),
        last: Math.max(year, span.last),
      },
    };
  }, 'step');
}
