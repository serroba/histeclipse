import { element } from '../../ui/dom';
import type { ScenarioId } from '../../data/warmingTypes';
import { coral } from './coral';
import { oceanTimeline, reading } from './ocean';
import { estimates, report, temperature } from './oceanChanges';
import type { PlaceView } from './readings';
import { pathName } from './pathName';

type View = Pick<PlaceView, 'year' | 'scenario'>;

export function coralOcean(
  jump: (year: number) => void,
  load = async () => (await import('./oceanSeries.json')).default,
): {
  root: HTMLDetailsElement;
  update: (view: View, other: ScenarioId | null) => void;
} {
  const heat = element('div');
  const ph = element('div');
  let previous: number | undefined;
  const late = element('button', { type: 'button' });
  const root = coral(
    element('p', {}, element('b', {}, 'Ocean warming and acidification')),
    element(
      'p',
      {},
      'Warmer seas make marine heatwaves more frequent. As seawater absorbs CO₂, its pH falls. Less carbonate is available for corals to build skeletons. After bleaching, reefs can erode faster than they grow.',
    ),
    element(
      'p',
      { class: 'climate-fine' },
      'Global ocean surface · Model averages and 5th–95th percentiles. Conditions at individual reefs vary.',
    ),
    ph,
    late,
    heat,
    element(
      'p',
      { class: 'climate-fine' },
      'IPCC AR6 · ',
      report(
        'https://doi.org/10.5285/98af2184e13e4b91893ab72f301790db',
        'pH · Fyfe and colleagues · CC BY 4.0',
      ),
      ' · ',
      report('https://www.ipcc.ch/report/ar6/wg1/chapter/chapter-9/', 'Warming'),
    ),
  );
  return oceanTimeline<View>(root, load, ({ year }, paths, series) => {
    const inPeriod = year >= 2081 && year <= 2100;
    if (!inPeriod) previous = undefined;
    late.hidden = inPeriod && previous === undefined;
    late.textContent =
      previous === undefined ? 'Compare warming in 2081–2100' : 'Back to ' + String(previous);
    late.onclick = () => {
      if (inPeriod) jump(previous ?? year);
      else {
        previous = year;
        jump(2090);
      }
    };
    heat.replaceChildren();
    if (inPeriod)
      heat.append(estimates('Surface warming · °C in 2081–2100 vs 1995–2014', paths, temperature));
    if (year === 2100) {
      ph.textContent = 'Surface pH unavailable in 2100. The series ends in 2099.';
    } else if (series) {
      const index = year - series.start;
      const { paths: rows } = series;
      ph.replaceChildren(
        element('p', {}, 'Surface pH · ' + String(year)),
        element(
          'div',
          { class: 'ocean-values' },
          ...paths.map((id) =>
            element('div', {}, element('small', {}, ...pathName(id)), reading(rows[id].ph[index])),
          ),
        ),
      );
    } else {
      ph.textContent = series === null ? 'Surface pH unavailable.' : 'Loading surface pH…';
    }
  });
}
