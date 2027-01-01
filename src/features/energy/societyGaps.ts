import { accountYears, evidenceYears, nationalYears, societySpan } from '../../data/societyPlaces';
import type { Metric, Point } from '../../data/societyRates';
import type { Capabilities } from '../feature';
import type { ViewState } from '../../state/viewState';
import { WORLD_YEARS } from '../../data/worldYears';
import { isGroup, isContext } from './historicRates';
import { overseas } from './territoryRates';
import { earlierScope, statusOf } from './coverageKey';
import { date } from './societyEntry';
import type { Area } from './societyData';
import { element as el } from '../../ui/dom';
export function describeGap(
  detail: HTMLDetailsElement,
  area: Area,
  row: Point | undefined,
  year: number,
  m: Metric,
): void {
  detail.open = true;
  if (typeof row?.power === 'number') {
    detail.append(' Reporting boundaries differ. Total power is available in GW.');
    return;
  }
  if (area.code === 'MNE' && year > 1990 && year < 1997) {
    detail.append(
      ' Separate balances exist for 1990 and 1997–2004. This year has a combined account only.',
    );
    return;
  }
  const first = area.series.find((p) => p[m] !== null);
  if (first && first.year > year)
    detail.append(
      ' First separate reading here in ' + String(first.year) + '.' + earlierScope(area.code),
    );
}

export function missingTitle(area: Area, row: Point | undefined, m: Metric): string {
  if (area.code === 'LIE') return 'Why this estimate stays separate';
  if (isContext(area.code)) return 'Other evidence · no comparable total';
  return isGroup(area.code) || overseas(area.code) ? 'Outside period' : statusOf(row, m);
}

export function readingGap(
  area: Area,
  year: number,
  m: Metric,
  value: string,
  control: HTMLButtonElement,
  detail: HTMLDetailsElement,
): { brief: string; target: number | undefined } {
  const target =
    value === '—'
      ? area.series
          .filter((p) => p[m] !== null)
          .sort((a, b) => Math.abs(a.year - year) - Math.abs(b.year - year))[0]?.year
      : undefined;
  const ended = area.code === 'EW' && year > 1914;
  if (ended) {
    control.textContent = 'England and Wales · Ends in 1914';
    detail.hidden = true;
  }
  const brief = ended
    ? 'to 1914'
    : value === '—' && target !== undefined
      ? '— (' + String(target) + ')'
      : value;
  const short = area.code === 'EW' ? 'E&W' : area.code === 'SE' ? 'Sweden' : area.code;
  return { brief: short + ' ' + brief, target };
}
function gapTarget(state: ViewState) {
  const year = state.time.date.year;
  if (state.energyView === 'planet')
    return year < WORLD_YEARS.first ? WORLD_YEARS.first : WORLD_YEARS.last;
  if (state.energyView === 'accounts')
    return year < accountYears.first ? accountYears.first : accountYears.last;
  if (year > nationalYears.last) return nationalYears.last;
  // Period ends are valid returns, even though Play visits the opening dates.
  return [...evidenceYears, 38, 200, 900].reduce(
    (best, y) => (Math.abs(year - y) < Math.abs(year - best) ? y : best),
    100,
  );
}

export function showGap(
  state: ViewState,
  body: HTMLElement,
  track: Pick<Capabilities['yearsTrack'], 'visit'>,
): void {
  const planet = state.energyView === 'planet';
  body.append(
    el(
      'div',
      { class: 'energy-caption' },
      'No observation for this year. Gaps do not mean zero use.',
    ),
  );
  const target = gapTarget(state);
  const range = planet
    ? WORLD_YEARS
    : state.energyView === 'accounts'
      ? accountYears
      : societySpan(target);
  const back = el('button', { type: 'button' }, 'Return to ' + date(target));
  back.onclick = () => {
    track.visit(target, range);
  };
  body.append(back);
}
