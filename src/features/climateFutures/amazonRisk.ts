import type { ScenarioId } from '../../data/warmingTypes';
import { element } from '../../ui/dom';
import { report } from './oceanChanges';
import type { PlaceView } from './readings';
import { pathName } from './pathName';

// Warming labels in Fig. 1 and Extended Data Fig. 6, not the viewer's AR6 medians.
const levels: Partial<Record<ScenarioId, string>> = {
  'SSP1-2.6': '1.8°C',
  'SSP2-4.5': '2.8°C',
  'SSP3-7.0': '4.0°C',
  'SSP5-8.5': '4.9°C',
};

function period(year: number, paths: ScenarioId[]) {
  if (year === 2050) {
    return [
      element(
        'p',
        {},
        element('b', {}, 'By 2050, '),
        '10–47% of Amazon forests could face overlapping pressures such as drought and clearing. This measures exposure. The review gives no loss estimate for the selected pathways. ',
        report('https://doi.org/10.1038/s41586-023-06970-0', '2024 review'),
      ),
    ];
  }
  if (year >= 2090 && year <= 2099) {
    return [
      element(
        'p',
        {},
        '2090–2099 · Global warming above pre-industrial levels in the Potsdam study',
      ),
      ...paths.map((id) =>
        element(
          'p',
          {},
          ...pathName(id),
          ' · ',
          element('b', {}, levels[id] ?? 'Unavailable in this study'),
        ),
      ),
      element(
        'p',
        { class: 'climate-fine' },
        'Researchers held the decade’s climate steady to test long-term forest stability. A transition could take much longer than a decade.',
      ),
    ];
  }
  return [
    element(
      'p',
      { class: 'climate-fine' },
      'No study estimate shown for this year. Choose a study period to move the timeline.',
    ),
  ];
}

export function amazonRisk(jump: (year: number) => void): {
  root: HTMLElement;
  update: (view: Pick<PlaceView, 'year' | 'scenario'>, other: ScenarioId | null) => void;
} {
  const result = element('div', { 'aria-live': 'polite' });
  function go(year: number, label: string) {
    const button = element('button', { type: 'button', class: 'climate-pick' }, label);
    button.addEventListener('click', () => {
      jump(year);
    });
    return button;
  }
  const exposure = go(2050, '2050');
  const late = go(2090, '2090–2099');
  const root = element(
    'div',
    {},
    element('p', {}, element('b', {}, 'How does clearing change the risk?')),
    element(
      'p',
      {},
      'A Potsdam-led team modelled how clearing spreads drought downwind. Both warming ranges are relative to pre-industrial levels.',
    ),
    element(
      'p',
      {},
      element('b', {}, 'Without deforestation · 3.7–4.0°C. '),
      'Beyond this range, up to a third of the forest risked losing stability.',
    ),
    element(
      'p',
      {},
      element('b', {}, 'With 22–28% cleared · 1.5–1.9°C. '),
      'Under these combined pressures, 62–77% of the area shifted towards degraded ecosystems in the model.',
    ),
    element(
      'p',
      { class: 'climate-fine' },
      'Thresholds are uncertain. The study used rainfall from one climate model. The area estimates give no odds of collapse. ',
      report('https://doi.org/10.1038/s41586-026-10456-0', 'Potsdam study (2026)'),
    ),
    element(
      'p',
      {},
      'The ',
      report(
        'https://www.pik-potsdam.de/en/output/infodesk/tipping-elements/tipping-elements',
        'Potsdam Institute',
      ),
      ' estimates that widespread dieback could take 50–200 years once triggered.',
    ),
    element(
      'div',
      { class: 'climate-row', role: 'group', 'aria-label': 'Amazon study period on timeline' },
      exposure,
      late,
    ),
    result,
  );
  let previous = '';
  return {
    root,
    update({ year, scenario }, other) {
      const mid = year === 2050;
      const end = year >= 2090 && year <= 2099;
      const key = end ? [scenario, other].join('/') : String(mid);
      if (previous === key) return;
      previous = key;
      exposure.setAttribute('aria-pressed', String(mid));
      late.setAttribute('aria-pressed', String(end));
      result.replaceChildren(...period(year, other ? [scenario, other] : [scenario]));
    },
  };
}
