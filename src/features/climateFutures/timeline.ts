import type { WarmingSeries } from '../../data/warmingSeries';
import { assessedWarming } from './assessed';
import { emissionsAt, type Pathways } from '../../data/emissions';
import type { WarmingLevels } from '../../data/warmingLevels';
import { WARMING_LEVELS } from '../../data/warmingTypes';
import type { Change, ClimateShown } from './shown';
import { element } from '../../ui/dom';
import { emissionsChart } from './emissionsChart';
import { latestLevel, milestones } from '../../data/warmingCrossings';
import { choices } from './choices';
import './timeline.css';

function crossings(change: Change) {
  const slots = WARMING_LEVELS.map((level) => {
    const period = element('small');
    const pick = element('button', { type: 'button' }, String(level) + '°C', period);
    let jump: number | null = null;
    pick.addEventListener('click', () => {
      if (jump !== null) change({ year: jump });
    });
    return {
      level,
      pick,
      update(year: number | null, text: string, active: boolean) {
        jump = year;
        period.textContent = text;
        pick.disabled = year === null;
        pick.classList.toggle('is-latest', active);
      },
    };
  });
  const description = element('p', { class: 'climate-milestone' });
  return {
    root: element(
      'div',
      {},
      description,
      element(
        'div',
        {
          class: 'climate-row climate-crossings',
          role: 'group',
          'aria-label': 'First crossing periods, central estimates',
        },
        ...slots.map((slot) => slot.pick),
      ),
    ),
    update(index: WarmingLevels, { scenario, year, variable }: ClimateShown) {
      const latest = latestLevel(index, scenario, year);
      const field = variable === 'temperature' ? 'Temperature' : 'Rainfall';
      description.textContent =
        latest === null
          ? 'No crossing of 1.5°C yet in the central estimate.'
          : field + ' · highest crossing so far ' + String(latest) + '°C';
      for (const row of milestones(index, scenario)) {
        slots
          .find((slot) => slot.level === row.level)
          ?.update(row.year, row.central?.join('–') ?? 'Not by 2100', latest === row.level);
      }
    },
  };
}

function reference(label: string, href: string): HTMLAnchorElement {
  return element('a', { href, target: '_blank', rel: 'noopener noreferrer' }, label);
}

function emissions() {
  const graph = emissionsChart('co2Emissions');
  const concentration = emissionsChart('co2');
  const forcing = emissionsChart('forcing');
  const estimate = element('strong');
  const uncertainty = element('p', { class: 'climate-fine' });
  const alternative = element('p', { class: 'climate-fine' });
  const value = element('strong');
  const air = element('span');
  const model = element('p');

  const root = element(
    'div',
    { class: 'climate-emissions' },
    element(
      'p',
      { class: 'climate-fine' },
      'Historical estimates from 1750 to 2014 lead into five scenarios. The highlighted line is the path picked; the dot is the year on the bar.',
    ),
    element('p', {}, 'Net CO₂ emissions · ', value),
    graph.root,
    element(
      'p',
      { class: 'climate-fine' },
      'After 2020 the lines join decade values. Negative means more CO₂ removed than released.',
    ),
    element('p', {}, 'Atmospheric CO₂ · ', air),
    concentration.root,
    element('p', {}, 'Effective radiative forcing · ', estimate),
    forcing.root,
    uncertainty,
    alternative,
    element(
      'p',
      { class: 'climate-fine' },
      'Forcing measures the change in Earth’s energy balance relative to 1750, including natural influences. Positive values favour warming. ',
      reference('IPCC AR6 Annex III', 'https://doi.org/10.5281/zenodo.5705391'),
    ),
    element(
      'div',
      { class: 'climate-fine' },
      model,
      reference('RCMIP', 'https://doi.org/10.5281/zenodo.4589727'),
      ' · ',
      reference(
        'Potsdam Carbon Clock',
        'https://www.pik-potsdam.de/en/institute/departments/climate-economics-and-policy/carbon-clock',
      ),
      ' estimates remaining CO₂ budgets for 1.5°C and 2°C. Budget exhaustion and temperature crossing can occur in different years.',
    ),
  );
  return {
    root,
    update(data: Pathways, { scenario, year }: ClimateShown) {
      const point = emissionsAt(data, scenario, year);
      graph.update(data, scenario, year, point);
      concentration.update(data, scenario, year, point);
      forcing.update(data, scenario, year, point);
      estimate.textContent = point.forcing.toFixed(2) + ' W/m²';
      uncertainty.textContent = `IPCC AR6 shading (5th–95th percentiles) · ${point.low.toFixed(2)}–${point.high.toFixed(2)} W/m²`;
      alternative.textContent = `RCMIP estimate for the same year · ${point.rcmip.toFixed(2)} W/m²`;
      value.textContent = (point.estimated ? '≈ ' : '') + point.annual.toFixed(1) + ' Gt CO₂/yr';
      air.textContent = String(Math.round(point.co2)) + ' ppm';
      model.textContent =
        point.model === 'REMIND-MAGPIE'
          ? 'This fossil-intensive path uses the Potsdam Institute’s REMIND–MAgPIE model.'
          : 'Scenario model · ' + point.model;
    },
  };
}

interface Timeline {
  /** The path picked and the one beside it, kept in reach. */
  readonly paths: HTMLElement;
  /** Global warming along the paths, then the crossings and the emissions behind them. */
  readonly world: HTMLElement;
  /** The paths' controls, brought up to date whether or not the evidence is open. */
  pick(selection: ClimateShown): void;
  update(
    index: WarmingLevels,
    selection: ClimateShown,
    data: Pathways | null,
    failed: boolean,
    warming?: WarmingSeries | null,
  ): void;
}

/** The path the bar's years follow, and the world's side of the evidence for it. */
export function timeline(change: Change): Timeline {
  const picker = choices(change);
  const assessment = assessedWarming((year) => {
    change({ year });
  });
  const stops = crossings(change);
  const rates = emissions();
  const loading = element('p');
  const details = element(
    'div',
    {},
    stops.root,
    element(
      'p',
      { class: 'climate-fine' },
      'IPCC central estimates. Tap a period to go to its midpoint. A crossing counts even if warming later falls.',
    ),
    loading,
    rates.root,
  );
  const paths = element('div', { class: 'timeline-controls' }, picker.root);
  return {
    paths,
    world: element('div', {}, assessment.root, details),
    pick(selection) {
      picker.update(selection);
      // Two paths' names stay over the evidence that is coloured by them (timeline.css).
      paths.classList.toggle('is-pair', selection.compare !== null);
    },
    update(index, selection, data, failed, warming = null) {
      assessment.update(selection, warming);
      details.hidden = selection.compare !== null;
      if (details.hidden) return;
      stops.update(index, selection);
      loading.hidden = data !== null;
      rates.root.hidden = data === null;
      if (data) rates.update(data, selection);
      else
        loading.textContent = failed
          ? 'Emissions unavailable. Crossing dates still work.'
          : 'Loading emissions…';
    },
  };
}
