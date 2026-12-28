/**
 * The records drawn under the years' slider, each with its layer on: carbon dioxide in the air
 * (#1445), global temperature, the ice ages' chart cut to the years shown, global sea level
 * (#528), the lead in Greenland's ice (#2079), the room for water behind dams, the world's
 * fertiliser and its catch from the sea (#2081), the land built over (#2349), the sea's acidity
 * (#504), the water on land (#506), the haze (#507) and the land farmed (#503). Each loaded the
 * first time its layer is on over the years. Past today they carry on as the emissions paths
 * (#2180), loaded the first time the years shown reach them. Over them all, while London's plan
 * is followed, its dates as stops (#2397); and with Climate futures open, the stops of the map
 * on the globe (#2403).
 */

import { loadAtmosphere } from '../../data/atmosphere';
import { loadBuiltUpWorld } from '../../data/builtUpWorld';
import { loadDamsWorld } from '../../data/damsWorld';
import { loadPathways } from '../../data/emissions';
import { loadFarmland } from '../../data/farmland';
import { loadFertiliserWorld } from '../../data/fertiliserWorld';
import { loadFishing } from '../../data/fishing';
import { loadHazeWorld } from '../../data/haze';
import { loadHoloceneTemperature } from '../../data/holoceneTemperature';
import { loadIceLead } from '../../data/iceLead';
import { loadLandWaterWorld } from '../../data/landWater';
import { loadAcidityWorld } from '../../data/oceanAcidity';
import { loadSeaPaths, loadSeaRecords } from '../../data/seaLevelYears';
import { loadWarmingLevels } from '../../data/warmingLevels';
import { loadWarmingSeries } from '../../data/warmingSeries';
import type { LoadOnce } from '../../state/loadOnce';
import { CURVES } from '../../state/layerCatalog';
import type { Layer, ViewState } from '../../state/viewState';
import { onPaths } from '../../time/present';
import { astronomicalYear, formatYear } from '../../time/year';
import { element } from '../../ui/dom';
import type { PartContext } from '../part';
import { acidityShown } from './acidityStrip';
import { co2Shown, createCo2Strip } from './co2Strip';
import { createAreaStrip } from './areaStrip';
import { builtUpShown } from './builtUpStrip';
import { damsShown } from './damsStrip';
import { farmlandShown } from './farmlandStrip';
import { fertiliserShown } from './fertiliserStrip';
import { fishingShown } from './fishingStrip';
import { hazeShown } from './hazeStrip';
import { landWaterShown } from './landWaterStrip';
import { createLeadStrip, leadShown } from './leadStrip';
import { createMapStops, mapStopsShown } from './mapStops';
import { createPlanStops, stopsShown } from './planStops';
import { createSeaLevelStrip, seaLevelShown } from './seaLevelStrip';
import { temperatureShown } from './temperatureModel';
import { createTemperatureStrip } from './temperatureStrip';
import { createWarmingScale, levelsShown, type WarmingScaleActions } from './warmingScale';
import './recordStrips.css';

/** The layers whose records carry on past today as the paths. */
const CARRIED_ON: readonly Layer[] = ['temperature', 'air', 'sealevel'];

/** The layers with a strip in the stack. */
const DRAWN_HERE: readonly Layer[] = [
  'temperature',
  'ancientMining',
  'dams',
  'fertiliser',
  'fishing',
  'builtUp',
  'oceanAcidity',
  'landWater',
  'haze',
  'farmland',
  ...CURVES.map(({ id }) => id),
];

/** Whether a record that carries on as the paths is on, so that two paths can be compared. */
export function carriesOn(layers: ReadonlySet<Layer>): boolean {
  return CARRIED_ON.some((layer) => layers.has(layer));
}

export interface RecordStrips {
  readonly co2: HTMLElement;
  readonly temperature: HTMLElement;
  readonly seaLevel: HTMLElement;
  readonly lead: HTMLElement;
  readonly dams: HTMLElement;
  readonly fertiliser: HTMLElement;
  readonly fishing: HTMLElement;
  readonly builtUp: HTMLElement;
  readonly acidity: HTMLElement;
  readonly landWater: HTMLElement;
  readonly haze: HTMLElement;
  readonly farmland: HTMLElement;
  /** The warming levels behind us and ahead, under the temperature (#2183). */
  readonly levels: HTMLElement;
  /** All of them, one under the other, with carbon-14's among them. */
  stack(radiocarbon: HTMLElement): HTMLElement;
  /** Draw them for the view and the years shown. */
  show(state: ViewState, shown: { readonly first: number; readonly last: number }): void;
}

/** The strips of one filled line each: what dams hold, the fields' fertiliser, the catch and so on. */
function areaStrips(
  context: Pick<PartContext, 'base' | 'fetchJson' | 'why'>,
  once: <T>(what: string, fetch: () => Promise<T>) => LoadOnce<T>,
  onYear: (year: number) => void,
) {
  const { base, fetchJson } = context;
  const dams = createAreaStrip('dams', onYear, context.why('dams', 'Dams'));
  const fertiliser = createAreaStrip('fertiliser', onYear, context.why('fertiliser', 'Fertiliser'));
  const fishing = createAreaStrip('fishing', onYear, context.why('fishing', 'Fishing'));
  const builtUp = createAreaStrip('built-up', onYear, context.why('builtUp', 'Built-up land'));
  const acidity = createAreaStrip('acidity', onYear, context.why('oceanAcidity', 'Ocean acidity'));
  const landWater = createAreaStrip('land-water', onYear, context.why('landWater', 'Land water'));
  const haze = createAreaStrip('haze', onYear, context.why('haze', 'Haze and dust'));
  const farmland = createAreaStrip('farmland', onYear, context.why('farmland', 'Farmland'));
  const damsWorld = once('the room behind dams', () => loadDamsWorld(base, fetchJson));
  const fertiliserWorld = once('how much fertiliser the world uses', () =>
    loadFertiliserWorld(base, fetchJson),
  );
  const landed = once('the fish landed from the sea', () => loadFishing(base, fetchJson));
  const built = once('how much of the world is built up', () => loadBuiltUpWorld(base, fetchJson));
  const acid = once('how acid the sea has become', () => loadAcidityWorld(base, fetchJson));
  const water = once('how much water the land holds', () => loadLandWaterWorld(base, fetchJson));
  const hazy = once('how hazy the air is', () => loadHazeWorld(base, fetchJson));
  const farmed = once('how much land was farmed', () => loadFarmland(base, fetchJson));
  return {
    /** From the top down. */
    roots: {
      dams: dams.root,
      fertiliser: fertiliser.root,
      fishing: fishing.root,
      builtUp: builtUp.root,
      acidity: acidity.root,
      landWater: landWater.root,
      haze: haze.root,
      farmland: farmland.root,
    },
    show(state: ViewState, shown: { readonly first: number; readonly last: number }): void {
      dams.render(damsShown(state, damsWorld, shown));
      fertiliser.render(fertiliserShown(state, fertiliserWorld, shown));
      fishing.render(fishingShown(state, landed, shown));
      builtUp.render(builtUpShown(state, built, shown));
      acidity.render(acidityShown(state, acid, shown));
      landWater.render(landWaterShown(state, water, shown));
      haze.render(hazeShown(state, hazy, shown));
      farmland.render(farmlandShown(state, farmed, shown));
    },
  };
}

function temperatureRecord(onYear: (year: number) => void, why: HTMLElement) {
  // On a phone with a projection the map stops stay on the track. The global curve and
  // its warming levels open together, without changing the layers or the selected year.
  const trend = element(
    'button',
    { type: 'button', class: 'panel-fold temperature-toggle', 'aria-expanded': 'false' },
    'Global temperature',
    element('span', { class: 'panel-fold-chevron', 'aria-hidden': 'true' }),
  );
  trend.addEventListener('click', () => {
    const open = trend.getAttribute('aria-expanded') !== 'true';
    trend.setAttribute('aria-expanded', String(open));
    // Keep the path in reach when the chart grows past the edge of a short Map bar.
    if (open)
      trend
        .closest('.holocene-bar')
        ?.querySelector(':scope > .history-path')
        ?.scrollIntoView({ block: 'nearest' });
  });
  const temperature = createTemperatureStrip((year) => {
    // Keep the plot under the pointer when a drag crosses from observations into projections.
    if (onPaths(year)) trend.setAttribute('aria-expanded', 'true');
    onYear(year);
  }, why);
  return { trend, temperature };
}

/**
 * The strips, each record loaded by `once` when first wanted; dragged along either, the years go
 * to the year `onYear` hears.
 */
export function recordStrips(
  context: Pick<PartContext, 'base' | 'fetchJson' | 'why'>,
  once: <T>(what: string, fetch: () => Promise<T>) => LoadOnce<T>,
  onYear: (year: number) => void,
  onLevels: WarmingScaleActions,
): RecordStrips {
  const { base, fetchJson } = context;
  const { trend, temperature } = temperatureRecord(
    onYear,
    context.why('temperature', 'Temperature'),
  );
  const co2 = createCo2Strip(onYear, context.why('air', 'Air'));
  const seaLevel = createSeaLevelStrip(onYear, context.why('sealevel', 'Sea level'));
  const lead = createLeadStrip(onYear, context.why('ancientMining', 'Ancient mining'));
  const areas = areaStrips(context, once, onYear);
  const atmosphere = once('the air’s carbon dioxide', () =>
    loadAtmosphere(`${base}data/atmosphere.json`, fetchJson),
  );
  const records = once('the temperature over the years', () =>
    loadHoloceneTemperature(`${base}data/holocene-temperature.json`, fetchJson),
  );
  const pathways = once('the paths’ carbon dioxide', () =>
    loadPathways(`${base}data/ssp-pathways/index.json`, fetchJson),
  );
  const warming = once('the paths’ warming', () => loadWarmingSeries(base, fetchJson));
  const crossings = once('the warming levels', () =>
    loadWarmingLevels(`${base}data/warming-levels/index.json`, fetchJson),
  );
  const seaRecords = once('sea level over the years', () => loadSeaRecords(base, fetchJson));
  const seaAhead = once('the paths’ sea level', () => loadSeaPaths(base, fetchJson));
  const iceLead = once('the lead in Greenland’s ice', () => loadIceLead(base, fetchJson));
  const levels = createWarmingScale(onLevels);
  const stops = createPlanStops(onYear);
  const mapStops = createMapStops(onYear);
  // The years the curves run over, where another bar's slider takes the place of the years' own.
  const [first, last] = [element('span', {}), element('span', {})];
  const ends = element('p', { class: 'strips-years', hidden: '' }, first, last);
  return {
    co2: co2.root,
    temperature: temperature.root,
    seaLevel: seaLevel.root,
    lead: lead.root,
    ...areas.roots,
    levels: levels.root,
    stack: (radiocarbon) =>
      element(
        'div',
        { class: 'record-strips' },
        stops.root,
        mapStops.root,
        ends,
        trend,
        temperature.root,
        levels.root,
        seaLevel.root,
        radiocarbon,
        co2.root,
        lead.root,
        ...Object.values(areas.roots),
      ),
    show(state, shown) {
      first.textContent = formatYear(astronomicalYear(shown.first));
      last.textContent = formatYear(astronomicalYear(shown.last));
      ends.hidden = !DRAWN_HERE.some((layer) => state.layers.has(layer));
      stops.render(stopsShown(state, shown));
      mapStops.render(mapStopsShown(state, shown, crossings));
      co2.render(co2Shown(state, atmosphere, shown, pathways));
      temperature.render(temperatureShown(state, records, shown, warming));
      seaLevel.render(seaLevelShown(state, seaRecords, shown, seaAhead));
      lead.render(leadShown(state, iceLead, shown));
      areas.show(state, shown);
      levels.render(levelsShown(state, records, shown, crossings));
    },
  };
}
