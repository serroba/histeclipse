import { US_ENERGY } from '../../data/usEnergyHistory';
import { WorldPopulationSchema, WorldEnergySchema, type WorldEnergy } from '../../data/worldEnergy';
import type { LayerFactory } from '../../globe/layerHost';
import { WORLD_YEARS } from '../../data/worldYears';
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
  file: WorldEnergy | null;
  year: number;
  returnYear: number;
  failed: boolean;
  people: number[] | undefined;
}

function usHistory() {
  const link = (href: string, text: string) =>
    element('a', { href, target: '_blank', rel: 'noopener' }, text);
  return element(
    'details',
    { class: 'energy-source' },
    element('summary', {}, 'US energy history · 1635–2025'),
    element(
      'p',
      {},
      'Selected years only. In 1800 we have estimates for wind, water and coal. The nearest wood figures are decade averages. There is no national total for that year.',
    ),
    element(
      'p',
      {},
      'Territories and fuel definitions change. EIA primary consumption, reconstructed inputs and UN balances use different units and scopes. Keep them separate.',
    ),
    element(
      'p',
      {},
      'US EIA, UNdata and UNSD. Selected inputs from ',
      link('https://doi.org/10.3390/en7127955', 'O’Connor and Cleveland’s study'),
      ', ',
      link(US_ENERGY.licence, 'CC BY 4.0'),
      '.',
    ),
    link(US_ENERGY.notes, 'Units, credits and codes'),
    ' · ',
    link(US_ENERGY.csv, 'US history (CSV)'),
  );
}

function coverageNotes() {
  return element(
    'details',
    { class: 'energy-source' },
    element('summary', {}, 'How the figures differ'),
    element(
      'p',
      {},
      'Primary energy counts supply before conversion. The country map counts what reaches end users. Subtracting the two cannot tell us how much was lost.',
    ),
    element(
      'p',
      {},
      element(
        'a',
        { href: 'https://doi.org/10.1186/s13705-019-0193-4', target: '_blank', rel: 'noopener' },
        'Erker and colleagues',
      ),
      ', citing Grübler, give a rounded estimate for 1800. It includes traditional biomass such as firewood. The annual figures exclude it. Between 1800 and 1965 we show only two published estimates. Permission to republish the fuller reconstruction is unconfirmed. We never fill the gaps.',
    ),
    element(
      'p',
      {},
      'Energy Institute Statistical Review of World Energy 2026, processed by Our World in Data. One exajoule (EJ) is about 278 terawatt-hours. For average watts per person we use the World Bank population and the hours in each year.',
    ),
    element(
      'a',
      { href: './data/#world-energy', target: '_blank', rel: 'noopener' },
      'Sources and data',
    ),
  );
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
  const annual = element('button', { type: 'button' });
  const root = element(
    'div',
    { class: 'world-readings' },
    amount,
    note,
    annual,
    estimates.nav,
    estimates.credit,
    estimates.biomass,
    chart.root,
    coverageNotes(),
    usHistory(),
  );
  return {
    root,
    show(year: number, people: number[] | undefined) {
      const early = year === file.benchmark.year;
      const available = year >= file.first && year <= file.last;
      chart.root.hidden = !available;
      estimates.show(year);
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

function worldPanel(
  go: (year: number) => void,
  back: () => void,
  describe: (line: string | null) => void,
): LayerFactory<Reading | null> {
  return (host) => {
    const title = element('strong', { class: 'energy-title' });
    const button = element('button', { type: 'button' });
    button.onclick = back;
    const body = element('div');
    const panel = element(
      'section',
      {
        class: 'energy-panel world-energy',
        'aria-label': 'World primary energy',
        'data-testid': 'world-energy',
        hidden: '',
      },
      title,
      button,
      body,
    );
    joinGlobePanels(host.container, panel, 3);
    let view: ReturnType<typeof readings> | undefined;
    return {
      update(row) {
        const entering = panel.hidden;
        panel.hidden = !row;
        let line = null;
        if (row) {
          title.textContent = 'World primary energy · ' + String(row.year);
          button.textContent = 'Country map · ' + String(row.returnYear);
          if (!row.file) {
            body.textContent = row.failed
              ? 'World supply unavailable. The country map still works.'
              : 'Loading world supply…';
          } else {
            if (!view) {
              view = readings(row.file, go);
              body.replaceChildren(view.root);
            }
            line = title.textContent + ' · ' + view.show(row.year, row.people);
          }
          if (entering === true) panel.scrollTop = 0;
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

/** Return to the selected country, date and zoom even after exploring earlier years. */
export function worldView(context: Context): {
  open(): void;
  show(state: ViewState, on: boolean): void;
  said(): string | null;
  load(): LayerLoad | null;
} {
  const { data, population } = records(context);
  let annual = false;
  let before: ViewState | null = null;
  let said: string | null = null;
  let active = false;
  let key = '';
  const panel = context.globe.addLayer(
    worldPanel(
      (year) => {
        context.yearsTrack.visit(
          year,
          year < WORLD_YEARS.first ? { first: 1800, last: 2025 } : WORLD_YEARS,
        );
      },
      () => {
        returnToMap(context, before);
      },
      (line) => {
        said = line;
      },
    ),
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
      if (on) data.want();
      else before = null;
      const year = state.time.date.year;
      annual = on && year >= WORLD_YEARS.first && year <= WORLD_YEARS.last;
      if (annual) population.want();
      const next = [on, year, data.status(), population.status()].join('/');
      if (next === key) return;
      key = next;
      const returnYear = before?.time.date.year ?? Math.min(2024, Math.max(1990, year));
      panel.update(
        on
          ? {
              file: data.value(),
              people: population.value()?.worldPopulation,
              failed: data.status() === 'failed',
              year,
              returnYear,
            }
          : null,
      );
    },
    said: () => said,
    load: () => (annual ? reportAll(active, [data, population]) : data.report(active)),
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
  return { data, population };
}
