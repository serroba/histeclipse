/**
 * Every layer the reader can lay over the globe (#380), each described in a file of its own
 * here. Adding one: its file, then a line in `ALL` and a line in its group below; how it is
 * drawn is a feature in `src/features`.
 */

import { air } from './air';
import { amoc } from './amoc';
import { ancientMining } from './ancientMining';
import { comets } from './comets';
import { heliosphere } from './heliosphere';
import { metals } from './metals';
import { milkyWay } from './milkyWay';
import { boundaries } from './boundaries';
import { carbonBudget } from './carbonBudget';
import { carbonMade } from './carbonMade';
import { dams } from './dams';
import { dates } from './dates';
import { eclipses } from './eclipses';
import { extinctions } from './extinctions';
import { feathers } from './feathers';
import { flowers } from './flowers';
import { trees } from './trees';
import { tetrapods } from './tetrapods';
import { seaReturns } from './seaReturns';
import { firstAnimals } from './firstAnimals';
import { synapsids } from './synapsids';
import { flight } from './flight';
import { firstLife } from './firstLife';
import { dinosaurs } from './dinosaurs';
import { reefs } from './reefs';
import { horses } from './horses';
import { grasslands } from './grasslands';
import { apes } from './apes';
import { snowball } from './snowball';
import { empires } from './empires';
import { enso } from './enso';
import { caves } from './caves';
import { cores } from './cores';
import { fossils } from './fossils';
import { frozen } from './frozen';
import { futures } from './futures';
import { genomes } from './genomes';
import { humans } from './humans';
import { impacts } from './impacts';
import { nightLights } from './nightLights';
import { oceanCurrents } from './oceanCurrents';
import { oceanHeat } from './oceanHeat';
import { oceanOxygen } from './oceanOxygen';
import { oceanTemp } from './oceanTemp';
import { orbits } from './orbits';
import { ozone } from './ozone';
import { periods } from './periods';
import { plates } from './plates';
import { radiocarbon } from './radiocarbon';
import { rain } from './rain';
import { rocks } from './rocks';
import { sealevel } from './sealevel';
import { seaTrend } from './seaTrend';
import { spacecraft } from './spacecraft';
import { telescopes } from './telescopes';
import { temperature } from './temperature';
import { volcanoes } from './volcanoes';
import { energy } from './energy';
import { extraction } from './extraction';
import { fertiliser } from './fertiliser';
import { groundwater } from './groundwater';
import { fishing } from './fishing';
import { oceanAcidity } from './oceanAcidity';
import { haze } from './haze';
import { farmland } from './farmland';
import { forestLoss } from './forestLoss';
import { landWater } from './landWater';
import { builtUp } from './builtUp';
import { warming } from './warming';
import { ways } from './ways';
import type { LayerEntry } from './layer';

export { CARBON_LIMIT } from './carbonMade';
export type { Coverage } from './layer';

/** Every layer, in the order a link and the chips beside Layers list them. */
const ALL = [
  eclipses,
  orbits,
  spacecraft,
  telescopes,
  empires,
  genomes,
  ways,
  rocks,
  periods,
  dates,
  impacts,
  extinctions,
  volcanoes,
  boundaries,
  ozone,
  warming,
  oceanHeat,
  oceanTemp,
  enso,
  amoc,
  oceanCurrents,
  temperature,
  sealevel,
  plates,
  humans,
  air,
  radiocarbon,
  carbonMade,
  fossils,
  // Added since: at the end, so links made before read the same.
  comets,
  heliosphere,
  snowball,
  caves,
  feathers,
  flowers,
  trees,
  milkyWay,
  cores,
  tetrapods,
  seaReturns,
  firstAnimals,
  synapsids,
  flight,
  firstLife,
  dinosaurs,
  reefs,
  horses,
  grasslands,
  apes,
  futures,
  extraction,
  energy,
  metals,
  frozen,
  carbonBudget,
  ancientMining,
  rain,
  seaTrend,
  dams,
  oceanOxygen,
  nightLights,
  fertiliser,
  groundwater,
  fishing,
  oceanAcidity,
  builtUp,
  landWater,
  haze,
  forestLoss,
  farmland,
] as const;

export type Layer = (typeof ALL)[number]['id'];

/** A layer as the reader is offered it: in Layers or in a place of its own (`elsewhere`). */
export type LayerChoice = LayerEntry<Layer>;

export const LAYERS: readonly Layer[] = ALL.map((entry) => entry.id);

const ENTRIES: ReadonlyMap<Layer, LayerChoice> = new Map(ALL.map((entry) => [entry.id, entry]));

/** A layer's description. */
export function layerEntry(id: Layer): LayerChoice {
  const entry = ENTRIES.get(id);
  if (entry === undefined) throw new Error(`no layer ${id}`);
  return entry;
}

export interface LayerGroup {
  readonly name: string;
  readonly layers: readonly LayerChoice[];
}

/**
 * Every layer: one set for all of time, grouped by what they show, in Explore's order of topics
 * (space, earth, life, people, climate): eclipses, the site's own subject, first (#949).
 */
export const LAYER_GROUPS: readonly LayerGroup[] = [
  {
    name: 'Space',
    layers: [eclipses, orbits, spacecraft, comets, heliosphere, milkyWay, telescopes],
  },
  { name: 'Earth', layers: [rocks, plates, impacts, volcanoes, snowball, caves, cores] },
  {
    name: 'Life',
    layers: [
      fossils,
      extinctions,
      feathers,
      flowers,
      trees,
      tetrapods,
      seaReturns,
      firstAnimals,
      synapsids,
      flight,
      firstLife,
      dinosaurs,
      reefs,
      horses,
      grasslands,
      apes,
    ],
  },
  {
    name: 'People',
    layers: [
      empires,
      ways,
      periods,
      dates,
      genomes,
      humans,
      extraction,
      energy,
      metals,
      dams,
      groundwater,
      fertiliser,
      fishing,
      builtUp,
      farmland,
      forestLoss,
      nightLights,
      ancientMining,
    ],
  },
  {
    name: 'Climate',
    layers: [
      boundaries,
      ozone,
      warming,
      futures,
      oceanHeat,
      oceanTemp,
      seaTrend,
      oceanOxygen,
      oceanAcidity,
      enso,
      amoc,
      oceanCurrents,
      temperature,
      rain,
      landWater,
      haze,
      sealevel,
      frozen,
      carbonBudget,
      air,
      radiocarbon,
      carbonMade,
    ],
  },
];

/** Whether a layer is offered in a place of its own, not in Layers (#2245). */
function elsewhere(choice: LayerChoice): boolean {
  const { story, zoom, here, header, curve, explains, follows, ahead } = choice;
  return (
    story === true ||
    zoom !== undefined ||
    here === true ||
    header === true ||
    curve === true ||
    explains !== undefined ||
    follows !== undefined ||
    ahead === true
  );
}

/**
 * What the Layers panel offers, and the zoom rail with it: every layer but the stories, which are
 * Life's (#2246), those of a scale zoomed out to, which are the zoom's, what is said of a place in
 * About here, what has a button of its own in the header, the curves under the time bar and what
 * explains one, what the zoom draws whether on or not (#2245), and what is of the years after today,
 * which the time bar opens (#2286).
 */
export const PANEL_GROUPS: readonly LayerGroup[] = LAYER_GROUPS.map((group) => ({
  ...group,
  layers: group.layers.filter((choice) => !elsewhere(choice)),
}));

/** The layers of a scale zoomed out to, each offered on the zoom rail once the view is out there. */
export const ZOOM_LAYERS: readonly LayerChoice[] = LAYER_GROUPS.flatMap((group) =>
  group.layers.filter((choice) => choice.zoom !== undefined),
);

/** The layers the zoom draws, whether on or not, as it does the asteroids (#2245). */
export const FOLLOWING: readonly LayerChoice[] = LAYER_GROUPS.flatMap((group) =>
  group.layers.filter((choice) => choice.follows !== undefined),
);

/** The layers of the years after today, which the time bar opens (#2286). */
export const AHEAD: readonly LayerChoice[] = LAYER_GROUPS.flatMap((group) =>
  group.layers.filter((choice) => choice.ahead === true),
);

/** The curves through time, each offered by Curves on the time bar (#2245). */
export const CURVES: readonly LayerChoice[] = LAYER_GROUPS.flatMap((group) =>
  group.layers.filter((choice) => choice.curve === true),
);

/** The stories of life, each told through a layer and offered on Life's Stories shelf. */
export const STORIES: readonly LayerChoice[] = LAYER_GROUPS.flatMap((group) =>
  group.layers.filter((choice) => choice.story === true),
);
