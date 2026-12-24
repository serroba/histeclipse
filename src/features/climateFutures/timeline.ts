import type { WarmingSeries } from '../../data/warmingSeries';
import { assessedWarming } from './assessed';
import { emissionsAt, type Pathways } from '../../data/emissions';
import type { WarmingLevels } from '../../data/warmingLevels';
import { WARMING_LEVELS } from '../../data/warmingTypes';
import type { ClimateSelection } from '../../state/slices/climate';
import { element } from '../../ui/dom';
import { emissionsChart } from './emissionsChart';
import { latestLevel, milestones } from '../../data/warmingMilestones';
import { choices } from './choices';
import './timeline.css';

type Change = (patch: Partial<ClimateSelection>) => void;

// Playback belongs to this panel. A shared link always opens paused at the selected year.
function playback(change: Change) {
  const play = element('button', { type: 'button' }, 'Play');
  const slider = element('input', {
    type: 'range',
    min: '2020',
    max: '2100',
    step: '1',
    'aria-label': 'Scenario year',
  });
  const readout = element('strong');
  let timer: number | undefined;
  function stop() {
    window.clearInterval(timer);
    timer = undefined;
    play.textContent = 'Play';
  }
  function tick() {
    const year = Number(slider.value) + 1;
    if (year >= 2100) stop();
    change({ year: Math.min(2100, year) });
  }
  play.addEventListener('click', () => {
    if (timer !== undefined) {
      stop();
      return;
    }
    if (slider.value === '2100') change({ year: 2020 });
    play.textContent = 'Pause';
    timer = window.setInterval(tick, 380);
  });
  slider.addEventListener('input', () => {
    stop();
    change({ year: Number(slider.value) });
  });
  return {
    root: element('div', { class: 'climate-play' }, play, slider, readout),
    stop,
    update(year: number) {
      slider.value = String(year);
      readout.textContent = String(year);
    },
  };
}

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
    update(index: WarmingLevels, { scenario, year, variable }: ClimateSelection) {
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
      'Historical estimates through 2014 lead into five scenarios. The highlighted line follows your selection.',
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
    update(data: Pathways, { scenario, year }: ClimateSelection) {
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
  readonly root: HTMLElement;
  readonly stop: () => void;
  update(
    index: WarmingLevels,
    selection: ClimateSelection,
    data: Pathways | null,
    failed: boolean,
    warming?: WarmingSeries | null,
  ): void;
}

export function timeline(change: Change, place?: HTMLElement): Timeline {
  const clock = playback(change);
  const pauseAndChange: Change = (patch) => {
    clock.stop();
    change(patch);
  };
  const picker = choices(pauseAndChange);
  const assessment = assessedWarming((year) => {
    pauseAndChange({ year });
  });
  const stops = crossings(pauseAndChange);
  const rates = emissions();
  const loading = element('p');
  const details = element(
    'div',
    {},
    stops.root,
    element(
      'p',
      { class: 'climate-fine' },
      'IPCC central estimates. Tap a period for its midpoint. A crossing counts even if warming later falls.',
    ),
    loading,
    rates.root,
  );
  const root = element(
    'div',
    { class: 'climate-timeline' },
    element('div', { class: 'timeline-controls' }, picker.root, clock.root),
    assessment.root,
    ...(place ? [place] : []),
    details,
  );
  return {
    root,
    stop: clock.stop,
    update(
      index: WarmingLevels,
      selection: ClimateSelection,
      data: Pathways | null,
      failed: boolean,
      warming: WarmingSeries | null = null,
    ) {
      picker.update(index, selection);
      clock.update(selection.year);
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
