import { historicalAccounts } from './historicalAccounts';
import { societyNotes } from './society';
import { loadLabour, type LabourRecord } from '../../data/labour';
import { labourTime } from './labourTime';
import { loadFood, type FoodRecord } from '../../data/foodSupply';
import { foodSupply } from './foodSupply';
import { loadWood, type WoodRecord } from '../../data/woodFuel';
import { woodFuel } from './woodFuel';
import { benchmarks, coverageNotes, rates, production, sweden, usHistory } from './worldNotes';
import { WorldPopulationSchema, WorldEnergySchema, type WorldEnergy } from '../../data/worldEnergy';
import type { LayerFactory } from '../../globe/layerHost';
import { WorldElectricitySchema, type WorldElectricity } from '../../data/worldElectricity';
import { generation } from './generation';
import { population1800 } from './population1800';
import { WORLD_SPANS, WORLD_YEARS, type WorldAccount } from '../../data/worldYears';
import type { LayerLoad } from '../../state/activeLayers';
import { loadOnce, reportAll } from '../../state/loadOnce';
import type { ViewState } from '../../state/viewState';
import { astronomicalYear, formatYear } from '../../time/year';
import { moveToYear } from '../../time/yearInput';
import { element } from '../../ui/dom';
import { joinGlobePanels, sayOnStrip } from '../../ui/globePanels';
import { getJson } from '../../util/fetchJson';
import type { FeatureContext } from '../feature';
import type { EnergyNeeds } from './needs';
import { worldChart } from './worldChart';

const displayYear = (year: number) =>
  year < 1000 ? formatYear(astronomicalYear(year)) : String(year);

type Context = FeatureContext<EnergyNeeds>;
interface Reading {
  file: WorldEnergy | WorldElectricity | WoodRecord | FoodRecord | LabourRecord | null;
  account: WorldAccount;
  year: number;
  returnYear: number;
  failed: boolean;
  people: number[] | undefined;
}

function readings(file: WorldEnergy, go: (year: number) => void) {
  const chart = worldChart(file, go);
  const amount = element('strong');
  const note = element('div', { class: 'energy-caption' });
  const estimates = benchmarks(go);
  const population = population1800(file.benchmark.approximateEJ);
  const annual = element('button', { type: 'button' });
  const latest = element('button', { type: 'button' }, 'Latest world rate · ' + String(file.last));
  latest.onclick = () => {
    go(file.last);
  };
  const profiles = historicalAccounts();
  const root = element(
    'div',
    { class: 'world-readings' },
    amount,
    note,
    profiles.root,
    annual,
    latest,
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
      profiles.show(year);
      population.hidden = !early;
      annual.hidden = available;
      latest.hidden = year >= file.last;
      const target = year > file.last ? file.last : file.first;
      annual.textContent = 'Go to annual supply · ' + String(target);
      annual.onclick = () => {
        go(target);
      };
      if (available) {
        amount.replaceChildren(...chart.update(year, people));
        note.textContent =
          'Annual average power before conversion. Commercial supply excludes traditional biomass.';
      } else if (early) {
        amount.textContent = 'About ' + String(file.benchmark.approximateEJ) + ' exajoules (EJ)';
        note.textContent =
          'World estimate including traditional biomass. The series from 1965 excludes it, so the two cannot be compared directly. The US download below gives partial estimates only.';
      } else if (year === 1900 || year === 1950) {
        amount.textContent = year === 1900 ? 'Nearly 45 EJ' : 'About 100 EJ';
        note.textContent =
          'Rounded world primary energy estimate in exajoules. The source does not specify which traditional fuels it counts. Avoid direct comparison with 1800 or the annual series.';
      } else {
        amount.textContent = 'No figure for ' + displayYear(year);
        note.textContent =
          'We show estimates for 1800, 1900 and 1950 and annual supply for 1965–2025. Gaps do not mean zero use.';
      }
      return amount.textContent;
    },
  };
}

function content(loader: Context, body: HTMLElement, go: (year: number) => void) {
  let supply: ReturnType<typeof readings> | undefined;
  let labour: ReturnType<typeof labourTime> | undefined;
  let food: ReturnType<typeof foodSupply> | undefined;
  let wood: ReturnType<typeof woodFuel> | undefined;
  let power: ReturnType<typeof generation> | undefined;
  return (row: Reading) => {
    if (!row.file) {
      const what = {
        world: 'World supply',
        electricity: 'World generation',
        biomass: 'Wood fuels',
        food: 'Food supply',
        labour: 'Labour',
      }[row.account];
      body.textContent = row.failed
        ? what + ' unavailable. The country map still works.'
        : 'Loading ' + what.toLowerCase() + '…';
      return null;
    }
    const view =
      'weekly' in row.file
        ? (labour ??= labourTime(row.file, go))
        : 'legacy' in row.file
          ? (food ??= foodSupply(row.file, go))
          : 'removals' in row.file
            ? (wood ??= woodFuel(row.file, go))
            : 'gross' in row.file
              ? (power ??= generation(row.file, go))
              : (supply ??= readings(row.file, go));
    if (body.firstChild !== view.root) {
      if (!view.root.querySelector('.energy-society')) {
        const extra = societyNotes(loader, row.account);
        if (extra) view.root.append(extra);
      }
      body.replaceChildren(view.root);
    }
    return view.show(row.year, row.people);
  };
}

function worldPanel(
  loader: Context,
  go: (year: number) => void,
  back: () => void,
  switchView: (next: WorldAccount) => void,
  describe: (line: string | null) => void,
): LayerFactory<Reading | null> {
  return (host) => {
    const title = element('strong', { class: 'energy-title' });
    const button = element('button', { type: 'button' });
    button.onclick = back;
    const destinations: Record<WorldAccount, string> = {
      world: 'Primary supply',
      electricity: 'Electricity output',
      biomass: 'Wood fuels',
      food: 'Food supply',
      labour: 'Labour',
    };
    const switches = Array.from({ length: Object.keys(destinations).length - 1 }, () =>
      element('button', { type: 'button', class: 'world-switch' }),
    );
    let current: WorldAccount | null = null;
    function offerOthers(account: WorldAccount) {
      const choices = (Object.keys(destinations) as WorldAccount[]).filter(
        (key) => key !== account,
      );
      switches.forEach((control, i) => {
        const next = choices[i];
        if (next) {
          control.textContent = destinations[next];
          control.onclick = () => {
            switchView(next);
          };
        }
      });
    }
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
      element('div', { class: 'world-actions' }, button, ...switches),
      body,
    );
    joinGlobePanels(host.container, panel, 3);
    const show = content(loader, body, go);
    return {
      update(row) {
        const entering = panel.hidden;
        panel.hidden = !row;
        let line = null;
        if (row) {
          const label = {
            world: 'World primary energy',
            electricity: 'World electricity',
            biomass: 'World wood fuels',
            food: 'World food supply',
            labour: 'Human and animal labour',
          }[row.account];
          title.textContent = label + ' · ' + displayYear(row.year);
          button.textContent = 'Country map · ' + String(row.returnYear);
          if (current !== row.account) offerOthers(row.account);
          const value = show(row);
          if (value !== null) line = title.textContent + ' · ' + value;
          if (entering === true || current !== row.account) panel.scrollTop = 0;
          current = row.account;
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

function switchAccount(context: Context, account: WorldAccount) {
  context.change((state) => {
    const span = WORLD_SPANS[account];
    const year = state.time.date.year;
    return {
      ...state,
      energyView: account,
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
  const { population, sources } = records(context);
  let account: WorldAccount = 'world';
  let annual = false;
  let before: ViewState | null = null;
  let said: string | null = null;
  let active = false;
  let key = '';
  const panel = mountWorld(
    context,
    () => account,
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
      account = state.energyView === 'countries' ? 'world' : state.energyView;
      const record = sources[account];
      if (on) record.want();
      else before = null;
      const year = state.time.date.year;
      annual = on && account === 'world' && year >= WORLD_YEARS.first && year <= WORLD_YEARS.last;
      if (annual) population.want();
      const next = [on, year, account, record.status(), population.status()].join('/');
      if (next === key) return;
      key = next;
      const returnYear = before?.time.date.year ?? Math.min(2024, Math.max(1990, year));
      panel.update(
        on
          ? {
              account,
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
      annual ? reportAll(active, [sources.world, population]) : sources[account].report(active),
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
  const biomass = loadOnce({
    fetch: () => loadWood(context.fetchJson, context.base),
    what: 'world wood fuels',
    context,
  });
  const food = loadOnce({
    fetch: () => loadFood(context.fetchJson, context.base),
    what: 'world food supply',
    context,
  });
  const labour = loadOnce({
    fetch: () => loadLabour(context.fetchJson, context.base),
    what: 'world working hours',
    context,
  });
  return { population, sources: { world: data, electricity: power, biomass, food, labour } };
}

function mountWorld(
  context: Context,
  account: () => WorldAccount,
  previous: () => ViewState | null,
  describe: (line: string | null) => void,
) {
  return context.globe.addLayer(
    worldPanel(
      context,
      (year) => {
        context.yearsTrack.visit(
          year,
          account() === 'world' && year < WORLD_YEARS.first
            ? { first: 1800, last: 2025 }
            : WORLD_SPANS[account()],
        );
      },
      () => {
        returnToMap(context, previous());
      },
      (next) => {
        switchAccount(context, next);
      },
      describe,
    ),
  );
}
