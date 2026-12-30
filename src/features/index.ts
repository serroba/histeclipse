/** Every feature on the contract (#380), in the order they are mounted and shown. */

import { amocFeature } from './amoc';
import { cometsFeature } from './comets';
import { heliosphereFeature } from './heliosphere';
import { milkyWayFeature } from './milkyWay';
import { boundariesFeature } from './boundaries';
import { energyFeature } from './energy';
import { carbonBudgetFeature } from './carbonBudget';
import { carbonMadeFeature } from './carbonMade';
import { climateFuturesFeature } from './climateFutures';
import { cavesFeature } from './caves';
import { coresFeature } from './cores';
import { datesFeature } from './dates';
import { EXTINCTION_EARTH_PARTS, extinctionsFeature } from './extinctions';
import { airFeature, platesFeature } from './deepSurfaces';
import { FEATHERS_STORY, feathersFeature } from './feathers';
import { FLOWERS_STORY, flowersFeature } from './flowers';
import { TREES_STORY, treesFeature } from './trees';
import { TETRAPODS_STORY, tetrapodsFeature } from './tetrapods';
import { SEA_RETURNS_STORY, seaReturnsFeature } from './seaReturns';
import { FIRST_ANIMALS_STORY, firstAnimalsFeature } from './firstAnimals';
import { SYNAPSIDS_STORY, synapsidsFeature } from './synapsids';
import { FLIGHT_STORY, flightFeature } from './flight';
import { FIRST_LIFE_STORY, firstLifeFeature } from './firstLife';
import { DINOSAURS_STORY, dinosaursFeature } from './dinosaurs';
import { rainFeature } from './rain';
import { seaTrendFeature } from './seaTrend';
import { oceanOxygenFeature } from './oceanOxygen';
import { REEFS_STORY, reefsFeature } from './reefs';
import { HORSES_STORY, horsesFeature } from './horses';
import { GRASSLANDS_STORY, grasslandsFeature } from './grasslands';
import { APES_STORY, apesFeature } from './apes';
import { fossilsFeature } from './fossils';
import { genomesFeature } from './genomes';
import { humansFeature } from './humans';
import { iceAgesFeature } from './iceAges';
import type { EarthPartsGiven } from '../globe/earthMesh';
import type { EarthPart } from '../globe/earthParts';
import { IMPACT_EARTH_PARTS, impactsFeature } from './impacts';
import { spacecraftFeature } from './spacecraft';
import { oceanCurrentsFeature } from './oceanCurrents';
import { oceanHeatFeature } from './oceanHeat';
import { oceanTempFeature } from './oceanTemp';
import { empiresFeature } from './empires';
import { ensoFeature } from './enso';
import { ozoneFeature } from './ozone';
import { rocksFeature } from './rocks';
import { snowballFeature } from './snowball';
import { ancientMiningFeature } from './ancientMining';
import { damsFeature } from './dams';
import { nightLightsFeature } from './nightLights';
import { fertiliserFeature } from './fertiliser';
import { groundwaterFeature } from './groundwater';
import { fishingFeature } from './fishing';
import { builtUpFeature } from './builtUp';
import { farmlandFeature } from './farmland';
import { forestLossFeature } from './forestLoss';
import { hazeFeature } from './haze';
import { landWaterFeature } from './landWater';
import { oceanAcidityFeature } from './oceanAcidity';
import { frozenFeature } from './frozen';
import { warmingFeature } from './warming';
import { telescopesFeature } from './telescopes';
import { temperatureFeature } from './temperature';
import { volcanoesFeature } from './volcanoes';
import { extractionFeature, metalsFeature } from './extraction';
import { waysFeature } from './ways';
import type { Feature, FinderStory } from './feature';

/** The features' parts of the Earth shader (#379), built into the globe when it is made. */
export const FEATURE_EARTH_PARTS: readonly EarthPart[] = [
  ...IMPACT_EARTH_PARTS,
  ...EXTINCTION_EARTH_PARTS,
];

/**
 * Earth's shader as the page starts (#1426): the parts given `now` built in at once, the
 * features' when their layer is made, and deep time's ground from the start only for a page that
 * opens in deep time, so that it compiles once.
 */
export function earthShaderFor(
  now: readonly EarthPart[],
  start: { readonly ma: number | null },
): EarthPartsGiven {
  return { now, later: FEATURE_EARTH_PARTS, deepTime: start.ma !== null };
}

/** The features' stories the animals' finder offers above the animals (#1575). */
export const FINDER_STORIES: readonly FinderStory[] = [
  FEATHERS_STORY,
  FLOWERS_STORY,
  TREES_STORY,
  TETRAPODS_STORY,
  SEA_RETURNS_STORY,
  FIRST_ANIMALS_STORY,
  SYNAPSIDS_STORY,
  FLIGHT_STORY,
  FIRST_LIFE_STORY,
  DINOSAURS_STORY,
  REEFS_STORY,
  HORSES_STORY,
  GRASSLANDS_STORY,
  APES_STORY,
];

export const FEATURES: readonly Feature[] = [
  // First, in this order: their names and markers go on the globe before the others', as they did.
  empiresFeature,
  impactsFeature,
  extinctionsFeature,
  feathersFeature,
  flowersFeature,
  treesFeature,
  tetrapodsFeature,
  seaReturnsFeature,
  firstAnimalsFeature,
  synapsidsFeature,
  flightFeature,
  firstLifeFeature,
  dinosaursFeature,
  reefsFeature,
  horsesFeature,
  grasslandsFeature,
  apesFeature,
  snowballFeature,
  spacecraftFeature,
  cometsFeature,
  heliosphereFeature,
  milkyWayFeature,
  telescopesFeature,
  volcanoesFeature,
  extractionFeature,
  metalsFeature,
  boundariesFeature,
  ozoneFeature,
  warmingFeature,
  frozenFeature,
  carbonBudgetFeature,
  energyFeature,
  rainFeature,
  seaTrendFeature,
  oceanOxygenFeature,
  ancientMiningFeature,
  damsFeature,
  nightLightsFeature,
  fertiliserFeature,
  groundwaterFeature,
  fishingFeature,
  builtUpFeature,
  oceanAcidityFeature,
  landWaterFeature,
  hazeFeature,
  forestLossFeature,
  farmlandFeature,
  climateFuturesFeature,
  oceanHeatFeature,
  oceanTempFeature,
  ensoFeature,
  amocFeature,
  oceanCurrentsFeature,
  genomesFeature,
  // Before the fossils: its chip comes first in the deep-time bar, as it did.
  humansFeature,
  fossilsFeature,
  // After the fossils: its chip comes after theirs in the deep-time bar (#1493).
  cavesFeature,
  coresFeature,
  waysFeature,
  rocksFeature,
  datesFeature,
  carbonMadeFeature,
  platesFeature,
  airFeature,
  iceAgesFeature,
  temperatureFeature,
];
