import type { TabletSky } from '../../tablets/tabletSky';
import { element } from '../../ui/dom';
import { circumstances, rotations, sites, survey } from './eclipseSurvey';
import './surveyPanel.css';

function select(label: string, values: readonly string[]) {
  return element(
    'select',
    { 'aria-label': label },
    ...values.map((value) => element('option', {}, value)),
  );
}

function table(headings: string[], rows: HTMLElement[]) {
  return element(
    'table',
    {},
    element(
      'thead',
      {},
      element('tr', {}, ...headings.map((h) => element('th', { scope: 'col' }, h))),
    ),
    element('tbody', {}, ...rows),
  );
}

export function surveyPanel(load: () => Promise<TabletSky>): HTMLElement {
  const site = select('Observing site', Object.keys(sites));
  const rotation = select('Earth rotation estimate', rotations);
  const summary = element('div', { 'aria-live': 'polite' }, 'Calculating local times…');
  const list = element('div');
  const all = element('details', {}, element('summary', {}, 'All 21 eclipses · 8 to 1 BCE'), list);
  const root = element(
    'section',
    { class: 'eclipse-survey' },
    element('h2', {}, 'Would a different viewpoint change the result?'),
    element(
      'p',
      {},
      'Try another location or change ΔT, the difference between the astronomical clock and Earth’s rotation. Lower and higher use the model’s uncertainty, about ±4½ minutes. Only the tables change. The skies stay in Jerusalem.',
    ),
    element('div', { class: 'survey-controls' }, site, rotation),
    summary,
    all,
    element(
      'small',
      {},
      'Julian dates and local mean solar times at NASA maximum. Phase boundaries are estimated from NASA’s peak plus or minus half the published duration. The horizon check uses the Moon’s centre at the start, peak and end of the dark phase, or the faint outer phase alone for penumbral eclipses. Near the horizon, terrain, refraction and twilight can change what people see.',
    ),
  );
  void load()
    .then((model) => {
      draw(model, site, rotation, summary, list);
      root.addEventListener('change', () => {
        draw(model, site, rotation, summary, list);
      });
    })
    .catch(() => {
      summary.textContent = 'Sky data unavailable. Revisit Evidence to retry.';
    });
  return root;
}

function draw(
  model: TabletSky,
  site: HTMLSelectElement,
  rotation: HTMLSelectElement,
  summary: HTMLElement,
  list: HTMLElement,
) {
  const place = sites[site.value as keyof typeof sites];
  const rows: HTMLElement[] = [];
  const featured: HTMLElement[] = [];
  let count = 0;
  for (const event of survey) {
    const { peak, kind, window, seconds, start, end } = circumstances(
      model,
      event,
      place,
      rotation.value,
    );
    const altitude = peak.moon.altitude.toFixed(1) + '°';
    const row = element(
      'tr',
      {},
      element('th', { scope: 'row' }, peak.date),
      element('td', {}, kind),
      element('td', {}, altitude),
      element('td', {}, window),
    );
    if (Math.min(Math.abs(start), Math.abs(end)) < 1) row.lastElementChild?.append(' *');
    rows.push(row);
    if (event.dark && window !== 'Below') count++;
    if (event.id === 4813 || event.id === 4821) {
      featured.push(
        element(
          'tr',
          {},
          element('th', { scope: 'row' }, peak.date),
          element('td', {}, peak.time),
          element('td', {}, altitude),
          element('td', {}, String(Math.round(seconds)) + ' s'),
        ),
      );
      row.className = 'featured-night';
    }
  }
  summary.replaceChildren(
    table(['Peak date', 'Time', 'Height', 'ΔT'], featured),
    element(
      'p',
      {},
      String(count) +
        ' eclipses have at least some dark shadow above the horizon here. Both featured eclipses stay above it through the dark phase.',
    ),
  );
  list.replaceChildren(
    table(['Peak date', 'Type', 'Height', 'Above horizon'], rows),
    element(
      'small',
      {},
      '* Within 1° of the horizon at a phase boundary. A peak below 0° can still leave part of the eclipse in view.',
    ),
  );
}
