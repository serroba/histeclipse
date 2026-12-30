import { US_ENERGY } from '../../data/energyDownloads';
import { coverageNotes, rates, production, sweden, usHistory } from './worldNotes';
import { WorldPopulationSchema, WorldEnergySchema, type WorldEnergy } from '../../data/worldEnergy';
import type { LayerFactory } from '../../globe/layerHost';
import { WorldElectricitySchema, type WorldElectricity } from '../../data/worldElectricity';
import { generation } from './generation';
import { population1800 } from './population1800';
import { GENERATION_YEARS, WORLD_YEARS } from '../../data/worldYears';
import type { LayerLoad } from '../../state/activeLayers';
import { loadOnce, reportAll } from '../../state/loadOnce';
import type { ViewState } from '../../state/viewState';
import { astronomicalYear } from '../../time/year';
import { moveToYear } from '../../time/yearInput';
import { element } from '../../ui/dom';
import { joinGlobePanels, sayOnStrip } from '../../ui/globePanels';
import { getJson } from '../../util/fetchJson';
import type { FeatureContext } from '../feature';
import type { EnergyNeeds } from './needs';
import { worldChart } from './worldChart';

type Context = FeatureContext<EnergyNeeds>;
interface Reading {
  file: WorldEnergy | WorldElectricity | null;
  electricity: boolean;
  year: number;
  returnYear: number;
  failed: boolean;
  people: number[] | undefined;
}

function benchmarks(go: (year: number) => void) {
  const buttons = [1800, 1900, 1950].map((year) => {
    const button = element('button', { type: 'button' }, String(year));
    button.onclick = () => {
      go(year);
    };
    return button;
  });
  const nav = element(
    'div',
    { class: 'world-years', role: 'group', 'aria-label': 'Separate historical estimates' },
    element('span', {}, 'Estimates'),
    ...buttons,
  );
  const credit = element(
    'p',
    { class: 'energy-source' },
    'Adapted from ',
    element(
      'a',
      { href: 'https://doi.org/10.34659/eis.2026.97.2.1271', target: '_blank', rel: 'noopener' },
      'Bożena Horbaczewska, Energy in economics, p. 2',
    ),
    ', citing a 2022 study by Smil. © 2026 Economics and Environment. Both estimates remain under ',
    element(
      'a',
      {
        href: 'https://creativecommons.org/licenses/by-sa/4.0/',
        target: '_blank',
        rel: 'noopener',
      },
      'CC BY-SA 4.0',
    ),
    '.',
  );
  const biomass = element(
    'p',
    { class: 'energy-source' },
    'Separately, ',
    element(
      'a',
      { href: 'https://doi.org/10.13128/Substantia-700', target: '_blank', rel: 'noopener' },
      'Vaclav Smil’s 2019 study, p. 70',
    ),
    ', puts traditional biomass at about half of world primary energy in 1900. The two accounts may count fuels differently. Adapted under ',
    element('a', { href: US_ENERGY.licence, target: '_blank', rel: 'noopener' }, 'CC BY 4.0'),
    '.',
  );
  return {
    nav,
    credit,
    biomass,
    show(year: number) {
      buttons.forEach((button) => {
        button.setAttribute('aria-pressed', String(button.textContent === String(year)));
      });
      credit.hidden = year !== 1900 && year !== 1950;
      biomass.hidden = year !== 1900;
    },
  };
}

function readings(file: WorldEnergy, go: (year: number) => void) {
  const chart = worldChart(file, go);
  const amount = element('strong');
  const note = element('div', { class: 'energy-caption' });
  const estimates = benchmarks(go);
  const population = population1800(file.benchmark.approximateEJ);
  const annual = element('button', { type: 'button' });
  const root = element(
    'div',
    { class: 'world-readings' },
    amount,
    note,
    annual,
    estimates.nav,
    population,
    estimates.credit,
    estimates.biomass,
    chart.root,
    coverageNotes(),
    production(),
    rates(),
    usHistory(),
    sweden(),
  );
  return {
    root,
    show(year: number, people: number[] | undefined) {
      const early = year === file.benchmark.year;
      const available = year >= file.first && year <= file.last;
      chart.root.hidden = !available;
      estimates.show(year);
      population.hidden = !early;
      annual.hidden = available;
      const target = year > file.last ? file.last : file.first;
      annual.textContent = 'Go to annual supply · ' + String(target);
      annual.onclick = () => {
        go(target);
      };
      if (available) {
        amount.textContent = chart.update(year, people);
        note.textContent = 'Commercial supply before conversion. Excludes traditional biomass.';
      } else if (early) {
        amount.textContent = 'About ' + String(file.benchmark.approximateEJ) + ' exajoules (EJ)';
        note.textContent =
          'World estimate including traditional biomass. The series from 1965 excludes it, so the two cannot be compared directly. The US download below gives partial estimates only.';
      } else if (year === 1900 || year === 1950) {
        amount.textContent = year === 1900 ? 'Nearly 45 EJ' : 'About 100 EJ';
        note.textContent =
          'Rounded world primary energy estimate in exajoules. The source does not specify which traditional fuels it counts. Avoid direct comparison with 1800 or the annual series.';
      } else {
        amount.textContent = 'No figure for ' + String(year);
        note.textContent =
          'We show estimates for 1800, 1900 and 1950 and annual supply for 1965–2025. Gaps do not mean zero use.';
      }
      return amount.textContent;
    },
  };
}

function content(body: HTMLElement, go: (year: number) => void) {
  let supply: ReturnType<typeof readings> | undefined;
  let power: ReturnType<typeof generation> | undefined;
  return (row: Reading) => {
    if (!row.file) {
      const what = row.electricity ? 'World generation' : 'World supply';
      body.textContent = row.failed
        ? what + ' unavailable. The country map still works.'
        : 'Loading ' + what.toLowerCase() + '…';
      return null;
    }
    const view =
      'gross' in row.file
        ? (power ??= generation(row.file, go))
        : (supply ??= readings(row.file, go));
    if (body.firstChild !== view.root) body.replaceChildren(view.root);
    return view.show(row.year, row.people);
  };
}

function worldPanel(
  go: (year: number) => void,
  back: () => void,
  switchView: () => void,
  describe: (line: string | null) => void,
): LayerFactory<Reading | null> {
  return (host) => {
    const title = element('strong', { class: 'energy-title' });
    const button = element('button', { type: 'button' });
    button.onclick = back;
    const switcher = element('button', { type: 'button', class: 'world-switch' });
    switcher.onclick = switchView;
    const body = element('div');
    const panel = element(
      'section',
      {
        class: 'energy-panel world-energy',
        'aria-label': 'World energy',
        'data-testid': 'world-energy',
        hidden: '',
      },
      title,
      element('div', { class: 'world-actions' }, button, switcher),
      body,
    );
    joinGlobePanels(host.container, panel, 3);
    const show = content(body, go);
    let electricity = false;
    return {
      update(row) {
        const entering = panel.hidden;
        panel.hidden = !row;
        let line = null;
        if (row) {
          const label = row.electricity ? 'World electricity' : 'World primary energy';
          title.textContent = label + ' · ' + String(row.year);
          button.textContent = 'Country map · ' + String(row.returnYear);
          switcher.textContent = row.electricity ? 'Primary supply' : 'Electricity output';
          const value = show(row);
          if (value !== null) line = title.textContent + ' · ' + value;
          if (entering === true || electricity !== row.electricity) panel.scrollTop = 0;
          electricity = row.electricity;
        }
        describe(line);
        sayOnStrip(panel, line);
      },
    };
  };
}

function returnToMap(context: Context, previous: ViewState | null) {
  if (previous) context.camera.setCamera(previous.camera, 'instant');
  context.change((state) => {
    const year = Math.min(2024, Math.max(1990, state.time.date.year));
    return (
      previous ?? {
        ...state,
        energyView: 'countries',
        time: moveToYear(state.time, astronomicalYear(year)),
        yearsWindow: { first: 1990, last: 2024 },
      }
    );
  }, 'step');
}

function switchAccount(context: Context) {
  context.change((state) => {
    const generation = state.energyView === 'world';
    const span = generation ? GENERATION_YEARS : WORLD_YEARS;
    const year = state.time.date.year;
    return {
      ...state,
      energyView: generation ? 'electricity' : 'world',
      yearsWindow: {
        first: Math.min(year, span.first),
        last: Math.max(year, span.last),
      },
    };
  }, 'step');
}

/** Return to the selected country, date and zoom even after exploring earlier years. */
export function worldView(context: Context): {
  open(): void;
  show(state: ViewState, on: boolean): void;
  said(): string | null;
  load(): LayerLoad | null;
} {
  const { data, population, power } = records(context);
  let electricity = false;
  let annual = false;
  let before: ViewState | null = null;
  let said: string | null = null;
  let active = false;
  let key = '';
  const panel = mountWorld(
    context,
    () => electricity,
    () => before,
    (line) => {
      said = line;
    },
  );
  return {
    open() {
      context.change((state) => {
        before = state;
        const year = state.time.date.year;
        return {
          ...state,
          energyView: 'world',
          yearsWindow: {
            first: Math.min(year, WORLD_YEARS.first),
            last: Math.max(year, WORLD_YEARS.last),
          },
        };
      }, 'step');
    },
    show(state: ViewState, on: boolean) {
      active = on;
      electricity = state.energyView === 'electricity';
      const record = electricity ? power : data;
      if (on) record.want();
      else before = null;
      const year = state.time.date.year;
      annual = on && !electricity && year >= WORLD_YEARS.first && year <= WORLD_YEARS.last;
      if (annual) population.want();
      const next = [on, year, electricity, record.status(), population.status()].join('/');
      if (next === key) return;
      key = next;
      const returnYear = before?.time.date.year ?? Math.min(2024, Math.max(1990, year));
      panel.update(
        on
          ? {
              electricity,
              file: record.value(),
              people: population.value()?.worldPopulation,
              failed: record.status() === 'failed',
              year,
              returnYear,
            }
          : null,
      );
    },
    said: () => said,
    load: () =>
      electricity
        ? power.report(active)
        : annual
          ? reportAll(active, [data, population])
          : data.report(active),
  };
}

function records(context: Context) {
  const data = loadOnce({
    fetch: () =>
      getJson(context.fetchJson, context.base + 'data/world-energy.json', WorldEnergySchema),
    what: 'world energy supply',
    context,
  });
  const population = loadOnce({
    fetch: () =>
      getJson(
        context.fetchJson,
        context.base + 'data/world-energy-population.json',
        WorldPopulationSchema,
      ),
    what: 'world population',
    context,
  });
  const power = loadOnce({
    fetch: () =>
      getJson(
        context.fetchJson,
        context.base + 'data/world-electricity.json',
        WorldElectricitySchema,
      ),
    what: 'world electricity generation',
    context,
  });
  return { data, population, power };
}

function mountWorld(
  context: Context,
  isPower: () => boolean,
  previous: () => ViewState | null,
  describe: (line: string | null) => void,
) {
  return context.globe.addLayer(
    worldPanel(
      (year) => {
        context.yearsTrack.visit(
          year,
          isPower()
            ? GENERATION_YEARS
            : year < WORLD_YEARS.first
              ? { first: 1800, last: 2025 }
              : WORLD_YEARS,
        );
      },
      () => {
        returnToMap(context, previous());
      },
      () => {
        switchAccount(context);
      },
      describe,
    ),
  );
}
