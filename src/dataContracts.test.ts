/**
 * One contract for each data file (#1320). The app's valibot schemas are the single statement of
 * every file's shape; here each is published as JSON Schema under `public/schemas/`, served with
 * the site, so the pipeline and a reader outside the app are held to the same statement.
 *
 * The published files are written by this test (`UPDATE_CONTRACTS=1 pnpm exec vitest run
 * src/dataContracts.test.ts`) and compared with the schemas on every other run, so a schema
 * cannot change without its published contract changing in the same pull request. The entry
 * files without one yet are listed in `data/contractless.json`, which only shrinks.
 *
 * JSON Schema cannot say everything valibot can: a rule across fields (two lists of one length)
 * and "finite" are left out of the published contract, and still checked by the app.
 */

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { ClimateRegionsSchema, RegionalSeriesSchema } from './data/climateRegions';
import { AmocProjectionsSchema } from './data/amocProjections';
import { FishCatchSchema } from './data/fishCatch';
import { CropYieldsSchema } from './data/cropYields';
import { HeatPopulationSchema } from './data/heatPopulation';
import { HeatExposureSchema } from './data/heatExposure';
import { RainDeficitsSchema } from './data/rainDeficits';
import { RainExtremesSchema } from './data/rainExtremes';
import { FireWeatherSchema } from './data/fireWeather';
import { CoastGaugesSchema } from './data/coastGauges';
import { WatergapSchema } from './data/watergap';
import { HottestDaySchema } from './data/hottestDay';
import { WarmingSeriesSchema } from './data/warmingSeries';
import { toJsonSchema } from '@valibot/to-json-schema';
import * as v from 'valibot';
import { describe, expect, it } from 'vitest';

import { servedCatalogue } from '../vite.catalog.ts';
import { IndexSchema as EclipseIndexSchema } from './data/catalog';
import { breaks, shapeOf, versionOf } from './data/contractChanges';
import { describeFields, fieldNotes } from './data/contractNotes';
import contractless from './data/contractless.json' with { type: 'json' };
import { PicturesSchema } from './data/pictures';
import { DatedSchema as LifeDatedSchema } from './features/life/lifeDated';
import { DoorReadingsSchema as LifeDoorReadingsSchema } from './features/life/lifeDoorReadings';
import { LivingSchema as LifeLivingSchema } from './features/life/lifeLiving';
import { PeopleSchema as GenomePeopleSchema } from './data/genomePeople';
import { SolarEclipseSchema } from './data/solarCatalog';
import { LunarEclipseSchema } from './data/lunarCatalog';
import { SpreadSchema as LifeSpreadSchema } from './features/life/lifeSpread';
import { OceanHeatSeriesSchema, PermafrostSchema } from './data/contracts/frozenGroundOceanHeat';
import {
  GlobalBudgetSchema,
  NationalEmissionsSchema,
  NationalWarmingSchema,
} from './data/contracts/carbonBudget';
import { GlaciersSchema, SspPathwaysSchema } from './data/contracts/glaciersPathways';
import {
  CenogridSchema,
  HoloceneStacksSchema,
  ImbieSchema,
  PhandaSchema,
  SeaLevelModernSchema,
} from './data/contracts/deepSeries';
import {
  SeaLevelProjectionsSchema,
  WarmingLevelsSchema,
  WarmPastSchema,
} from './data/contracts/climateMaps';
import {
  DroughtSchema,
  ExtremesSchema,
  OceanOxygenSchema,
  PrecipitationSchema,
} from './data/contracts/trendMaps';
import {
  EnergyImbalanceSchema,
  SeaIceTrendSchema,
  SeaLevel2000ySchema,
  SnowCoverSchema,
} from './data/contracts/climateSeries';
import {
  SolarCmip6Schema,
  SolarHoloceneSchema,
  VolcanicAodSchema,
  VolcanicEruptionsSchema,
} from './data/contracts/naturalForcing';
import { WarmingSchema as MeasuredWarmingSchema } from './data/measuredWarming';
import { IndexSchema as PaleoDemSchema } from './data/paleoDem';
import { PeriodsSchema as NamedPeriodsSchema } from './data/namedPeriods';
import { GW150914_SCHEMA } from './features/ligo/measured';
import { GW170817_SCHEMA } from './features/ligo/recorded';
import { VectorsIndexSchema as PassageVectorsSchema } from './text/meaning';
import { IndexSchema as DispersalSchema } from './data/dispersal';
import {
  IndexSchema as EmpiresIndexSchema,
  CenturySchema as EmpiresCenturySchema,
} from './data/empires';
import { IndexSchema as IceSheetsSchema } from './data/iceSheets';
import { ImpactsSchema } from './data/impacts';
import { LifeSchema as LifeStoriesSchema } from './data/lifeStories';
import { DoorsSchema as LifeDoorsSchema } from './features/life/lifeDoors';
import { WorldFossilsSchema } from './data/worldFossils';
import { AustralianFossilsSchema, AustralianAtlasSchema } from './data/australianFossils';
import { MuseumsSchema as LifeMuseumsSchema } from './data/lifeMuseums';
import { PicturesSchema as LifePicturesSchema } from './features/life/lifePictures';
import { CurrentsSchema as OceanCurrentsSchema } from './data/oceanCurrents';
import { OceanHeatSchema } from './data/oceanHeat';
import {
  IndexSchema as OhmIndexSchema,
  CenturySchema as OhmCenturySchema,
} from './data/ohmBorders';
import { IndexSchema as PlateMasksSchema } from './data/plateMasks';
import { IndexSchema as SeaIceSchema } from './data/seaIce';
import { IndexSchema as ShelfSchema } from './data/shelf';
import { SkySchema } from './data/sky';
import { SpacecraftSchema } from './data/spacecraft';
import { TelescopePicturesSchema } from './data/telescopePictures';
import { GalacticCentrePicturesSchema } from './data/galacticCentrePictures';
import { BlackHolesSchema } from './data/blackHoles';
import { NearbyStarsSchema } from './data/nearbyStars';
import { FigureDepthsSchema } from './data/figureDepths';
import { SStarsSchema } from './data/sStars';
import { StarNamesSchema } from './data/starNames';
import { TelescopesSchema } from './data/telescopes';
import { PaperAuthorsSchema } from './data/paperAuthors';
import { PassagesSchema } from './text/passages';
import { AsteroidsSchema } from './features/asteroids/orbits';
import { Co2ArchiveSchema } from './data/co2Archive';
import { DeepAirSchema } from './data/deepAir';
import { AmocSchema } from './data/amoc';
import { AtmosphereSchema } from './data/atmosphere';
import { CompositesSchema as EnsoCompositesSchema } from './data/ensoComposites';
import { EnsoSstSchema } from './data/ensoSst';
import { EnsoSchema } from './data/enso';
import { GenomesSchema as AncientGenomesSchema } from './data/ancientGenomes';
import { TemperatureSchema as HoloceneTemperatureSchema } from './data/holoceneTemperature';
import { OutlinesSchema as IceOutlinesSchema } from './data/iceOutlines';
import { OceanTemperatureSchema, OceanDeepSchema } from './data/oceanTemperature';
import { OzoneSchema } from './data/ozone';
import { MapsSchema as OzoneMapsSchema } from './data/ozoneMaps';
import { ShellSchema as OzoneShellSchema } from './data/ozoneShell';
import { KeysSchema as PlanetKeysSchema } from './data/planetKeys';
import { NamesSchema as PlanetNamesSchema } from './data/planetNames';
import {
  IndexSchema as PlateBoundariesIndexSchema,
  FrameSchema as PlateBoundariesFrameSchema,
} from './data/plateBoundaries';
import {
  HeatSchema as RadiocarbonHeatSchema,
  TileSchema as RadiocarbonTileSchema,
} from './data/radiocarbonDates';
import { IndexSchema as SeaLevelSchema } from './data/seaLevel';
import { PathsSchema as SpacecraftPathsSchema } from './data/spacecraftPaths';
import { SunImagesSchema } from './data/sunImages';
import { RecordsSchema as TemperatureRecordsSchema } from './data/temperatureRecords';
import { IndexSchema as PaleoTempSchema } from './data/paleoTemp';
import { LineagesSchema } from './data/lineages';
import { ChartSchema } from './deepTime/chart';
import { OrbitsSchema as MoonOrbitsSchema } from './astro/moonOrbits';
import { DwarfPlanetsSchema } from './astro/dwarfPlanets';
import { CometsSchema } from './astro/comets';
import { HeliosphereSchema } from './astro/heliosphere';
import { ExtractionSchema } from './features/extraction/model';
import { CurvePathsSchema } from './data/curvePaths';
import { EmissionPathwaysSchema } from './data/emissionPathways';
import { OvershootSchema } from './data/overshoot';
import { ThamesAreasSchema } from './data/thamesAreas';
import { ForcingPartsSchema } from './data/forcingParts';
import { FuelDugBefore1980Schema, FuelDugSchema } from './data/fuelDug';
import { FuelFieldsSchema } from './data/fuelFields';
import { IceLeadSchema } from './data/iceLead';
import { DamsWorldSchema } from './data/damsWorld';
import { NightLightsWorldSchema } from './data/nightLightsWorld';
import { FertiliserWorldSchema } from './data/fertiliserWorld';
import { FarmlandSchema } from './data/farmland';
import { ForestLossSchema } from './data/forestLoss';
import { HazeWorldSchema } from './data/haze';
import { LandWaterWorldSchema } from './data/landWater';
import { AcidityWorldSchema } from './data/oceanAcidity';
import { FishingSchema } from './data/fishing';
import { BuiltUpWorldSchema } from './data/builtUpWorld';
import { RomanMinesSchema } from './data/romanMines';
import {
  HumanMadeMassSchema,
  MaterialStocksByCountrySchema,
  MaterialStocksSchema,
} from './data/materialStocks';
import { MaterialsTakenSchema } from './data/materialsTaken';
import { MineralsByCountrySchema, MineralsSchema } from './data/minerals';
import { GreatAccelerationSchema } from './data/greatAcceleration';
import { WorldElectricitySchema } from './data/worldElectricity';
import { WorldEnergySchema, WorldPopulationSchema } from './data/worldEnergy';
import { EnergyMetabolismSchema } from './data/energyMetabolism';
import { ClusterSchema } from './features/nebulae/cluster';
import { NearEarthSchema } from './astro/nearEarth';
import { IceAgeSchema as IceAgeGenomesSchema } from './data/iceAgeGenomes';
import { AdmixtureSchema } from './data/humanAdmixture';
import { ClaimsSchema } from './data/humanClaims';
import { GenomesSchema } from './data/humanGenomes';
import { RoutesSchema } from './data/humanRoutes';
import { SpeciesSchema } from './data/humanSpecies';
import { ExtinctionSitesSchema } from './data/extinctions';
import {
  EdiacaranFindsSchema,
  FirstLifeFindsSchema,
  StoryFindsSchema,
  PalaeozoicFindsSchema,
} from './data/storyFinds';
import { SnowballSitesSchema } from './data/snowball';
import { CaveDatesSchema } from './data/caveDates';
import { CavesSchema } from './data/caves';
import { CoreProfilesSchema } from './data/coreProfiles';
import { CoresSchema } from './data/cores';
import { FossilsSchema } from './data/fossils';
import { RocksSchema } from './data/rocks';
import { VolcanoesSchema, DetailsSchema as VolcanoDetailsSchema } from './data/volcanoes';
import { PolaritySchema } from './data/polarity';
import { MotionSchema as PlateMotionSchema } from './data/plateMotion';
import { DipoleSchema } from './data/dipoleMoment';
import { EruptionsSchema } from './data/eruptions';
import { RadiocarbonSchema } from './data/radiocarbon';
import { FamousEclipsesSchema } from './data/famousEclipses';
import { BoundariesSchema as PlanetaryBoundariesSchema } from './data/planetaryBoundaries';
import { TreeOfLifeSchema } from './data/treeOfLife';
import { WaysSchema as WaysOfLifeSchema } from './data/waysOfLife';
import { HipStarsSchema } from './data/skyCultures';
import { TimeZonesSchema } from './data/timezones';
import { BabylonTableSchema } from './time/babylonian';
import { ChineseTableSchema } from './time/chinese';
import { TableSchema as DeltaTSchema } from './time/deltaT';

interface Contract {
  /** Names the published file: `schemas/<id>.schema.json`. */
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly schema: v.GenericSchema;
  /**
   * The served files it holds, by their path under `data/`. For a set in chunks (a file a
   * century, a tile, a frame), a few of them: every chunk keeps the contract, and these are
   * the ones checked, to keep the tests quick.
   */
  readonly files: readonly string[];
  /** How a chunked set's files are named, where `files` is a sample of them. */
  readonly pattern?: string;
  /**
   * The contract whose `schemaVersion` this one's files go by, where they state none of their
   * own: a chunk goes by its set's index (#1367).
   */
  readonly versionedBy?: string;
}

const CONTRACTS: readonly Contract[] = [
  {
    id: 'calendar-babylon',
    title: 'Babylonian months',
    description:
      'The first day of each Babylonian month, as a Julian Day Number, and its length: one ' +
      'character of `lengths` a month, "0" for 29 days and "1" for 30. `uncertain` lists the ' +
      'months, counted from 0, whose first crescent was a close call.',
    schema: BabylonTableSchema,
    files: ['calendars/babylon.json'],
  },
  {
    id: 'calendar-chinese',
    title: 'Chinese years and months',
    description:
      'One row a year from `firstYear`: the Julian Day Number of its first day, its month ' +
      'lengths as bits (1 for 30 days, the first month in the lowest bit), and the place of ' +
      'its leap month (1 to 13), or 0.',
    schema: ChineseTableSchema,
    files: ['calendars/chinese.json'],
  },
  {
    id: 'delta-t',
    title: 'ΔT (TT − UT)',
    description:
      'ΔT in seconds at Julian epoch years from `startYear`, every `stepYears`, with its ' +
      'approximate one-sigma uncertainty in seconds. The two lists have one length.',
    schema: DeltaTSchema,
    files: ['delta-t.json'],
  },
  {
    id: 'eclipse-index',
    title: 'Index of an eclipse catalogue',
    description:
      'What a catalogue of solar or lunar eclipses was computed from, the years it covers, ' +
      'and its files: one a century, named by its first year.',
    schema: EclipseIndexSchema,
    files: ['lunar/index.json', 'solar/index.json'],
  },
  {
    id: 'hip-stars',
    title: 'Hipparcos stars of the sky cultures',
    description:
      'The stars the sky cultures’ figures use, as columns of one length in Hipparcos ' +
      'order: positions and proper motions at J2000, parallax and magnitude, in the units ' +
      'the file states.',
    schema: HipStarsSchema,
    files: ['hip-stars.json'],
  },
  {
    id: 'pictures',
    title: 'Pictures for the cards',
    description:
      'For each Wikipedia title, its page and, where its lead picture is on Wikimedia ' +
      'Commons, that picture with its author and licence.',
    schema: PicturesSchema,
    files: ['fossil-pictures.json', 'humans/pictures.json', 'impact-pictures.json'],
  },
  {
    id: 'timezones',
    title: 'Where each time zone is',
    description: 'A place for every zone and alias of the tz database: latitude and longitude.',
    schema: TimeZonesSchema,
    files: ['timezones.json'],
  },
  {
    id: 'humans-ice-age-genomes',
    title: 'Ice-age people in the Allen Ancient DNA Resource',
    description:
      'The people older than the Holocene whose DNA the Allen Ancient DNA Resource lists, gathered by place: each place with its position, its span in thousands of years ago and its people.',
    schema: IceAgeGenomesSchema,
    files: ['humans/aadr-ice-age.json'],
  },
  {
    id: 'humans-admixture',
    title: 'Interbreeding among human groups',
    description:
      'Each episode of mixing that DNA shows among Neanderthals, Denisovans and our species: when, how much, the competing estimates side by side and the evidence for and against, each with its paper; and what living people carry from it. Ages are thousands of years ago.',
    schema: AdmixtureSchema,
    files: ['humans/admixture.json'],
  },
  {
    id: 'humans-claims',
    title: 'Dated finds of Homo sapiens and its relatives',
    description:
      'Each find as its source reports it: its species, place (rounded to 0.1°), age range in thousands of years ago, the claim and its paper. Competing claims share a question.',
    schema: ClaimsSchema,
    files: ['humans/claims.json'],
  },
  {
    id: 'humans-genomes',
    title: 'Ancient DNA of archaic and early modern humans',
    description:
      'Each individual, or each cave’s sediments: what was read, how deeply, what it showed, its paper and where the data can be had. Ages are thousands of years ago.',
    schema: GenomesSchema,
    files: ['humans/genomes.json'],
  },
  {
    id: 'humans-routes',
    title: 'Routes people are argued to have taken',
    description:
      'Each route as one study argues it, drawn approximately: points are longitude then latitude, ages are thousands of years ago. Competing routes share a question.',
    schema: RoutesSchema,
    files: ['humans/routes.json'],
  },
  {
    id: 'humans-species',
    title: 'The Homo species',
    description:
      'For each species: when it lived (thousands of years ago), facts about its span, range, body, tools and DNA, each with its paper, and what is argued over, every side attributed.',
    schema: SpeciesSchema,
    files: ['humans/species.json'],
  },
  {
    id: 'extinctions',
    title: 'Places of the great extinctions',
    description:
      'Where each great extinction was caused, or is held or argued to have been, and where it is dated; each place with its position every 5 million years back on the PALEOMAP reconstruction.',
    schema: ExtinctionSitesSchema,
    files: ['extinctions.json'],
  },
  {
    id: 'feathers',
    title: 'Places of the feathered finds',
    description:
      'Where each fossil with feathers, or with evidence of them, was found, from its paper or the Paleobiology Database; each place with its position every 5 million years back on the PALEOMAP reconstruction.',
    schema: StoryFindsSchema,
    files: ['feathers.json'],
  },
  {
    id: 'flowers',
    title: 'Places of the flowering plants’ finds',
    description:
      'Where each find of a flowering plant, or claim of one, was made, from its paper or the Paleobiology Database; each place with its position every 5 million years back on the PALEOMAP reconstruction.',
    schema: StoryFindsSchema,
    files: ['flowers.json'],
  },
  {
    id: 'trees',
    title: 'Places of the trees’ finds',
    description:
      'Where each fossil forest, trunk, wood or living tree of an old branch was found, from its paper, the Paleobiology Database or, where neither gives one, the town its paper names; each place with its position every 5 million years back on the PALEOMAP reconstruction.',
    schema: PalaeozoicFindsSchema,
    files: ['trees.json'],
  },
  {
    id: 'tetrapods',
    title: 'Places of the four-limbed animals’ finds',
    description:
      'Where each find of the four-limbed animals’ story was made, from the fishes on their line to the first egg-layers on land: from its paper, the Paleobiology Database or, where neither gives the place its paper names, OpenStreetMap or a geotagged photograph of the site; each place with its position every 5 million years back on the PALEOMAP reconstruction.',
    schema: PalaeozoicFindsSchema,
    files: ['tetrapods.json'],
  },
  {
    id: 'sea-returns',
    title: 'Places of the finds of the animals that went back to the sea',
    description:
      'Where each find of the Back to the water story was made, from the sea reptiles of the Triassic to the whales, sea cows, seals and sea birds: from its paper, the Paleobiology Database or, for one whose paper names two places but keeps its point with the museum, OpenStreetMap; each place with its position every 5 million years back on the PALEOMAP reconstruction.',
    schema: StoryFindsSchema,
    files: ['sea-returns.json'],
  },
  {
    id: 'first-animals',
    title: 'Places of the first animals’ finds',
    description:
      'Where each find of the First animals story was made, from the Ediacaran’s fronds and embryo-like fossils to the Cambrian explosion’s lagerstätten: from its paper, a later paper or the Paleobiology Database; each place with its position every 5 million years back on the PALEOMAP reconstruction, and, older than the elevation maps (540 Ma), on the Cao 2024 plate model, the continents the globe draws there.',
    schema: EdiacaranFindsSchema,
    files: ['first-animals.json'],
  },
  {
    id: 'synapsids',
    title: 'Places of the road to mammals’ finds',
    description:
      'Where each find of The road to mammals story was made, from the first synapsids of the coal forests to the Early Cretaceous mammals: from its paper, the Paleobiology Database or, where neither gives a point, the town its paper names from OpenStreetMap; each place with its position every 5 million years back on the PALEOMAP reconstruction.',
    schema: PalaeozoicFindsSchema,
    files: ['synapsids.json'],
  },
  {
    id: 'flight',
    title: 'Places of Flight, four times’ finds',
    description:
      'Where each find of the Flight, four times story was made, from the argued Devonian jaws of Rhyniognatha and the first winged insects to the bats of the Eocene: from its paper or the Paleobiology Database; each place with its position every 5 million years back on the PALEOMAP reconstruction.',
    schema: PalaeozoicFindsSchema,
    files: ['flight.json'],
  },
  {
    id: 'first-life',
    title: 'Places of First life’s finds',
    description:
      'Where each find of the First life story was made, the earliest traces of life from the Jack Hills graphite, about 4,100 million years ago, to the whiff of oxygen before the Great Oxidation: from its paper, a paper on the same rocks, the Paleobiology Database or OpenStreetMap; each place where it lies today, unmoved at every step back, since no plate model reaches this far back.',
    schema: FirstLifeFindsSchema,
    files: ['first-life.json'],
  },
  {
    id: 'dinosaurs',
    title: 'Places of the dinosaurs’ finds',
    description:
      'Where each find of the dinosaurs story was made, from the footprints of their first kin in the Early Triassic to the impact’s day at Tanis: from its paper, the Paleobiology Database or OpenStreetMap; each place with its position every 5 million years back on the PALEOMAP reconstruction.',
    schema: StoryFindsSchema,
    files: ['dinosaurs.json'],
  },
  {
    id: 'reefs',
    title: 'Places of the reef builders’ finds',
    description:
      'Where each find of the Reef builders story was made, from the Cambrian archaeocyath reefs of Siberia to the bleaching of today’s corals: from its paper, the Paleobiology Database or OpenStreetMap; each place with its position every 5 million years back on the PALEOMAP reconstruction.',
    schema: PalaeozoicFindsSchema,
    files: ['reefs.json'],
  },
  {
    id: 'horses',
    title: 'Places of the horses’ finds',
    description:
      'Where each find of the Horses, not a straight line story was made, from the PETM to the horses of the Plains in the 17th century: from its paper, the Paleobiology Database or OpenStreetMap; each place with its position every 5 million years back on the PALEOMAP reconstruction.',
    schema: StoryFindsSchema,
    files: ['horses.json'],
  },
  {
    id: 'grasslands',
    title: 'Places of the grasslands’ finds',
    description:
      'Where each find of the Grasses and grasslands story was made, from grass on a dinosaur’s teeth in the Early Cretaceous to C4 grasses on the Great Plains since the last glaciation: from its paper, PANGAEA, the Paleobiology Database or Wikidata; each place with its position every 5 million years back on the PALEOMAP reconstruction, a drilling site carried with the coast it lies off.',
    schema: StoryFindsSchema,
    files: ['grasslands.json'],
  },
  {
    id: 'apes',
    title: 'Places of the apes before Homo’s finds',
    description:
      'Where each find of the Our ape ancestors before Homo story was made, from Danuvius, an ape outside the hominins, about 12 million years ago, through Toumaï, Orrorin, Ardi, the Laetoli footprints, Lucy and Little Foot, to Australopithecus sediba about 2 million years ago: from an audited dataset of hominin localities, the papers, the Paleobiology Database or the World Heritage list; each place with its position every 5 million years back on the PALEOMAP reconstruction.',
    schema: StoryFindsSchema,
    files: ['apes.json'],
  },
  {
    id: 'snowball',
    title: 'Places of the snowball glaciations',
    description:
      'Where the Cryogenian snowball glaciations are read in the rocks, and the volcanic province argued to have set the Sturtian off; each place with its position every 5 million years back on Cao et al.’s (2024) plate model.',
    schema: SnowballSitesSchema,
    files: ['snowball.json'],
  },
  {
    id: 'caves',
    title: 'Caves and their dated speleothems',
    description:
      'Caves from SISALv3, each with its stalagmites and flowstones: the years each grew over (years before 1950), how many of its dates uranium–thorium and radiocarbon gave, and the publications to cite (#1493).',
    schema: CavesSchema,
    files: ['caves.json'],
  },
  {
    id: 'cave-dates',
    title: 'The uranium–thorium measurements behind the caves’ dates',
    description:
      'For each speleothem in caves.json, by SISAL’s entity id, its uranium–thorium dates from SISALv3, the youngest first: the corrected age and its uncertainty, the uncorrected age, and the thorium-230/uranium-238 and uranium-234/uranium-238 activity ratios with theirs, the ratios only where they give the uncorrected age (#1656).',
    schema: CaveDatesSchema,
    files: ['cave-dates.json'],
  },
  {
    id: 'cores',
    title: 'Sediment cores dated by lead-210 and caesium-137',
    description:
      'Cores from the worldwide compilation by Foucher and colleagues, 2021 (doi:10.5194/essd-13-4951-2021; data doi:10.1594/PANGAEA.931493), each with its place, the year it was cored, its setting, the depths of its caesium-137 markers, the fallout and local releases found in it, the lead-210 age models used, and its study (#1502).',
    schema: CoresSchema,
    files: ['cores.json'],
  },
  {
    id: 'core-profiles',
    title: 'Measured lead-210 and caesium-137 down five sediment cores',
    description:
      'For five of the cores in cores.json, matched by the core’s name and its study’s DOI, the excess lead-210 and caesium-137 measured at each depth (Bq/kg, with errors where given), from their studies’ open tables: how each excess lead-210 was had is stated (#1657).',
    schema: CoreProfilesSchema,
    files: ['core-profiles.json'],
  },
  {
    id: 'fossils',
    title: 'Where groups of animals and plants lived',
    description:
      'Fossil occurrences from the Paleobiology Database, counted by 5-million-year step and 5° cell, each at its place at that age on the PALEOMAP reconstruction.',
    schema: FossilsSchema,
    files: ['fossils.json'],
  },
  {
    id: 'rocks',
    title: 'Rocks at Earth’s surface and their ages',
    description:
      'Each unit of Macrostrat’s world geologic map: its outline, name, rock type, best age range in millions of years and colour.',
    schema: RocksSchema,
    files: ['rocks.json'],
  },
  {
    id: 'volcanoes',
    title: 'Volcanoes of the Holocene and their eruptions',
    description:
      'Each volcano of the Global Volcanism Program with its dated eruptions. Years are astronomical (0 is 1 BCE).',
    schema: VolcanoesSchema,
    files: ['volcanoes.json'],
  },
  {
    id: 'volcano-details',
    title: 'Volcano summaries and photos',
    description:
      'For the cards: each volcano’s geological summary and photo, with the photo’s credit.',
    schema: VolcanoDetailsSchema,
    files: ['volcano-details.json'],
  },
  {
    id: 'polarity',
    title: 'Reversals of Earth’s magnetic field',
    description:
      'The geomagnetic polarity time scale of GTS 2020 over the last 83 million years. Today’s field is normal; each boundary, oldest last, swaps it.',
    schema: PolaritySchema,
    files: ['polarity.json'],
  },
  {
    id: 'plates-motion',
    title: 'How far the main plates have moved through the ice ages',
    description:
      'A point on each plate carried back every 50,000 years over 2.6 million: its distance in kilometres and bearing in degrees from then to today.',
    schema: PlateMotionSchema,
    files: ['plates-motion.json'],
  },
  {
    id: 'dipole',
    title: 'Strength of Earth’s magnetic dipole',
    description:
      'The dipole moment of the GGF100k model every 50 years over the last 55,000 years.',
    schema: DipoleSchema,
    files: ['dipole.json'],
  },
  {
    id: 'eruptions',
    title: 'Eruptions of the Holocene in the ice cores',
    description:
      'HolVol v1.0, 9500 BCE to 1900 CE: each eruption’s year, the sulfur it put into the stratosphere in Tg S with its uncertainty, and its latitude where known.',
    schema: EruptionsSchema,
    files: ['eruptions.json'],
  },
  {
    id: 'radiocarbon',
    title: 'Radiocarbon calibration curves',
    description:
      'IntCal20 and SHCal20: a row for each calendar age (cal BP, years before 1950) with the radiocarbon age of the air then and its one-sigma error.',
    schema: RadiocarbonSchema,
    files: ['radiocarbon.json'],
  },
  {
    id: 'famous-eclipses',
    title: 'Well-known eclipses',
    description:
      'A hand-kept list of eclipses, each tied to a historical source. Dates are of greatest eclipse in Universal Time, in astronomical years (−762 is 763 BCE).',
    schema: FamousEclipsesSchema,
    files: ['famous-eclipses.json'],
  },
  {
    id: 'planetary-boundaries',
    title: 'The nine Planetary Boundaries',
    description:
      'Each boundary’s control variables with the values of two assessments, the Planetary Health Check 2026 and Richardson et al. (2023).',
    schema: PlanetaryBoundariesSchema,
    files: ['planetary-boundaries.json'],
  },
  {
    id: 'tree-of-life',
    title: 'The tree of life, trimmed',
    description:
      'Open Tree of Life’s synthetic tree and taxonomy, trimmed to what the site shows: the backbone down to orders, the fossil genera and their groups, and our species with its closest relatives.',
    schema: TreeOfLifeSchema,
    files: ['tree-of-life.json'],
  },
  {
    id: 'ways-of-life',
    title: 'How people lived over the last 10,000 years',
    description:
      'ArchaeoGLOBE’s regions with the archaeologists’ consensus on how widespread each way of life was at ten moments, from none (0) to widespread (3).',
    schema: WaysOfLifeSchema,
    files: ['ways-of-life.json'],
  },
  {
    id: 'air-co2-archive',
    title: 'CO2 estimates of the last 455 million years, by method',
    description:
      'The Paleo-CO2 Data Archive’s estimates: each with its age, CO2 and range, the method behind it and the study that made it.',
    schema: Co2ArchiveSchema,
    files: ['air-co2-archive.json'],
  },
  {
    id: 'air-deep',
    title: 'Carbon dioxide and oxygen over the last 540 million years',
    description:
      'Foster, Royer & Lunt’s (2017) CO2 fit with its 68% and 95% bands and the proxy estimates it rests on, and Mills et al.’s (2023) combined O2 estimate with its range.',
    schema: DeepAirSchema,
    files: ['air-deep.json'],
  },
  {
    id: 'amoc',
    title: 'The Atlantic overturning (AMOC)',
    description:
      'The overturning measured at 26.5°N since 2004 and the reconstructions that disagree on whether it has weakened, each series in its own units and kept apart.',
    schema: AmocSchema,
    files: ['amoc/index.json'],
  },
  {
    id: 'atmosphere',
    title: 'Carbon dioxide and methane over the last 800,000 years',
    description:
      'Antarctic ice-core measurements: each with its gas age in thousands of years before 1950, its value and one sigma, with each gas’s pre-industrial level.',
    schema: AtmosphereSchema,
    files: ['atmosphere.json'],
  },
  {
    id: 'enso-composites',
    title: 'What El Niño and La Niña usually do to rain and temperature',
    description:
      'The index of the composite maps: for each index, phase and season, one image whose encoding the file states, with each variable’s bound and units.',
    schema: EnsoCompositesSchema,
    files: ['enso-composites/index.json'],
  },
  {
    id: 'enso-sst',
    title: 'Sea surface temperature each month since 1981',
    description:
      'The index of NOAA OISST’s monthly anomaly maps: the grid, the bound in °C, the baseline, how each image is encoded and how the files are named.',
    schema: EnsoSstSchema,
    files: ['enso-sst/index.json', 'enso-ersst/index.json'],
  },
  {
    id: 'enso',
    title: 'El Niño and La Niña',
    description:
      'NOAA’s two indices of the tropical Pacific, each a value a month with the episodes it names.',
    schema: EnsoSchema,
    files: ['enso/index.json', 'enso/early.json'],
  },
  {
    id: 'genomes-aadr',
    title: 'Dated ancient genomes',
    description:
      'Ancient individuals of the Allen Ancient DNA Resource that pass its assessment, each by 2° cell and date, with the lab’s group label and the paper that published it. Rows are positional; the file’s lists give what each index points to.',
    schema: AncientGenomesSchema,
    files: ['genomes/aadr.json'],
  },
  {
    id: 'holocene-temperature',
    title: 'Temperature from 800,000 years ago to now',
    description:
      'Four records side by side, three global means and one Antarctic record: each a series of points (year, median, low and high) with what it is measured against.',
    schema: HoloceneTemperatureSchema,
    files: ['holocene-temperature.json'],
  },
  {
    id: 'icesheets-batchelor',
    title: 'Outlines of the Northern Hemisphere’s ice sheets',
    description:
      'Batchelor et al.’s (2019) outlines for each time slice of the Quaternary: a minimum, a best estimate and a maximum extent, simplified.',
    schema: IceOutlinesSchema,
    files: ['icesheets/batchelor.json'],
  },
  {
    id: 'ocean-temperature',
    title: 'The ocean’s temperature at three depths each month since 1940',
    description:
      'The index of IAP’s monthly anomaly maps at the surface, 100 m and 700 m: the grid, each depth’s bound, the baseline and how the files are named.',
    schema: OceanTemperatureSchema,
    files: ['ocean-temperature/index.json'],
  },
  {
    id: 'ocean-temperature-deep',
    title: 'The deep ocean’s temperature, year by year',
    description:
      'The index of the yearly maps at the deep levels, each year against the 1991–2020 mean: the bound in °C, how each image is encoded and how the files are named.',
    schema: OceanDeepSchema,
    files: ['ocean-temperature/deep.json'],
  },
  {
    id: 'ozone-history',
    title: 'The ozone layer since 1979',
    description:
      'Each spring’s Antarctic ozone hole, its mean area and mean daily minimum, and the ozone-depleting gases over Antarctica year by year.',
    schema: OzoneSchema,
    files: ['ozone/history.json'],
  },
  {
    id: 'ozone-maps',
    title: 'Total ozone over the Earth each October',
    description:
      'The index of the yearly October maps from the MSR-2 reanalysis: the grid, how Dobson units are packed, and each year’s file with its minimum and the area below 220 Dobson units.',
    schema: OzoneMapsSchema,
    files: ['ozone/maps.json'],
  },
  {
    id: 'ozone-shell',
    title: 'The ozone layer as a surface, day by day',
    description:
      'The daily surfaces where ozone’s partial pressure is 12 mPa, from the CAMS reanalysis: the grid, how heights and ozone amounts are packed, and each season’s days with the area of the hole on each. The surfaces are pictures on Histeclipse Earth, in the list its ozone release names.',
    schema: OzoneShellSchema,
    files: ['ozone/shell.json'],
  },
  {
    id: 'planet-keys',
    title: 'Colour keys of the planets’ maps',
    description:
      'For each body’s height map, the stops of its key, each a height in kilometres and a colour; and the swatch keys of the other maps.',
    schema: PlanetKeysSchema,
    files: ['planet-keys.json'],
  },
  {
    id: 'planet-names',
    title: 'Place names on Mercury, Venus, the Moon and Mars',
    description:
      'The IAU’s names for each body’s largest features, largest first. Each row is positional: name, latitude, longitude (0 to 360), size in kilometres and kind of feature.',
    schema: PlanetNamesSchema,
    files: ['planet-names.json'],
  },
  {
    id: 'plate-boundaries',
    title: 'Where the plates met, back to 1,800 Ma',
    description:
      'The index of the frames of plate boundaries from Cao et al. (2024): the step between frames and the oldest age, in millions of years.',
    schema: PlateBoundariesIndexSchema,
    files: ['plate-boundaries/index.json'],
  },
  {
    id: 'radiocarbon-dates-heat',
    title: 'Where people left dated remains',
    description:
      'Archaeological radiocarbon dates of p3k14c, calibrated and counted by 1° cell and 250 calendar years over the last 12,500.',
    schema: RadiocarbonHeatSchema,
    files: ['radiocarbon-dates/heat.json'],
  },
  {
    id: 'sealevel',
    title: 'Global sea level through time',
    description:
      'Four reconstructions side by side: each a series of metres above or below today by age in thousands of years, some with a range.',
    schema: SeaLevelSchema,
    files: ['sealevel/index.json'],
  },
  {
    id: 'spacecraft-paths',
    title: 'Where the craft beyond Earth orbit went',
    description:
      'For each craft JPL Horizons has, its path in pieces. A piece is points about the Sun or Earth, each four numbers (days since JD 2400000 TT, then kilometres on each axis), or a stay at another world between two dates.',
    schema: SpacecraftPathsSchema,
    files: ['spacecraft-paths.json'],
  },
  {
    id: 'sun-images',
    title: 'Maps of the whole Sun from SDO',
    description:
      'For each channel: its label and description, the frames it was stitched from, and its map of the whole Sun and its disc.',
    schema: SunImagesSchema,
    files: ['sun-images.json'],
  },
  {
    id: 'temperature-records',
    title: 'Global surface temperature, record by record',
    description:
      'Six records on the 1850–1900 baseline, each a series of years and values with its 95% range where it gives one.',
    schema: TemperatureRecordsSchema,
    files: ['temperature-records/index.json'],
  },
  {
    id: 'paleotemp',
    title: 'Index of a set of surface temperature maps',
    description:
      'The index of one set of greyscale temperature maps: Scotese’s since 540 Ma, Krapp et al.’s through the ice ages, or the CESM runs of the last 250 million years. It gives the frames with their ages, the grid, and the range of °C the bytes span from `coldest` to `warmest`.',
    schema: PaleoTempSchema,
    files: ['paleotemp/index.json', 'krapp/index.json', 'cesm/index.json'],
  },
  {
    id: 'time-tree',
    title: 'A fossil group’s genera through time and place',
    description:
      'The Paleobiology Database’s classification of one group, with each genus’s first and last appearance and where its finds lay every 5 million years.',
    schema: LineagesSchema,
    files: [
      'time-tree/ammonoids.json',
      'time-tree/dinosaurs.json',
      'time-tree/mammals.json',
      'time-tree/trilobites.json',
    ],
  },
  {
    id: 'ics-chart',
    title: 'The International Chronostratigraphic Chart',
    description:
      'Every unit of the ICS chart with its rank, parent, ages in millions of years with their margins of error, and the chart’s own colour.',
    schema: ChartSchema,
    files: ['ics-chart.json'],
  },
  {
    id: 'moon-orbits',
    title: 'Mean orbits of the planets’ moons',
    description:
      'For each moon, a mean orbit about its planet whose angles turn at steady rates, fitted to JPL’s ephemerides.',
    schema: MoonOrbitsSchema,
    files: ['moon-orbits.json'],
  },
  {
    id: 'dwarf-planets',
    title: 'Mean orbits of the dwarf planets drawn as bodies',
    description:
      'For Pluto, the mean orbit about the Sun the asteroids’ file has for it (by its number there), its angles turning at steady rates, fitted to JPL’s ephemerides.',
    schema: DwarfPlanetsSchema,
    files: ['dwarf-planets.json'],
  },
  {
    id: 'comets',
    title: 'Comets by apparition',
    description:
      'For each comet drawn, an orbit for each return: its osculating elements at perihelion (heliocentric, J2000 ecliptic), the years they are held for, the JPL Horizons solution they are from, and their worst error against it.',
    schema: CometsSchema,
    files: ['comets.json'],
  },
  {
    id: 'heliosphere',
    title: 'Where the Voyagers crossed the heliosphere’s edges',
    description:
      'The four crossings of the termination shock and the heliopause by Voyager 1 and Voyager 2: the day each was reported, where the craft was then from the Sun (JPL Horizons), and the paper that reported it; with the direction the interstellar wind comes from.',
    schema: HeliosphereSchema,
    files: ['heliosphere.json'],
  },
  {
    id: 'near-earth',
    title: 'Near-Earth asteroids, piece by piece',
    description:
      'For Apophis, Bennu and Ryugu, whose passes near Earth turn their orbits, a run of osculating orbits from JPL Horizons (heliocentric, J2000 ecliptic), each held for its piece of time from 1900 to 2100, with its worst error against Horizons.',
    schema: NearEarthSchema,
    files: ['near-earth.json'],
  },
  {
    id: 'dispersal',
    title: 'When people first settled each place, as one model has it',
    description:
      'The index of Timmermann & Friedrich’s (2016) arrival-time maps: the 1° grid and each scenario’s greyscale map, a byte a cell.',
    schema: DispersalSchema,
    files: ['dispersal/index.json'],
  },
  {
    id: 'empires',
    title: 'Borders of past states and empires',
    description:
      'The index of Cliopatria’s borders as the site holds them: the centuries it has a file for, each by its first year.',
    schema: EmpiresIndexSchema,
    files: ['empires/index.json'],
  },
  {
    id: 'icesheets',
    title: 'Ice sheets over the last 80,000 years',
    description:
      'The index of the PaleoMIST 1.0 ice-thickness maps: the grid, the metres of ice a byte step stands for, and the frames.',
    schema: IceSheetsSchema,
    files: ['icesheets/index.json'],
  },
  {
    id: 'impacts',
    title: 'Impact craters and impact deposits',
    description:
      'Each crater or deposit of the Impact Earth Database with its place, size, target rock and age as the database writes it, read into an oldest and a youngest age.',
    schema: ImpactsSchema,
    files: ['impacts.json'],
  },
  {
    id: 'life-stories',
    title: 'A fossil group’s genera through time, place and climate',
    description:
      'The Paleobiology Database’s classification and finds for one group: each genus’s sites every 5 million years, with the part of today’s world its finds are in and the temperature there.',
    schema: LifeStoriesSchema,
    files: [
      'life-stories/ammonoids.json',
      'life-stories/amphibians.json',
      'life-stories/birds.json',
      'life-stories/dinosaurs.json',
      'life-stories/fishes.json',
      'life-stories/mammals.json',
      'life-stories/reptiles.json',
      'life-stories/sharks.json',
      'life-stories/trilobites.json',
    ],
  },
  {
    id: 'life-doors',
    title: 'Doors between the continents',
    description:
      'For each pair of today’s lands that ever touched: whether land joined them, a shallow sea lay between, or they stood apart, every 5 million years.',
    schema: LifeDoorsSchema,
    files: ['life-stories/doors.json'],
  },
  {
    id: 'life-pictures',
    title: 'Pictures for the animals’ stories',
    description:
      'For a kind or a lineage by name: a silhouette from PhyloPic, and its Wikipedia page with the page’s lead picture where Wikimedia Commons has it, each with its author and licence.',
    schema: LifePicturesSchema,
    files: ['life-stories/pictures.json'],
  },
  {
    id: 'australian-fossils',
    title: 'Museums Victoria palaeontology collection',
    description:
      'Each entry gives the specimen ID, registration number and zero-based description index. Descriptions hold title, animal genus, locality, period, object type and record licence. Photos are keyed by specimen ID. The illustrated subset contains only records with reusable photographs.',
    schema: AustralianFossilsSchema,
    files: ['australian-fossils/catalogue.json', 'australian-fossils/illustrated.json'],
  },
  {
    id: 'world-fossils',
    title: 'London and New York fossil collections',
    description:
      'GBIF fossils from NHMUK and AMNH. Image rows list the GBIF media hash, creator or rights holder and the Creative Commons licence code (version 4.0).',
    schema: WorldFossilsSchema,
    files: ['world-fossils/catalogue.json', 'world-fossils/illustrated.json'],
  },
  {
    id: 'australian-atlas',
    title: 'Australian fossil holdings in the Atlas of Living Australia',
    description:
      'Occurrence rows give dataset ID, occurrence ID, institution code, catalogue number, scientific name, genus and state or province. Sources can overlap.',
    schema: AustralianAtlasSchema,
    files: ['australian-fossils/atlas.json'],
  },
  {
    id: 'life-museums',
    title: 'Photos of the animals’ fossils from their museums',
    description:
      'For a genus by name: up to three fossil specimens its holders publish to GBIF with a photo under an open licence, each with the museum holding it, its catalogue number, the photo’s author and licence, and its GBIF record.',
    schema: LifeMuseumsSchema,
    files: ['life-stories/museums.json'],
  },
  {
    id: 'ocean-currents',
    title: 'The ocean’s currents each month since 1940',
    description:
      'The index of IAP’s geostrophic current maps near the surface and at 1,500 m: the grid, how the eastward and northward currents are encoded, and how the files are named.',
    schema: OceanCurrentsSchema,
    files: ['ocean-currents/index.json'],
  },
  {
    id: 'ocean-heat-map',
    title: 'Where the ocean has gained heat',
    description:
      'The index of IAP’s trend maps: the heat the water column under each square metre gained, in W/m², for each period and depth range, with how each image is encoded.',
    schema: OceanHeatSchema,
    files: ['ocean-heat-map/index.json'],
  },
  {
    id: 'ohm',
    title: 'OpenHistoricalMap’s borders',
    description:
      'The index of OpenHistoricalMap’s country-level borders as the site holds them: the centuries it has a file for, each by its first year.',
    schema: OhmIndexSchema,
    files: ['ohm/index.json'],
  },
  {
    id: 'plates',
    title: 'Where the continents were, back to 1,800 Ma',
    description:
      'The index of the continent masks from Cao et al. (2024): 0.25° masks every 5 million years.',
    schema: PlateMasksSchema,
    files: ['plates/index.json'],
  },
  {
    id: 'seaice',
    title: 'Sea ice today and at the Last Glacial Maximum',
    description:
      'The grid of the sea-ice maps, how concentration is packed (steps a percent), and the sources: each with two maps, the most ice in the year and the ice that lasts all year.',
    schema: SeaIceSchema,
    files: ['seaice/index.json'],
  },
  {
    id: 'shelf',
    title: 'Today’s coasts and shelves',
    description:
      'The index of the ETOPO1 height map around today’s sea level: one metre a byte from `lowest` to `highest`.',
    schema: ShelfSchema,
    files: ['shelf/index.json'],
  },
  {
    id: 'sky',
    title: 'Stars and constellation figures',
    description:
      'The stars of the Yale Bright Star Catalogue as columns of one length, at J2000, and the constellations’ figures as lines between stars.',
    schema: SkySchema,
    files: ['sky.json'],
  },
  {
    id: 'spacecraft',
    title: 'Craft sent beyond Earth orbit',
    description:
      'Every craft sent beyond Earth orbit with the phases of its journey, the craft about Earth the site also shows, and those that set out but never left.',
    schema: SpacecraftSchema,
    files: ['spacecraft.json'],
  },
  {
    id: 'galactic-centre-pictures',
    title: 'Pictures of the Milky Way’s black hole',
    description:
      'The evidence for Sagittarius A* in pictures, from ESO: their source and licence, and the pictures themselves, served by the site.',
    schema: GalacticCentrePicturesSchema,
    files: ['galactic-centre-pictures.json'],
  },
  {
    id: 'figure-depths',
    title: 'How far away the constellations’ stars are',
    description:
      'Every star the constellation figures use, modern and each sky culture’s: its Hipparcos and Bright Star numbers, position, V magnitude, and its parallax with that parallax’s error, so the figures can be drawn in 3D.',
    schema: FigureDepthsSchema,
    files: ['figure-depths.json'],
  },
  {
    id: 's-stars',
    title: 'The stars going round Sagittarius A*',
    description:
      'The orbits of the 40 stars Gillessen and others (2017) fitted round the Galaxy’s black hole: each one’s elements with their errors, and the black hole’s mass and distance from the same fit.',
    schema: SStarsSchema,
    files: ['s-stars.json'],
  },
  {
    id: 'black-holes',
    title: 'The Milky Way’s weighed black holes',
    description:
      'The 81 black holes left by stars in our Galaxy whose masses had been measured by December 2026: each one’s place, distance, mass, orbit and partner, other names, and the papers that say so.',
    schema: BlackHolesSchema,
    files: ['black-holes.json'],
  },
  {
    id: 'nearby-stars',
    title: 'The stars round the Sun in 3D',
    description:
      'The Hipparcos stars whose parallax is at least five times its error: each one’s direction, parallax, V magnitude and B−V colour, a row each, brightest first.',
    schema: NearbyStarsSchema,
    files: ['nearby-stars.json'],
  },
  {
    id: 'star-names',
    title: 'The IAU’s names of the stars round the Sun',
    description:
      'For each star of nearby-stars.json that the IAU has named: its row there, its Hipparcos number, the approved name and its Bayer designation, from the IAU Catalog of Star Names.',
    schema: StarNamesSchema,
    files: ['star-names.json'],
  },
  {
    id: 'telescope-pictures',
    title: 'Famous pictures by the space telescopes',
    description:
      'For each telescope, the source and licence of its pictures, and the pictures themselves, served by the site.',
    schema: TelescopePicturesSchema,
    files: ['telescope-pictures.json'],
  },
  {
    id: 'telescopes',
    title: 'The telescopes',
    description:
      'About forty of the most significant telescopes, in space and on the ground: each with its kind, operators, bands, size, years, why it is listed, its results and the sources it rests on.',
    schema: TelescopesSchema,
    files: ['telescopes.json'],
  },
  {
    id: 'papers',
    title: 'The papers this site cites, and everyone who wrote them',
    description:
      'Each DOI the site’s texts and data cite, with its title, journal, year and all its authors (Crossref; DataCite for datasets), and the passages that lead to where it is cited. No abstracts. Names are as the papers print them, forms of one name joined only where they can be nobody else’s among these papers, so two people of one name are one here.',
    schema: PaperAuthorsSchema,
    files: ['papers.json'],
  },
  {
    id: 'passages',
    title: 'The site’s texts as passages',
    description:
      'Each passage of the site’s text with its sources and its anchors: the body, and where it has them the place and the time, it speaks of.',
    schema: PassagesSchema,
    files: ['passages.json'],
  },
  {
    id: 'asteroids',
    title: 'Asteroids and dwarf planets',
    description:
      'The Sun’s small bodies the site shows, group by group, each with its size and a mean orbit fitted to its positions from JPL Horizons.',
    schema: AsteroidsSchema,
    files: ['asteroids.json'],
  },
  {
    id: 'warming',
    title: 'Measured warming on land and sea since 1850',
    description:
      'The index of Berkeley Earth’s 5-year mean maps against 1850–1900: the grid, the range of °C the bytes span from `coldest` to `warmest`, the frames, and how the baseline was estimated for cells with too few records in those years.',
    schema: MeasuredWarmingSchema,
    files: ['warming/index.json'],
  },
  {
    id: 'paleodem',
    title: 'Earth’s surface every 5 million years since 540 Ma',
    description:
      'The index of the PALEOMAP elevation maps: the grid, the depth and height the greyscale spans (0–127 for the sea floor down to `seaDepth`, 128–255 for land up to `landHeight`, in metres), and the frames.',
    schema: PaleoDemSchema,
    files: ['paleodem/index.json'],
  },
  {
    id: 'periods',
    title: 'Named archaeological and historical periods by country',
    description:
      'PeriodO’s periods with Natural Earth’s country outlines: each period’s name, years, the countries it covers and the source that defines it.',
    schema: NamedPeriodsSchema,
    files: ['periods.json'],
  },
  {
    id: 'gw150914',
    title: 'GW150914 as LIGO measured it',
    description:
      'The strain each detector measured and the best-fit waveform as it would see it, as series of one length sampled `rate` times a second from `start` seconds after `utc`, in units of `unit`; and the wave’s two polarisations.',
    schema: GW150914_SCHEMA,
    files: ['gw150914.json'],
  },
  {
    id: 'gw170817',
    title: 'GW170817 as LIGO and Virgo recorded it',
    description:
      'For each detector, a time-frequency map as base64 bytes: the energy at each of `frequencies` (Hz) for each of `columns`, `rate` columns a second starting `from` seconds from the merger (negative is before it); a byte runs from `energy.floor` to `energy.top` times the noise’s level.',
    schema: GW170817_SCHEMA,
    files: ['gw170817.json'],
  },
  {
    id: 'passage-vectors',
    title: 'Index of the passages’ meaning vectors',
    description:
      'What `passage-vectors.bin` holds: the model and its revision, the parts of each vector (`dims`), the scale the 8-bit parts were multiplied by, the passages’ ids in row order, and the SHA-256 of the passages file they were made from.',
    schema: PassageVectorsSchema,
    files: ['passage-vectors.json'],
  },
  {
    id: 'solar-cmip6',
    title: 'Total solar irradiance, 1850 to 2014',
    description:
      'The Sun’s irradiance at 1 AU as CMIP6 prescribes it: one annual mean a year from `firstYear`, in W/m².',
    schema: SolarCmip6Schema,
    files: ['natural-forcing/solar-cmip6.json'],
  },
  {
    id: 'solar-holocene',
    title: 'The Sun through the Holocene',
    description:
      'Steinhilber et al.’s 22-year means as columns of one length: the year (astronomical), the irradiance as a difference from `reference` with its one sigma, in W/m², and the solar modulation potential with its one sigma, in MV.',
    schema: SolarHoloceneSchema,
    files: ['natural-forcing/solar-holocene.json'],
  },
  {
    id: 'volcanic-aod',
    title: 'The volcanoes’ veil through the Holocene',
    description:
      'Stratospheric aerosol optical depth at `wavelength` nm, one annual mean a year from `firstYear` (astronomical): for the globe, and for three bands of latitude, each as long as the global series.',
    schema: VolcanicAodSchema,
    files: ['natural-forcing/volcanic-aod-holvol.json'],
  },
  {
    id: 'volcanic-eruptions',
    title: 'Eruptions of the last 2,500 years in the ice cores',
    description:
      'Each eruption’s sulfur injection as columns of one length: its date, latitude, sulfur in Tg S with its one sigma, and the volcano where the authors name it.',
    schema: VolcanicEruptionsSchema,
    files: ['natural-forcing/volcanic-evolv2k.json'],
  },
  {
    id: 'snow-cover',
    title: 'Snow cover of the Northern Hemisphere',
    description:
      'For each year, the extent in each of its twelve months and their mean, in the units the file states; null where the record has no value.',
    schema: SnowCoverSchema,
    files: ['snow-cover/index.json'],
  },
  {
    id: 'sealevel-2000y',
    title: 'Global sea level over the last 2,000 years',
    description:
      'Columns of one length: the year (negative is BCE), the level in millimetres against the baseline the file states, and the range about it.',
    schema: SeaLevel2000ySchema,
    files: ['sealevel-2000y/index.json'],
  },
  {
    id: 'seaice-trend',
    title: 'Sea ice at each pole, year by year',
    description:
      'For each pole’s month of most ice and of least: the years, with the monthly mean extent and area in the units the file states.',
    schema: SeaIceTrendSchema,
    files: ['seaice-trend/index.json'],
  },
  {
    id: 'energy-imbalance',
    title: 'Earth’s energy imbalance',
    description:
      'The net flux at the top of the atmosphere in W/m², positive where the Earth gains heat: each month at its decimal year, and each year’s mean, with the trend a decade.',
    schema: EnergyImbalanceSchema,
    files: ['ocean-heat/imbalance.json'],
  },
  {
    id: 'drought',
    title: 'Drought: where the land has dried',
    description:
      'The index of the SPEI trend map (the grid, how the image is encoded, the bound and the share of significant cells) and, year by year, the index’s mean and the share of land that was dry.',
    schema: DroughtSchema,
    files: ['drought/index.json'],
  },
  {
    id: 'extremes',
    title: 'Climate extremes: their trends',
    description:
      'The index of the trend maps of the hottest day and the wettest day of the year (the grid, how each image is encoded, its bound) and each index’s mean over land with stations, year by year.',
    schema: ExtremesSchema,
    files: ['extremes/index.json'],
  },
  {
    id: 'ocean-oxygen',
    title: 'The ocean’s oxygen',
    description:
      'The oxygen held in each depth range and the mean concentration, a value a year with its uncertainty and trend; and the index of the map of the column’s trend.',
    schema: OceanOxygenSchema,
    files: ['ocean-oxygen/index.json'],
  },
  {
    id: 'warmpast',
    title: 'Warm periods of the past',
    description:
      'For each warm period, the maps of temperature change against the pre-industrial control, one a model and the ensemble’s, with the range of °C the bytes span from `coldest` to `warmest`; and how high the sea stood, as each source estimates it.',
    schema: WarmPastSchema,
    files: ['warmpast/index.json'],
  },
  {
    id: 'amoc-projections',
    title: 'Atlantic overturning under five emissions pathways',
    description:
      'Annual CMIP6 changes in Atlantic overturning strength at 35°N and 1,000 m against 1860–1879, in Sverdrups. Each row gives the year, mean and bounds one model standard deviation either side.',
    schema: AmocProjectionsSchema,
    files: ['amoc-projections.json'],
  },
  {
    id: 'fish-catch',
    title: 'Marine catch by location',
    description:
      'BOATS monthly catch averaged over 20 years on a one-degree grid for two climate drivers, a historical reference and two future pathways.',
    schema: FishCatchSchema,
    files: ['fish-catch/index.json'],
  },
  {
    id: 'crop-yields',
    title: 'Crop yields by location',
    description:
      'Dry yield per hectare over 20 growing seasons for rainfed and fully irrigated crops, under historical conditions and two climate pathways.',
    schema: CropYieldsSchema,
    files: ['crop-yields/index.json'],
  },
  {
    id: 'heat-population',
    title: 'Population at heat samples',
    description:
      'Residents in 1° areas around heat samples in 2020 and four 20-year periods under three ISIMIP3b population pathways.',
    schema: HeatPopulationSchema,
    files: ['heat-population/index.json'],
  },
  {
    id: 'heat-exposure',
    title: 'Heat exposure by location',
    description:
      'Annual hot days, warm nights, heat index and heatwave frequency and length at sampled land locations for the historical period and five CMIP6 pathways.',
    schema: HeatExposureSchema,
    files: ['heat-exposure/index.json'],
  },
  {
    id: 'rain-deficits',
    title: 'Regional rainfall deficits',
    description:
      'Frequency, duration and cumulative shortfall of multi-month precipitation deficits in IPCC Atlas regions for the historical period and four pathways.',
    schema: RainDeficitsSchema,
    files: ['rain-deficits/index.json'],
  },
  {
    id: 'rain-extremes',
    title: 'Heavy rain and dry spells by location',
    description:
      'Average annual one-day and five-day precipitation maxima, heavy days and longest dry spell at whole-degree land samples for five CMIP6 pathways.',
    schema: RainExtremesSchema,
    files: ['rain-extremes/index.json'],
  },
  {
    id: 'fire-weather',
    title: 'Extreme fire weather and season length',
    description:
      'Annual days of extreme fire weather and fire-weather season length on a 2.5° grid by pathway and period, using the Canadian Fire Weather Index.',
    schema: FireWeatherSchema,
    files: ['fire-weather/index.json'],
  },
  {
    id: 'coast-gauges',
    title: 'Extreme water levels at tide gauges',
    description:
      'Projected median sea-level change and frequency of crossing the historical 100-year still water level for 2050 and 2100 at individual gauge records.',
    schema: CoastGaugesSchema,
    files: ['coast-gauges/index.json'],
  },
  {
    id: 'watergap',
    title: 'WaterGAP river and land water projections',
    description:
      'Seasonal flow, runoff, soil moisture and recharge plus annual river peaks and historical threshold exceedances in one ISIMIP3b model pairing.',
    schema: WatergapSchema,
    files: ['watergap/index.json'],
  },
  {
    id: 'hottest-day',
    title: 'Hottest day at three warming levels',
    description:
      'Maps of projected change in the annual maximum daily high at 1.5, 2 and 4°C of global warming. The masks show model agreement on the direction of change.',
    schema: HottestDaySchema,
    files: ['hottest-day/index.json'],
  },
  {
    id: 'climate-regions',
    title: 'IPCC climate regions',
    description:
      'Reference region names, codes and boundary rings in longitude and latitude. Split regions share one code across the date line.',
    schema: ClimateRegionsSchema,
    files: ['climate-regions/index.json'],
  },
  {
    id: 'regional-series',
    title: 'Regional temperature and precipitation changes',
    description:
      'Annual and seasonal CMIP6 changes from 1995–2014 for one IPCC Atlas region, with model spread, direction counts and paired sample size.',
    schema: RegionalSeriesSchema,
    files: [
      'climate-regions/series/EAU.json',
      'climate-regions/series/NEU.json',
      'climate-regions/series/SAH.json',
    ],
    pattern: 'climate-regions/series/<region>.json',
  },
  {
    id: 'warming-series',
    title: 'Global warming over time under five emissions pathways',
    description:
      'Global temperature change above 1850–1900 in °C. Each year from 2015 through 2099 labels a 20-year mean with 5th and 95th percentiles.',
    schema: WarmingSeriesSchema,
    files: ['warming-series.json'],
  },
  {
    id: 'warming-levels',
    title: 'The world at each level of warming',
    description:
      'For temperature and precipitation, a map and a robustness image at each level of global warming, with what the bytes stand for; and the 20 years in which each scenario reaches each level.',
    schema: WarmingLevelsSchema,
    files: ['warming-levels/index.json'],
  },
  {
    id: 'sealevel-projections',
    title: 'Sea level’s projections',
    description:
      'For each scenario and confidence, the global curve as one row of values a quantile; and the index of the maps of local change, with the range of metres the bytes span from `lowest` to `highest`.',
    schema: SeaLevelProjectionsSchema,
    files: ['sealevel-projections/index.json'],
  },
  {
    id: 'cenogrid',
    title: 'The Cenozoic’s isotopes (CENOGRID)',
    description:
      'Benthic δ18O and δ13C over the last 66 million years as positional rows named by `columns`: the age in Ma, then the two ratios in ‰ VPDB. `smooth` and `longTerm` are the source’s two curves, thinned as the file says.',
    schema: CenogridSchema,
    files: ['cenogrid/index.json'],
  },
  {
    id: 'phanda',
    title: 'Temperature by geological stage (PhanDA)',
    description:
      'Global mean surface temperature for each stage as positional rows named by `columns`: its middle age, top and base in Ma, then five percentiles of the ensemble in °C. `names` gives each row’s period, epoch and stage.',
    schema: PhandaSchema,
    files: ['phanda/index.json'],
  },
  {
    id: 'holocene-stacks',
    title: 'The Holocene’s temperature, stack by stack',
    description:
      'Several reconstructions side by side, each with its scope, baseline, source and licence, and its points: year (astronomical), median, low and high, oldest first.',
    schema: HoloceneStacksSchema,
    files: ['holocene-stacks/index.json'],
  },
  {
    id: 'imbie',
    title: 'The ice sheets’ mass (IMBIE)',
    description:
      'For Greenland, Antarctica and its regions, columns of one length a year: the rate of mass change and the mass summed from the record’s start, each for the whole, the surface and the ice’s flow, with their errors.',
    schema: ImbieSchema,
    files: ['imbie/index.json'],
  },
  {
    id: 'sealevel-modern',
    title: 'The sea’s level since 1900',
    description:
      'Each record’s level in millimetres against the baseline, at decimal years, with its range where it gives one; and the index of the map of the trend.',
    schema: SeaLevelModernSchema,
    files: ['sealevel-modern/index.json'],
  },
  {
    id: 'carbon-budget-global',
    title: 'The global carbon budget',
    description:
      'One positional row a year from `first`, named by `columns`: emissions from fossil fuels and land use, what stayed in the air and what the ocean and the land took up, cement’s uptake and the budget’s imbalance, in GtC a year; null where the source has no value.',
    schema: GlobalBudgetSchema,
    files: ['carbon-budget/global.json'],
  },
  {
    id: 'carbon-budget-national-emissions',
    title: 'Each country’s emissions',
    description:
      'For each country by ISO 3166-1 alpha-3 code, and for the source’s other codes and groupings: a list of yearly values from `first` for each name in `series`, in the unit `units` gives at the same place; null where the source has no value.',
    schema: NationalEmissionsSchema,
    files: ['carbon-budget/national-emissions.json'],
  },
  {
    id: 'carbon-budget-national-warming',
    title: 'The warming each country’s emissions caused',
    description:
      'For each country by ISO 3166-1 alpha-3 code, and for the source’s other codes and groupings: a list of yearly values in °C from `first` for each name in `series`, by the method the file states; null where the source has no value.',
    schema: NationalWarmingSchema,
    files: ['carbon-budget/national-warming.json'],
  },
  {
    id: 'glaciers',
    title: 'The glaciers’ mass change',
    description:
      'The world’s glaciers and each of the 19 regions: mass change by calendar year in gigatonnes and metres of water equivalent with their errors, each method’s estimate by hydrological year, and the change in surface elevation over four periods.',
    schema: GlaciersSchema,
    files: ['glaciers/index.json'],
  },
  {
    id: 'ssp-pathways',
    title: 'The SSP pathways',
    description:
      'For CO₂ emissions, their fossil and industrial part, CO₂ concentration and effective radiative forcing: the history to `historyEnd`, and the course under each of five scenarios, as points of a year and its value (forcing with its 5th and 95th percentiles).',
    schema: SspPathwaysSchema,
    files: ['ssp-pathways/index.json'],
  },
  {
    id: 'permafrost',
    title: 'Permafrost: boreholes and extent',
    description:
      'Two sources kept apart, each with its credit and licence. Boreholes: each site’s place, depth and mean annual ground temperature in each year, with its trend. Extent: the area underlain by permafrost year by year, in all and by zone, and the share of the ground with permafrost in two periods, cell by cell.',
    schema: PermafrostSchema,
    files: ['permafrost/index.json'],
  },
  {
    id: 'ocean-heat',
    title: 'The heat the ocean and the Earth have taken up',
    description:
      'In zettajoules. Ocean heat content as each analysis has it, by layer, a value a year with its range; and the Earth’s heat inventory: the ocean by depth, the land, the ice and the air.',
    schema: OceanHeatSeriesSchema,
    files: ['ocean-heat/index.json'],
  },
  {
    id: 'life-living',
    title: 'Where living kinds are recorded today',
    description:
      'For each living genus of a group, by its number in the group’s stories: the cells of a grid over the world (columns from 180° W, rows from the North Pole) with records enough in GBIF, written as runs of cells to pass over and cells to take.',
    schema: LifeLivingSchema,
    files: [
      'life-stories/living-birds.json',
      'life-stories/living-mammals.json',
      'life-stories/living-reptiles.json',
      'life-stories/living-amphibians.json',
      'life-stories/living-sharks.json',
      'life-stories/living-fishes.json',
    ],
  },
  {
    id: 'life-dated',
    title: 'When DNA dates a lineage',
    description:
      'For each view of a dated family tree built from DNA, and each lineage of a group’s stories it groups as the stories do, by its number there: when its line split from its nearest relatives in the tree (stem) and when its kinds there first branched (crown), each as [Ma, from, to] with the range holding 95% of the estimates, and the lineage holding those relatives.',
    schema: LifeDatedSchema,
    files: ['life-stories/dated-mammals.json'],
  },
  {
    id: 'life-door-readings',
    title: 'The doors between continents as published studies date them',
    description:
      'For each door the literature names (the Bering land bridge, the Isthmus of Panama, the Drake Passage…), the two lands it lies between, by the names the doors’ file gives them, and what each study says of when land joined them or a seaway opened: the age or span in Ma, older end first, in a sentence of our own, with the study’s key in the registry of sources. Kept by hand.',
    schema: LifeDoorReadingsSchema,
    files: ['life-stories/door-readings.json'],
  },
  {
    id: 'life-spread',
    title: 'Where DNA says lineages arose and spread',
    description:
      'For a lineage, each study’s telling apart: the moments it states (millions of years ago), each in a sentence of our own, with the land it happened in and the lands reached, each as latitude then longitude where the land lay then on the PALEOMAP reconstruction.',
    schema: LifeSpreadSchema,
    files: ['life-stories/spread.json'],
  },
  {
    id: 'precipitation',
    title: 'Precipitation: its trends',
    description:
      'The index of the trend maps of yearly precipitation in two records, GPCC over land and GPCP over land and sea (the grid, how each image is encoded, its bound), and each record’s yearly mean. `providers` gives each record’s own credit and licence.',
    schema: PrecipitationSchema,
    files: ['precipitation/index.json'],
  },
  {
    id: 'lunar-eclipses',
    title: 'A century of lunar eclipses',
    description:
      'Each lunar eclipse of one century, oldest first: when it was greatest (Julian Day, TT), its kind, its magnitudes, gamma, the ΔT used and the place the Moon stood over.',
    schema: v.array(LunarEclipseSchema),
    files: ['lunar/-4000.json', 'lunar/0.json', 'lunar/2000.json'],
    pattern: 'lunar/<first year>.json',
    versionedBy: 'eclipse-index',
  },
  {
    id: 'solar-eclipses',
    title: 'A century of solar eclipses',
    description:
      'Each solar eclipse of one century, oldest first, as the catalogue computes it: when it was greatest (Julian Day, TT), its kind and the rest of what its path is drawn from.',
    schema: v.array(SolarEclipseSchema),
    files: ['solar/-4000.json', 'solar/0.json', 'solar/2000.json'],
    pattern: 'solar/<first year>.json',
    versionedBy: 'eclipse-index',
  },
  {
    id: 'empires-century',
    title: 'A century of past states’ borders',
    description:
      'Each polity of Cliopatria with a border in the century: its name, the astronomical years it holds for, and its territory as rings of integers to divide by `scale`.',
    schema: EmpiresCenturySchema,
    files: ['empires/-3400.json', 'empires/0.json', 'empires/2000.json'],
    pattern: 'empires/<first year>.json',
  },
  {
    id: 'ohm-century',
    title: 'A century of OpenHistoricalMap’s borders',
    description:
      'Country-level borders as dated lines, their points integers to divide by `scale`, and country names at label points, for one century.',
    schema: OhmCenturySchema,
    files: ['ohm/-4000.json', 'ohm/0.json', 'ohm/2100.json'],
    pattern: 'ohm/<first year>.json',
  },
  {
    id: 'plate-boundaries-frame',
    title: 'The plates’ boundaries at one age',
    description:
      'The boundaries between plates at one age, by kind, each line a run of longitudes and latitudes.',
    schema: PlateBoundariesFrameSchema,
    files: ['plate-boundaries/0.json', 'plate-boundaries/500.json', 'plate-boundaries/1800.json'],
    pattern: 'plate-boundaries/<Ma>.json',
    versionedBy: 'plate-boundaries',
  },
  {
    id: 'radiocarbon-dates-tile',
    title: 'Radiocarbon dates of one tile',
    description:
      'The archaeological radiocarbon dates of one tile of the map: its sites, and its samples as positional rows that point into them.',
    schema: RadiocarbonTileSchema,
    files: [
      'radiocarbon-dates/tiles/-10_-40.json',
      'radiocarbon-dates/tiles/20_10.json',
      'radiocarbon-dates/tiles/70_80.json',
    ],
    pattern: 'radiocarbon-dates/tiles/<south>_<west>.json',
  },
  {
    id: 'genomes-people',
    title: 'A thousand of the ancient genomes’ people',
    description:
      'The individuals behind a run of the rows of `genomes/aadr.json`, from row `first`, each as a positional row.',
    schema: GenomePeopleSchema,
    files: ['genomes/people/0.json', 'genomes/people/10.json'],
    pattern: 'genomes/people/<n>.json',
  },
  {
    id: 'extraction',
    title: 'Fossil CO₂ by fuel, the world’s and each country’s, and mines',
    description:
      'The world’s CO₂ from coal, oil, gas, cement, flaring and the others each year, Mt CO₂; each country’s from coal, oil, gas and the rest from its first year, at its label point; and the mines that reported production, with their most in a year.',
    schema: ExtractionSchema,
    files: ['extraction/fossil-co2.json'],
  },
  {
    id: 'fuel-dug',
    title: 'Coal, oil and gas dug by each country since 1980',
    description:
      'What each country took out of the ground a year since 1980 (US EIA): coal in million tonnes, crude oil in million barrels, natural gas in billion cubic metres, and the energy in each in petajoules, with the years its oil was worked out from tonnes. Where fuel was dug, not where it was burned; states that are no more are kept whole.',
    schema: FuelDugSchema,
    files: ['extraction/fuel-dug.json'],
  },
  {
    id: 'fuel-dug-before-1980',
    title: 'Coal, oil and gas dug by each country, 1900 to 1979',
    description:
      'The energy in the coal, oil and gas each country took out of the ground a year from 1900 to 1979 ([Etemad & Luciani](etemadLuciani1991), by The Shift Data Portal), in petajoules; null where the source may not know. Share-alike (CC BY-SA 3.0), so it is a file of its own; its note says how it meets the years since 1980, and where borders before 1919 overlap, so that some coal is counted twice.',
    schema: FuelDugBefore1980Schema,
    files: ['extraction/fuel-dug-before-1980.json'],
  },
  {
    id: 'ice-lead',
    title: 'Lead in Greenland’s ice since 1100 BCE',
    description:
      'Two ice cores, Renland to 1833 and Hans Tausen to 1995 (Arctic Data Center), side by side. Each 25-year step has its first and last year (astronomical: 1 BCE is 0), the lead in its ice as how many times the core’s natural level, and how many samples that is the median of. `natural` is the range nine in ten steps before 2000 BCE lie in.',
    schema: IceLeadSchema,
    files: ['ice-lead.json'],
  },
  {
    id: 'roman-mines',
    title: 'The mines of the Roman Empire',
    description:
      'Where 1,388 Roman mines are, what each dug and, for 239 of them, when, from the Oxford Roman Economy Project’s database of Roman mines, version 3.0. Its page states no licence: ask Oxford before using it elsewhere. `metals` in a mine is by place in the file’s own `metals`. The years (astronomical: 1 BCE is 0) are the earliest and the latest it can have opened, then closed; null where not known.',
    schema: RomanMinesSchema,
    files: ['roman-mines.json'],
  },
  {
    id: 'dams-world',
    title: 'The room for water behind the world’s dams, each year from 1750 to 2023',
    description:
      'Global Dam Watch v1.0 (CC BY 4.0) added up by the year: the cubic kilometres of water that the dams known to stand at the end of each year can hold back at most, and how many they are. A dam counts from the year it was built or, where that is not known, the first year it is known to stand by, so the count jumps at 1985. `undated` has those of no known year, which no year counts. The dams themselves are on Histeclipse Earth.',
    schema: DamsWorldSchema,
    files: ['dams-world.json'],
  },
  {
    id: 'built-up-world',
    title: 'The land built or paved over, by 1985 and by every fifth year to 2020',
    description:
      'GISD30 (CC BY 4.0) added up: the thousands of square kilometres of the world’s land built or paved over by each of `years`, from satellite pictures at 30 metres. What is once built is taken to stay built. The maps themselves are on Histeclipse Earth.',
    schema: BuiltUpWorldSchema,
    files: ['built-up-world.json'],
  },
  {
    id: 'fertiliser-world',
    title: 'The nitrogen and phosphorus the world’s farms use, each year from 1961 to 2024',
    description:
      'FAOSTAT’s totals for the world (CC BY 4.0), in million tonnes of each nutrient itself: the FAO counts phosphorus as phosphate (P₂O₅), of which 0.4364 is phosphorus. The maps of where it goes are on Histeclipse Earth.',
    schema: FertiliserWorldSchema,
    files: ['fertiliser-world.json'],
  },
  {
    id: 'fishing',
    title: 'The wild fish landed from each part of the sea, and the fish farmed, from 1950 to 2024',
    description:
      'FAO’s count of what countries land (CC BY 4.0), added up by its 19 sea areas: each area’s name, the thousands of square kilometres of sea in it, its catch in thousand tonnes of live weight by the year from `first`, and its outline. An outline is a list of rings; each is a latitude and a longitude in hundredths of a degree and then the steps on to each next corner, and a ring within another is an island. `inland` is the catch from the world’s rivers and lakes, and `farmed` is what the world’s farms raise, inland and at sea. Whales, seals, crocodiles, seaweed, pearls, corals and sponges are in none of them.',
    schema: FishingSchema,
    files: ['fishing.json'],
  },
  {
    id: 'ocean-acidity',
    title: 'How acid the sea’s surface is, each year from 1983 to 2024',
    description:
      'OceanSODA-ETHZ v2025 averaged over the sea by area, over the squares of one degree known in every month of every year, which leaves out most seas that freeze: aragonite saturation, pH, and the change in hydrogen ions in percent against 1983 to 1987. `scales` says how to read the one map kept beside it, `2024.webp`: red is aragonite saturation, green pH and blue the change, each from its scale’s least at byte 1 to its most at 255, and 0 is land or unknown. The other years’ maps are on Histeclipse Earth.',
    schema: AcidityWorldSchema,
    files: ['ocean-acidity/index.json'],
  },
  {
    id: 'farmland',
    title: 'How much land was cropped and grazed, 10,000 BCE to 2023',
    description:
      'The world’s cropland and grazing land in millions of square kilometres, for each of `years`, as astronomical years (10,000 BCE is -9999), added up from [HYDE 3.3](hyde33), CC BY 3.0. It is a reconstruction: from 1960 it follows what countries report to the FAO, and before that it is worked out from estimates of how many people lived where and how much land each needed ([Klein Goldewijk et al. 2017](doi:10.5194/essd-9-927-2017)). `land` is all the land counted, which leaves out Antarctica. Beside it, `2023.webp` maps the last year on squares of a quarter degree: red is the share of the land cropped and green the share grazed, each as ((byte - 1) / 252) squared, with 0 where there is no land. The maps of the `mapped` years are on Histeclipse Earth.',
    schema: FarmlandSchema,
    files: ['farmland/index.json'],
  },
  {
    id: 'forest-loss',
    title: 'Where forest was lost from 2001 to 2025, and what cleared it',
    description:
      'How to read the two maps kept beside it, on squares of a quarter degree. `lost.webp`: the share of the forest of 2000 lost from `first` to `last`, from Global Forest Change v1.13 (CC BY 4.0), as ((byte - 1) / 252) squared, with 0 where under 5% of the square was forest in 2000. `cause.webp`: red is 30 times the number of the cause that leads in most of the square’s kilometres with loss, from [Sims et al.](doi:10.1088/1748-9326/add606) (CC BY 4.0): 1 permanent agriculture, 2 hard commodities, 3 shifting cultivation, 4 logging, 5 wildfire, 6 settlements and infrastructure, 7 other natural disturbances, and 0 where none is known or under 1% of the forest was lost; green over 248 is the share of those kilometres it leads in. The yearly maps are on Histeclipse Earth.',
    schema: ForestLossSchema,
    files: ['forest-loss/index.json'],
  },
  {
    id: 'haze',
    title: 'How hazy the air is, each year from 2003 to 2025',
    description:
      'CAMS global reanalysis EAC4 (CC BY 4.0), aerosol optical depth at 550 nm, each year averaged from its twelve months, from `first` to `last`: `difference`, the mean from the equator to 60 degrees north less that to 60 degrees south, and `southAsia`, the mean from 5 to 40 degrees north and 65 to 100 east, the two figures the planetary boundary for aerosols is measured by. `clearing` and `thickening` are the percent of the Earth where the air has clearly cleared or grown hazier. `scales` says how to read the two maps kept beside it: `average.webp`, whose bytes run from the scale’s least at 1 to its most at 255, with 0 for unknown, and `change.webp`, whose red is the change in ten years on its own scale, and green 255 where the change is clear and 1 where it is not. The yearly maps are on Histeclipse Earth.',
    schema: HazeWorldSchema,
    files: ['haze/index.json'],
  },
  {
    id: 'land-water',
    title: 'How much water the land holds, each year from 2003 to 2025',
    description:
      'COST-G GravIS RL02 (CC BY 4.0), the water on and under all land but Greenland and Antarctica as the GRACE and GRACE-FO satellites weigh it: `total`, each year from `first` in cubic kilometres against the mean of April 2002 to March 2020, its seasons taken out, null where too few months were measured. `area` is the land mapped, in million square kilometres, and `drying` and `wetting` the percent of it with a clear loss or gain. `scale` says how to read the map kept beside it, `trend.webp`: red is the change in centimetres of water a year, from the scale’s least at byte 1 to its most at 255, with 0 for sea or unknown, and green is 255 where the change is clear and 1 where it is not. The yearly maps are on Histeclipse Earth.',
    schema: LandWaterWorldSchema,
    files: ['land-water/index.json'],
  },
  {
    id: 'night-lights-world',
    title: 'The land brightly lit at night, each year from 1992 to 2024',
    description:
      'The harmonised night lights of 1992 to 2024 (CC BY 4.0) added up by the year: the thousands of square kilometres brighter than 30 of 63, where the makers find the years compare best. `north` is the latitude of the northernmost light on each year’s map: those of 1997 to 2002 stop short of cities, so their totals are a little low. The maps themselves are on Histeclipse Earth.',
    schema: NightLightsWorldSchema,
    files: ['night-lights-world.json'],
  },
  {
    id: 'fuel-fields',
    title: 'Today’s oil and gas fields and coal mines, and when each opened',
    description:
      'Oil and gas fields (Global Energy Monitor, March 2026) and coal mines (August 2026) that have worked, each with its place, its main fuel, the years it opened and closed, and the energy in its latest yearly output, in petajoules. They are those of today, with coal mines closed mainly since 2015, so a past year had more; an opening year not known is null.',
    schema: FuelFieldsSchema,
    files: ['extraction/fuel-fields.json'],
  },
  {
    id: 'minerals',
    title: 'Thirty metals and minerals the world digs, 1900 to 2025',
    description:
      'The world’s production of each a year, in tonnes, from its first recorded year to 2025 (US Geological Survey): what the tonnes are tonnes of, where its two sources meet, which years are estimates or scaled, and what the figures leave out. Null where the source gives none.',
    schema: MineralsSchema,
    files: ['extraction/minerals.json'],
  },
  {
    id: 'minerals-by-country',
    title: 'Who digs thirty metals and minerals, 2024 and 2025',
    description:
      'The countries the US Geological Survey names as producers of each, with their tonnes in 2024 and 2025, the other countries’ together, and those whose figure is withheld or not known. Two years only: 2025 is an early estimate.',
    schema: MineralsByCountrySchema,
    files: ['extraction/minerals-by-country.json'],
  },
  {
    id: 'material-stocks',
    title: 'The weight of all that is built and in use, 1900 to 2016',
    description:
      'The world’s homes, other buildings, roads, other works, machines and goods in use at the end of each year, in gigatonnes, by use and by material; what was put to use and what was retired in the year; and the sand and gravel in it all. A model’s estimates ([Wiedenhofer et al. 2024](matStocks)); its note says how far human-made-mass.json, another study of much the same, is from it.',
    schema: MaterialStocksSchema,
    files: ['extraction/material-stocks.json'],
  },
  {
    id: 'material-stocks-by-country',
    title: 'What each country has built and still uses, 1900 to 2016',
    description:
      'The weight of the buildings, the infrastructure, and the machines and goods in use in each of 173 countries at the end of each year, in megatonnes, with the metal in them and the tonnes for each person in 2016 ([Wiedenhofer et al. 2024](matStocks)). A model’s estimates, for today’s borders throughout; its note says how they compare with other studies.',
    schema: MaterialStocksByCountrySchema,
    files: ['extraction/material-stocks-by-country.json'],
  },
  {
    id: 'materials-taken',
    title: 'What people take from the land and the ground each year, 1900 to 2015',
    description:
      'The weight of the world’s biomass, fossil fuels, ores and other minerals taken for use each year, in gigatonnes, with the total and the tonnes for each person ([Krausmann et al. 2018](krausmannFlows)), rounded to three figures. Estimates: `within` is how far off the total may be, in per cent, in the first year and the last. Its page states no licence: ask its authors before using it elsewhere.',
    schema: MaterialsTakenSchema,
    files: ['extraction/materials-taken.json'],
  },
  {
    id: 'human-made-mass',
    title: 'Human-made mass against all living things, 1900 to 2037',
    description:
      'The weight of everything people have made and still use, by six materials, and of what they have thrown away, in gigatonnes, estimated to 2015 and projected to 2037; the mass of all living things, dry and wet, with its standard deviation; and the years they cross ([Elhacham et al. 2020](anthropogenicMass)): 2020, give or take six, for the dry mass.',
    schema: HumanMadeMassSchema,
    files: ['extraction/human-made-mass.json'],
  },
  {
    id: 'world-electricity',
    title: 'World electricity generation · 1900–1959 and 1985–2025',
    description:
      'Annual production in TWh at the generator. The reconstruction targets gross output and includes estimates and interpolation, with uneven coverage before 1920. We omit 1960–1984 because the source uses inputs with unconfirmed reuse rights. The modern series reports gross generation. Electricity is an output of conversion and must never be added to primary supply.',
    schema: WorldElectricitySchema,
    files: ['world-electricity.json'],
  },
  {
    id: 'world-energy',
    title: 'World primary energy supply · 1965–2025 and a separate 1800 estimate',
    description:
      'The 1800 estimate includes traditional biomass. The annual figures exclude it and use terawatt-hours. The nine sources can differ slightly from the published total. For 1801–1964 the viewer shows only two separate estimates from a different source, adapted under CC BY-SA 4.0. Reuse of the full reconstruction is unconfirmed. The country map measures final use from 1990.',
    schema: WorldEnergySchema,
    files: ['world-energy.json'],
  },
  {
    id: 'world-energy-population',
    title: 'World population for annual primary energy · 1965–2025',
    description:
      'World Bank population for each year of commercial supply. The annual rate uses all hours of the year, including leap days. The separate 1800 comparison varies the assumed population.',
    schema: WorldPopulationSchema,
    files: ['world-energy-population.json'],
  },
  {
    id: 'energy-metabolism',
    title: 'Final energy use by country since 1990',
    description:
      'Annual energy delivered to end users, in terajoules. Totals for the covered areas include only places with matching population figures that year. UNdata marked the 30 December 2026 XML export as a test message. Its figures and estimate flags match the CSV export, but some 2023 figures differ from the printed UN Energy Balances.',
    schema: EnergyMetabolismSchema,
    files: ['energy-metabolism.json'],
  },
  {
    id: 'great-acceleration',
    title: 'The Great Acceleration’s 24 curves, rebuilt from open sources',
    description:
      'Each of the 24 curves of the 2015 Great Acceleration update, once: rebuilt as a world value for every year from its first to its last (to 2025 at most), with the sources and way each run of years was made, and a note where a curve was worked out here from a source’s records or grid; served by another of the site’s files; or not rebuilt yet, with why.',
    schema: GreatAccelerationSchema,
    files: ['great-acceleration.json'],
  },
  {
    id: 'great-acceleration-paths',
    title: 'The Great Acceleration’s curves on each path to 2100',
    description:
      'Six of the Great Acceleration’s curves on each of the five emissions paths the IPCC leads with, 2015 to 2100, in the units of the measured curves they carry on: population, GDP and city dwellers from the SSPs, methane, nitrous oxide and ocean acidification from CMIP6 and the IPCC. Projections, not measurements.',
    schema: CurvePathsSchema,
    files: ['great-acceleration-paths.json'],
  },
  {
    id: 'emission-pathways',
    title: 'How much CO₂ four groups of the IPCC’s pathways add by 2100',
    description:
      'Statistics over the runs of four of the categories the IPCC’s Working Group III sorted its pathways into by warming, for each year from 2020 to 2100: the median and 5–95% range of all CO₂ added since the start of 2020, in gigatonnes, and the median warming above 1850–1900; the year half the runs reach net zero CO₂; and the CO₂ left for an even chance of staying below 1.5 and 2 °C. Projections, not forecasts, and no run’s own data.',
    schema: EmissionPathwaysSchema,
    files: ['emission-pathways.json'],
  },
  {
    id: 'overshoot',
    title: 'Warming and the sea to 2300 on a path that goes too far and back',
    description:
      'Every five years from 2010 to 2300 on SSP5-3.4-OS, which goes well past 2 °C and cools again, and on SSP1-2.6, which stays lower: warming above 1850–1900 as the median and 5–95% range of 600 runs of MAGICC 7.5.3; the global sea level’s rise since 1995–2014 as the mean of ten models’ medians, with the lowest 17th and highest 83rd percentile; CO₂ in the air; and the smallest and largest amount by which any model leaves the sea higher on the first. Projections, not forecasts, from a study still in review.',
    schema: OvershootSchema,
    files: ['overshoot.json'],
  },
  {
    id: 'thames-areas',
    title: 'London’s plan for a rising sea, area by area',
    description:
      'The 23 areas of the Environment Agency’s Thames Estuary 2100 plan: the edges of each, simplified to 60 m, and whether the plan means its risk of flooding from the tide, and from the river’s own water, to go down, to stay as it is or to grow as the sea rises; and the years by which each area’s own page of the plan asks for its tidal defences to be raised. An aim, not a forecast, and too coarse to place a street or a home.',
    schema: ThamesAreasSchema,
    files: ['thames-areas.json'],
  },
  {
    id: 'forcing-parts',
    title: 'What each gas and aerosol does to the climate, to 2100',
    description:
      'The forcing of each greenhouse gas, of ozone, of aerosols and of the smaller and natural causes, yearly from 1750 to 2025 as assessed and from 2015 to 2100 on each of the five emissions paths the IPCC leads with; the emissions of methane, nitrous oxide, sulphur dioxide and black carbon on each; and each path’s warming by 2081–2100 by cause. Estimates and projections, not measurements.',
    schema: ForcingPartsSchema,
    files: ['forcing-parts.json'],
  },
  {
    id: 'nebula-ngc6611-stars',
    title: 'The O stars of NGC 6611 that light the Pillars of Creation',
    description:
      'The thirteen O stars of NGC 6611: each one’s spectral type, its Gaia DR3 source and position, its hydrogen-ionising photons a second for its type, and its place on Webb’s 2022 picture of the Pillars, as fractions of the picture across from its left edge and up from its bottom edge.',
    schema: ClusterSchema,
    files: ['nebulae/ngc6611-stars.json'],
  },
];

const ROOT = process.cwd();
const PUBLISHED = join(ROOT, 'public', 'schemas');
const UPDATE = process.env['UPDATE_CONTRACTS'] === '1';

/**
 * Each contract's shape as last recorded (#1367), with its version and how many lines of the
 * changelog it had then: `src/data/contractShapes/<id>.json`, written by this test.
 */
const SHAPES = join(ROOT, 'src', 'data', 'contractShapes');

/** The changelog of the contracts: written by hand, one line for each change of shape. */
const ChangesSchema = v.strictObject({
  schemaVersion: v.literal(1),
  about: v.pipe(v.string(), v.minLength(1)),
  /** Where the rule for a change is written. */
  rule: v.pipe(v.string(), v.url()),
  changes: v.array(
    v.strictObject({
      /** The id of the contract that changed. */
      contract: v.pipe(v.string(), v.minLength(1)),
      date: v.pipe(v.string(), v.isoDate()),
      /** The `schemaVersion` its files carry from this change on. */
      version: v.pipe(v.number(), v.integer(), v.minValue(1)),
      /** Breaking: a reader written for the old shape may trip, and the version rises. */
      kind: v.picklist(['additive', 'breaking']),
      what: v.pipe(v.string(), v.minLength(1)),
    }),
  ),
});
const CHANGES = v.parse(
  ChangesSchema,
  JSON.parse(readFileSync(join(PUBLISHED, 'changes.json'), 'utf8')),
);

interface Recorded {
  readonly version: number;
  /** How many of the changelog's lines named the contract when its shape was recorded. */
  readonly lines: number;
  readonly shape: unknown;
}

/**
 * Where each contract's schema is declared, read from this file's own text: the module each
 * schema is imported from, by the contract's id. No contract has to say it twice.
 */
const OWN = readFileSync(join(import.meta.dirname, 'dataContracts.test.ts'), 'utf8');
const IMPORTED = new Map(
  [...OWN.matchAll(/^import \{([^}]+)\} from '\.\/([^']+)';$/gm)].flatMap(
    ([, names = '', path = '']) =>
      names
        .split(',')
        .map((name) => name.trim().split(' as ').at(-1) ?? '')
        .filter((name) => name !== '')
        .map((name) => [name, path] as const),
  ),
);
const DECLARED = new Map(
  [
    ...OWN.matchAll(
      /^ {4}id: '([^']+)',\n(?:(?! {2}\},\n)[\s\S])*? {4}schema: (?:v\.array\()?(\w+)\)?,$/gm,
    ),
  ].map(([, id = '', name = '']) => [id, IMPORTED.get(name)] as const),
);

/** The header's fields are noted once, in `data/header.ts`, for every contract. */
const HEADER_NOTES = fieldNotes(readFileSync(join(import.meta.dirname, 'data/header.ts'), 'utf8'));

/** The notes of the module the contract's schema is declared in. */
function notesOf(contract: Contract): Map<string, string> {
  const path = DECLARED.get(contract.id);
  if (path === undefined) throw new Error(`${contract.id}: no module found for its schema`);
  return fieldNotes(readFileSync(join(import.meta.dirname, `${path}.ts`), 'utf8'));
}

/**
 * The contract as it is published: what the schema says, under its title, each field with the
 * note its declaration carries in the source (`data/contractNotes.ts`); the header's fields, at
 * the file's top, with the header's.
 */
function published(contract: Contract): string {
  const { $schema, ...shape } = toJsonSchema(contract.schema, {
    errorMode: 'ignore',
    typeMode: 'input',
  });
  const whole = { $schema, title: contract.title, description: contract.description, ...shape };
  // A file not yet on the header (#1318) may keep something else under `sources`: only a list
  // of ids takes the header's note.
  const sources = (shape.properties as Record<string, { items?: { type?: string } }> | undefined)?.[
    'sources'
  ];
  const header = new Map(HEADER_NOTES);
  if (sources?.items?.type !== 'string') header.delete('sources');
  const noted = describeFields(describeFields(whole, notesOf(contract)), header, false);
  return `${JSON.stringify(noted, null, 2)}\n`;
}

const BY_ID = new Map<string, Contract>();

/** The version a contract's files carry: their own, or the one of the contract they go by. */
function versionNow(contract: Contract): number | undefined {
  const own = versionOf(JSON.parse(published(contract)));
  if (own !== undefined || contract.versionedBy === undefined) return own;
  const by = BY_ID.get(contract.versionedBy);
  return by === undefined ? undefined : versionNow(by);
}

function recordedOf(contract: Contract): Recorded | undefined {
  const path = join(SHAPES, `${contract.id}.json`);
  return existsSync(path) ? (JSON.parse(readFileSync(path, 'utf8')) as Recorded) : undefined;
}

function addressOf(contract: Contract): string {
  return join(PUBLISHED, `${contract.id}.schema.json`);
}

/** Each describing file the site serves, by its path under `data/`. */
const described = servedCatalogue(ROOT).datasets.flatMap((dataset) =>
  dataset.parts.map((part) =>
    dataset.path.endsWith('/') ? `${dataset.id}/${part.file}` : part.file,
  ),
);

for (const contract of CONTRACTS) BY_ID.set(contract.id, contract);

const held = CONTRACTS.flatMap((contract) =>
  contract.files.map((file) => [file, contract] as const),
);

describe('the contracts of the served data', () => {
  it.each(CONTRACTS)('$id is published as its schema states it', (contract) => {
    if (UPDATE) {
      mkdirSync(PUBLISHED, { recursive: true });
      writeFileSync(addressOf(contract), published(contract));
    }
    expect(existsSync(addressOf(contract)), 'run with UPDATE_CONTRACTS=1 to publish it').toBe(true);
    expect(readFileSync(addressOf(contract), 'utf8')).toBe(published(contract));
  });

  // What the pipeline's tests and the catalogue read: which contract holds which file.
  it('publishes the list of them, each with the files it holds', () => {
    const list = {
      schemaVersion: 1,
      about:
        'The contracts of the data this site serves: each a JSON Schema beside this file, ' +
        'with the files under data/ that it holds. Written from the app’s own schemas. ' +
        'Each change of shape is a line in changes.json; a breaking one raises schemaVersion.',
      changes: 'changes.json',
      contracts: [...CONTRACTS]
        .sort((a, b) => (a.id < b.id ? -1 : 1))
        .map(({ id, title, files, pattern }) => ({
          id,
          title,
          schema: `${id}.schema.json`,
          ...(pattern === undefined ? { files } : { pattern, sample: files }),
        })),
    };
    const text = `${JSON.stringify(list, null, 2)}\n`;
    if (UPDATE) writeFileSync(join(PUBLISHED, 'index.json'), text);
    expect(readFileSync(join(PUBLISHED, 'index.json'), 'utf8')).toBe(text);
  });

  // A row kept as an array for size names each of its columns, on its schema (`util/column.ts`),
  // so a reader outside the app knows what each position holds (#1319). A list of names itself
  // (every column a fixed text) needs none.
  it.each(CONTRACTS)('$id names every column of every positional row', (contract) => {
    const unnamed: string[] = [];
    const walk = (node: unknown, where: string): void => {
      if (Array.isArray(node)) {
        node.forEach((item: unknown) => {
          walk(item, where);
        });
        return;
      }
      if (typeof node !== 'object' || node === null) return;
      const record = node as Readonly<Record<string, unknown>>;
      const items = record['items'];
      if (Array.isArray(items)) {
        const names = items.every(
          (item: unknown) => typeof item === 'object' && item !== null && 'const' in item,
        );
        items.forEach((item: unknown, index) => {
          const titled = typeof item === 'object' && item !== null && 'title' in item;
          if (!names && !titled) unnamed.push(`${where}[${String(index)}]`);
        });
      }
      for (const [key, value] of Object.entries(record)) walk(value, `${where}/${key}`);
    };
    walk(JSON.parse(published(contract)), '');
    expect(unnamed).toEqual([]);
  });

  // A number stored × a scale says what it is multiplied by, so a reader can undo it (#1319).
  it.each(CONTRACTS)('$id says what each scale multiplies', (contract) => {
    const silent: string[] = [];
    const walk = (node: unknown, where: string): void => {
      if (typeof node !== 'object' || node === null) return;
      const record = node as Readonly<Record<string, unknown>>;
      const fields = record['properties'];
      if (typeof fields === 'object' && fields !== null && 'scale' in fields) {
        const scale: unknown = (fields as Readonly<Record<string, unknown>>)['scale'];
        if (typeof scale !== 'object' || scale === null || !('description' in scale)) {
          silent.push(`${where}/scale`);
        }
      }
      for (const [key, value] of Object.entries(record)) walk(value, `${where}/${key}`);
    };
    walk(JSON.parse(published(contract)), '');
    expect(silent).toEqual([]);
  });

  it('publishes nothing but them', () => {
    const names = [
      'index.json',
      'changes.json',
      ...CONTRACTS.map((contract) => `${contract.id}.schema.json`),
    ];
    expect(readdirSync(PUBLISHED).sort()).toEqual([...names].sort());
  });

  it.each(held)('%s keeps its contract', (file, contract) => {
    const read: unknown = JSON.parse(readFileSync(join(ROOT, 'public', 'data', file), 'utf8'));
    expect(v.safeParse(contract.schema, read).issues).toBeUndefined();
  });

  it('holds each file to one contract', () => {
    const files = held.map(([file]) => file);
    expect(new Set(files).size).toBe(files.length);
  });

  it('lists exactly the files still without one', () => {
    const contracted = new Set(held.map(([file]) => file));
    const without = described.filter((file) => !contracted.has(file));
    expect(without.sort()).toEqual([...contractless].sort());
  });
});

// The rule for a change of shape (#1367, `docs/data-contracts.md`): additive changes keep
// schemaVersion, breaking ones raise it, and either is a line in `public/schemas/changes.json`.
describe('how the contracts change', () => {
  it('gives every contract a version: its own, or that of the index it goes by', () => {
    const without = CONTRACTS.filter((contract) => versionNow(contract) === undefined);
    expect(without.map((contract) => contract.id)).toEqual([]);
  });

  it('keeps a changelog of contracts that exist, in date order, each one’s versions rising', () => {
    const ids = new Set(CONTRACTS.map((contract) => contract.id));
    const dates = CHANGES.changes.map((line) => line.date);
    expect(CHANGES.changes.filter((line) => !ids.has(line.contract))).toEqual([]);
    expect(dates).toEqual([...dates].sort());
    for (const contract of CONTRACTS) {
      const versions = CHANGES.changes
        .filter((line) => line.contract === contract.id)
        .map((line) => line.version);
      expect(versions, contract.id).toEqual([...versions].sort((a, b) => a - b));
      if (versions.length > 0) expect(versions.at(-1), contract.id).toBe(versionNow(contract));
    }
  });

  it('records no shape for a contract that is gone', () => {
    const names = CONTRACTS.map((contract) => `${contract.id}.json`);
    if (UPDATE) mkdirSync(SHAPES, { recursive: true });
    expect(readdirSync(SHAPES).sort()).toEqual([...names].sort());
  });

  it.each(CONTRACTS)('$id changes shape only with a line in the changelog', (contract) => {
    const version = versionNow(contract) ?? 0;
    const shape = shapeOf(JSON.parse(published(contract)));
    const lines = CHANGES.changes.filter((line) => line.contract === contract.id);
    const last = recordedOf(contract);
    if (last !== undefined) {
      const changed = JSON.stringify(last.shape) !== JSON.stringify(shape);
      const added = lines.slice(last.lines);
      const found = breaks(last.shape, shape);
      if (changed || last.version !== version) {
        expect(
          added.length,
          `${contract.id} changed: add a line to public/schemas/changes.json saying what changed` +
            (found.length > 0
              ? `; it is breaking, so its schemaVersion rises: ${found.join('; ')}`
              : '; it only adds or narrows, so it is additive'),
        ).toBeGreaterThan(0);
      }
      const newest = added.at(-1);
      if (newest !== undefined) {
        expect(newest.kind, `${contract.id} breaks readers: ${found.join('; ')}`).toBe(
          found.length > 0 ? 'breaking' : newest.kind,
        );
        if (newest.kind === 'breaking') {
          expect(version, `${contract.id}: a breaking change raises schemaVersion`).toBeGreaterThan(
            last.version,
          );
        } else {
          expect(version, `${contract.id}: an additive change keeps schemaVersion`).toBe(
            last.version,
          );
        }
      }
    }
    const now: Recorded = { version, lines: lines.length, shape };
    const path = join(SHAPES, `${contract.id}.json`);
    if (UPDATE) writeFileSync(path, `${JSON.stringify(now, null, 2)}\n`);
    expect(recordedOf(contract), 'run with UPDATE_CONTRACTS=1 to record its shape').toEqual(now);
  });
});
