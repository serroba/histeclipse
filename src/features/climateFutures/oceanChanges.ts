import type { ScenarioId } from '../../data/warmingTypes';
import { element } from '../../ui/dom';
import { pathName } from './pathName';

// IPCC AR6 WGI Ch. 9 (executive summary and §9.2.1), WGII Ch. 3 (Fig. 3.5).
// Each row has its own period, baseline, uncertainty convention and coverage.
type Row = Partial<Record<ScenarioId, string>>;
export const temperature: Row = {
  'SSP1-2.6': '+0.86 (0.43–1.47)',
  'SSP2-4.5': '+1.51 (1.02–2.19)',
  'SSP3-7.0': '+2.19 (1.56–3.30)',
  'SSP5-8.5': '+2.89 (2.01–4.07)',
};
const oxygen: Row = {
  'SSP1-2.6': '−4.1 ± 4.2',
  'SSP2-4.5': '−6.6 ± 5.7',
  'SSP3-7.0': '−10.1 ± 6.7',
  'SSP5-8.5': '−11.2 ± 7.7',
};
const waves: Row = { 'SSP1-2.6': '4× (2–9×)', 'SSP5-8.5': '8× (3–15×)' };
const heat: Row = { 'SSP1-2.6': '2–4×', 'SSP5-8.5': '4–8×' };

export function estimates(label: string, paths: ScenarioId[], values: Row): HTMLElement {
  return element(
    'div',
    {},
    element('p', {}, label),
    element(
      'div',
      { class: 'ocean-values' },
      ...paths.map((id) =>
        element(
          'div',
          {},
          element('small', {}, ...pathName(id)),
          element('strong', {}, values[id] ?? 'Unavailable'),
        ),
      ),
    ),
  );
}

export function report(href: string, label: string): HTMLAnchorElement {
  return element('a', { href, target: '_blank', rel: 'noopener noreferrer' }, label);
}

export function oceanChanges(jump: (year: number) => void): {
  root: HTMLElement;
  update(year: number, paths: ScenarioId[]): void;
} {
  const period = element('div');
  const end = element('div');
  function action(year: number, label: string) {
    const button = element('button', { type: 'button' }, label);
    button.addEventListener('click', () => {
      jump(year);
    });
    return button;
  }
  const late = action(2090, 'See 2081–2100');
  const final = action(2100, 'See 2100');
  const root = element(
    'section',
    { 'aria-label': 'Global ocean changes' },
    element('strong', {}, 'Global ocean · 2081–2100 vs 1995–2014'),
    late,
    period,
    element('p', {}, 'Full-depth heat gain and ice sheets · 2100'),
    element(
      'p',
      { class: 'climate-fine' },
      'Heat gain is a multiple of the energy added in 1971–2018 (0.396 yottajoules).',
    ),
    final,
    end,
    element(
      'p',
      { class: 'climate-fine' },
      'IPCC AR6 · ',
      report('https://www.ipcc.ch/report/ar6/wg1/chapter/chapter-9/', 'Ocean and ice sheets'),
      ' · ',
      report('https://www.ipcc.ch/report/ar6/wg2/chapter/chapter-3/', 'Oxygen'),
    ),
  );
  return {
    root,
    update(year: number, paths: ScenarioId[]) {
      late.hidden = year >= 2081 && year <= 2100;
      final.hidden = year === 2100;
      period.replaceChildren();
      end.replaceChildren();
      if (late.hidden)
        period.append(
          estimates('Surface warming · °C (5th–95th percentiles)', paths, temperature),
          estimates('Marine heatwave frequency · likely range', paths, waves),
          estimates('Oxygen at 100–600 m · % change (very likely range)', paths, oxygen),
        );
      if (final.hidden)
        end.append(
          estimates('Heat gain · likely range', paths, heat),
          element(
            'p',
            { class: 'climate-fine' },
            'Ice sheet contributions to global sea level in 2100 vs 1995–2014. Likely ranges in cm. These are already included in the total.',
          ),
          estimates('Greenland', paths, {
            'SSP1-2.6': '1–10 cm',
            'SSP2-4.5': '4–13 cm',
            'SSP5-8.5': '9–18 cm',
          }),
          estimates('Antarctica', paths, {
            'SSP1-2.6': '3–27 cm',
            'SSP2-4.5': '3–29 cm',
            'SSP5-8.5': '3–34 cm',
          }),
        );
    },
  };
}
