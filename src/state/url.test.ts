import { GROWTH_MODELS } from '../deepTime/growth';
import { EARLY_STAGE_IDS } from '../deepTime/beforeLight';
import { COOLING_MODELS } from '../deepTime/cooling';
import { THEIA_MODELS } from '../deepTime/theia';
import { HUMAN_SPECIES } from '../data/humanClaims';
import { METHOD_IDS } from '../sources/datingMethods';
import { WHY_VIEWS } from '../sources/registry';
import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { LINEAGE_GROUPS } from '../data/lineages';
import { HALO_CURVES } from '../data/haloCurves';
import { CARBON_MEASURES } from '../data/carbonMeasures';
import { GROUNDWATER_VIEWS } from '../data/groundwaterViews';
import { ACIDITY_MAPS } from '../data/acidityMaps';
import { FARMLAND_VIEWS } from '../data/farmlandViews';
import { FOREST_VIEWS } from '../data/forestLossViews';
import { HAZE_VIEWS } from '../data/hazeViews';
import { LAND_WATER_VIEWS } from '../data/landWaterViews';
import { NUTRIENTS } from '../data/nutrients';
import { RAIN_MAPS } from '../data/rainMaps';
import { METALS } from '../data/metals';
import { SEA_ICE_MODELS } from '../data/seaIce';
import { COAST_SOURCES } from '../deepTime/coastline';
import { TEMPERATURE_MODELS, TEMPERATURE_SHOWS } from '../deepTime/temperatureModels';
import { IMPACT_MODELS, LAND_MODELS, SNOWBALL_MODELS, WATER_MODELS } from '../deepTime/sketch';

import { calendarDateOf, daysInMonth, type Calendar } from '../time/julianDay';
import { SKY_CULTURES } from '../data/skyCultures';
import { SUN_LAYERS } from '../data/sunImages';
import { YEAR_CALENDARS } from '../time/calendars';
import { INTERIOR_VIEWS } from './slices/sheets';
import { WIND_IDS } from '../data/galaxyWinds';
import { MOON_STANDS, WAVE_CHAPTERS } from './slices/display';
import { CLIMATE_TOPICS } from './slices/climate';
import { COLOUR_BYS, GALAXY_TOPICS, STAR_KINDS } from './slices/galaxy';
import { FUEL_SIDES, METAL_LIGHTS, METALS_AS } from './slices/extraction';
import { astronomicalYear } from '../time/year';
import { LAST_YEAR } from '../time/present';
import { parseViewState, serializeViewState } from './url';
import {
  PLANET_LIGHTS,
  DEFAULT_CAMERA,
  DEFAULT_LAYERS,
  DISPERSAL_SCENARIOS,
  DEFAULT_LOOK,
  BORDER_SOURCES,
  BOUNDARY_CHAPTERS,
  CRATERS_SHAPES,
  DEEP_SCALES,
  FIGURES,
  BODIES,
  LAYERS,
  VIEWPOINTS,
  defaultCalendarFor,
  defaultViewState,
  momentFromDate,
  momentJulianDay,
  withEclipse,
  type Layer,
  type ViewState,
} from './viewState';

const NOW = new Date(Date.UTC(2026, 9, 31, 18, 45, 30));
/** Where a plain visit opens the Years bar (#1440). */
const INDUSTRIAL = { first: 1750, last: LAST_YEAR };

const BABYLON_ECLIPSE =
  'v=1&mode=globe&t=-0620-04-22T07:20Z&cal=julian&loc=32.5422,44.4209' +
  '&cam=30.0000,40.0000,3.00&view=moon-from-earth&layers=eclipses&sel=lunar:-0620-04-22';

const date = (year: number, month: number, day: number, calendar: Calendar) =>
  calendarDateOf(astronomicalYear(year), month, day, calendar);

describe('parseViewState', () => {
  it('round-trips a light followed on its way to us, with the age it is at (#1950)', () => {
    const { state, warnings } = parseViewState(
      'ma=70&cam=1,2,5&cosmos=jades-gs-z14-0&ageGyr=0.29&cosmicScale=comoving',
      NOW,
    );
    expect(warnings).toEqual([]);
    // Followed from afar, so the Earth's deep time is left.
    expect(state).toMatchObject({
      ma: null,
      camera: { distance: 5 },
      cosmos: 'jades-gs-z14-0',
      ageGyr: 0.29,
      cosmicScale: 'comoving',
    });
    expect(parseViewState(serializeViewState(state), NOW).state).toEqual(state);
    // As we observe them, on the past light cone (#1953), with or without a light followed.
    expect(parseViewState('ageGyr=3&galaxies=observed', NOW).state).toMatchObject({
      ageGyr: 3,
      galaxies: 'observed',
    });
    expect(serializeViewState({ ...state, galaxies: 'observed' })).toContain('galaxies=observed');
    expect(serializeViewState(state)).not.toContain('galaxies');
    // A stage before the oldest light (#1954); an unknown one is dropped.
    expect(parseViewState('ageGyr=0.000372&epoch=nuclei', NOW).state.epoch).toBe('nuclei');
    expect(parseViewState('epoch=steady-state', NOW).state.epoch).toBeNull();
    // Without a light followed the age stays, for the universe's clock (#1950); the scale does not.
    expect(parseViewState('cosmos=../&ageGyr=1&cosmicScale=comoving', NOW).state).toMatchObject({
      cosmos: null,
      ageGyr: 1,
      cosmicScale: 'physical',
    });
    for (const ageGyr of [0.000371793928, 13.785923922115]) {
      expect(parseViewState(serializeViewState({ ...state, ageGyr }), NOW).state.ageGyr).toBe(
        ageGyr,
      );
    }
    for (const age of ['NaN', '-1', '15', '0x1']) {
      const link = parseViewState('cosmos=jades-gs-z14-0&ageGyr=' + age, NOW);
      expect(link.state.ageGyr).toBeNull();
      expect(link.warnings[0]).toContain('ageGyr');
    }
  });

  it.each(['desi', 'desi-4-2-39627826472157338', 'galaxy-andromeda', 'jades-gs-z14-0', 'cmb'])(
    'opens %s on the freely orbiting globe even from an old survey link in deep time',
    (cosmos) => {
      const { state, warnings } = parseViewState(
        'ma=70&mode=sky&projection=map&focus=moon&view=moon-from-earth&site=alma' +
          '&centre=sgra&constellation=Ori&cam=20,-10,3.3e19&cosmos=' +
          cosmos,
        NOW,
      );
      expect(warnings).toEqual([]);
      expect(state).toMatchObject({
        cosmos,
        ma: null,
        mode: 'globe',
        projection: 'globe',
        focus: 'earth',
        view: 'free',
        on: null,
        centre: null,
        constellation: null,
        camera: { target: { latitude: 20, longitude: -10 }, distance: 3.3e19 },
      });
      expect(parseViewState(serializeViewState(state), NOW).state).toEqual(state);
    },
  );

  it('leaves the flare clock behind when a zoom reaches the whole Galaxy', () => {
    const wide = parseViewState('galactic=flare&flare=720&cam=20,-10,2.3e14', NOW).state;
    expect(wide).toMatchObject({ galactic: null, flare: null });
    expect(parseViewState(serializeViewState(wide), NOW).state).toEqual(wide);
  });

  it('keeps the arm in close-up links and releases it in wide views', () => {
    const link = 'galactic=outer&cam=20,-10,';
    expect(parseViewState(link + '1e14', NOW).state.galactic).toBe('outer');
    expect(parseViewState(link + '3.6e14', NOW).state.galactic).toBeNull();
  });

  it.each(['sgra', 'eht'])(
    'releases %s in saved views of the whole Galaxy and beyond',
    (centre) => {
      const link = 'centre=' + centre + '&cam=20,-10,';
      expect(parseViewState(link + '1.17e8', NOW).state.centre).toBe(centre);
      for (const distance of ['3.6e14', '2.6e20']) {
        const { state } = parseViewState(link + distance, NOW);
        expect(state.centre).toBeNull();
        expect(state.camera.distance).toBe(Number(distance));
      }
    },
  );

  it('Given a close-up of a body beyond the Galaxy, Then it selects it on the orbiting globe, and the link keeps it (#2036)', () => {
    const { state, warnings } = parseViewState(
      'ma=70&mode=sky&focus=moon&centre=sgra&cosmos=3c-273&cam=10,20,4e17&close=famous:stephans-quintet',
      NOW,
    );
    expect(warnings).toEqual([]);
    expect(state).toMatchObject({
      close: { kind: 'famous', id: 'stephans-quintet' },
      cosmos: 'famous-stephans-quintet',
      mode: 'globe',
      focus: 'earth',
      centre: null,
      ma: null,
      camera: { target: { latitude: 10, longitude: 20 }, distance: 4e17 },
    });
    expect(serializeViewState(state)).toContain('close=famous:stephans-quintet');
    expect(parseViewState(serializeViewState(state), NOW).state).toEqual(state);
    expect(parseViewState('close=galaxy:m31', NOW).state).toMatchObject({
      close: { kind: 'galaxy', id: 'm31' },
      cosmos: 'galaxy-m31',
    });
    for (const raw of ['star:vega', 'famous:', 'galaxy:../x', 'm31']) {
      const link = parseViewState('close=' + raw, NOW);
      expect(link.state.close).toBeNull();
      expect(link.warnings[0]).toContain('close');
    }
  });

  it('uses defaults for an empty query', () => {
    const { state, warnings } = parseViewState('', NOW);
    expect(state).toEqual({ ...defaultViewState(NOW), yearsWindow: INDUSTRIAL });
    expect(state.time).toEqual({
      date: date(2026, 10, 31, 'gregorian'),
      minuteOfDay: 18 * 60 + 45,
    });
    expect(warnings).toEqual([]);
  });

  it('reads a full link', () => {
    const { state, warnings } = parseViewState(`?${BABYLON_ECLIPSE}`, NOW);
    expect(warnings).toEqual([]);
    expect(state).toEqual({
      mode: 'globe',
      projection: 'globe',
      time: { date: date(-620, 4, 22, 'julian'), minuteOfDay: 7 * 60 + 20 },
      location: { latitude: 32.5422, longitude: 44.4209 },
      camera: { target: { latitude: 30, longitude: 40 }, distance: 3 },
      view: 'moon-from-earth',
      focus: 'earth',
      layers: new Set(['eclipses']),
      selection: { kind: 'lunar', date: date(-620, 4, 22, 'julian') },
      look: DEFAULT_LOOK,
      climate: {
        level: 2,
        variable: 'temperature',
        agreement: true,
        page: 'timeline',
        scenario: 'SSP2-4.5',
        compare: null,
      },
      warmingMap: 'temperature',
      climateTopic: 'here',
      planStep: null,
      halo: 'co2',
      fuel: 'burned',
      metal: 'copper',
      metalLights: 'countries',
      metalsAs: 'globe',
      carbonBy: 'emitted',
      energyChapter: null,
      energyView: 'countries',
      energyBy: 'person',
      energyArea: null,
      energyPeer: null,
      energyDisplay: 'auto',
      energyBasis: 'all',
      rainMap: 'gpcc-1951',
      nutrient: 'nitrogen',
      groundwater: 'trend',
      acidity: 'change',
      landWater: 'trend',
      haze: 'average',
      forest: 'lost',
      farmland: 'both',
      figures: 'famous',
      years: 'western',
      sunLayer: 'visible',
      planetLight: 'look',
      culture: 'modern',
      orbits: 'zoom',
      mission: null,
      on: null,
      wave: null,
      waveChapter: 'source',
      explore: null,
      stand: 'orbit',
      dated: null,
      constellation: null,
      exo: null,
      cosmos: null,
      ageGyr: null,
      cosmicScale: 'physical',
      galaxies: 'formed',
      epoch: null,
      galactic: null,
      hole: null,
      topic: null,
      colourBy: 'light',
      lit: null,
      centre: null,
      close: null,
      borders: 'cliopatria',
      seenIn: null,
      investigation: null,
      yearsWindow: null,
      ma: null,
      deepScale: 'all',
      deepWindow: null,
      coast: 'bintanja-2008',
      dispersal: 'off',
      story: 'off',
      humanSpecies: 'all',
      seaIce: 'mpi-esm1-2-lr',
      temperatureModel: 'krapp',
      temperatureShow: 'change',
      warmPast: null,
      warmSea: 'off',
      impact: 'early',
      growth: 'slow',
      theia: 'canonical',
      cooling: 'steam',
      land: 'dhuime',
      snowball: 'hard',
      water: 'delivered',
      finds: null,
      life: null,
      why: null,
      craters: null,
      cratersIn: 'map',
      comparison: null,
      lineages: null,
      interior: null,
      outflow: null,
      flare: null,
      boundaries: null,
      list: null,
    } satisfies ViewState);
  });

  it('writes links back in canonical form', () => {
    const { state } = parseViewState(BABYLON_ECLIPSE, NOW);
    expect(serializeViewState(state)).toBe(BABYLON_ECLIPSE);
  });

  it.each([
    ['-0620-04-22', 'julian'],
    ['1582-10-04', 'julian'],
    ['1582-10-15', 'gregorian'],
    ['2025-03-14', 'gregorian'],
  ])('reads t=%s in the %s calendar when cal is missing', (day, calendar) => {
    expect(parseViewState(`t=${day}`, NOW).state.time.date.calendar).toBe(calendar);
  });

  it('honours an explicit calendar', () => {
    const { state } = parseViewState('t=1000-01-01T12:00Z&cal=gregorian', NOW);
    expect(state.time.date).toEqual(date(1000, 1, 1, 'gregorian'));
  });

  it('accepts a date without a time as midnight, and short years', () => {
    const { state } = parseViewState('t=-620-04-22', NOW);
    expect(state.time).toEqual({ date: date(-620, 4, 22, 'julian'), minuteOfDay: 0 });
  });

  it('wraps longitudes into -180..180', () => {
    expect(parseViewState('loc=10,190', NOW).state.location).toEqual({
      latitude: 10,
      longitude: -170,
    });
    expect(parseViewState('loc=10,-180', NOW).state.location?.longitude).toBe(180);
  });

  it('frames the south polar jets on Enceladus unless the link gives a camera', () => {
    const { camera } = parseViewState('focus=enceladus', NOW).state;
    expect(camera.target.latitude).toBeLessThan(0);
    expect(camera.distance).toBeGreaterThan(DEFAULT_CAMERA.distance);
    expect(parseViewState('focus=enceladus&cam=25,15,3', NOW).state.camera).toEqual({
      target: { latitude: 25, longitude: 15 },
      distance: 3,
    });
  });

  it('writes a camera at a pole with longitude 0, whatever a camera a hair off it reports (#373)', () => {
    const { state } = parseViewState('?t=2025-01-10T12:00&focus=titan&cam=90,0,3', NOW);
    const offPole = { latitude: 89.999_99, longitude: -21.9531 };
    const north = serializeViewState({ ...state, camera: { ...state.camera, target: offPole } });
    expect(north).toContain('cam=90.0000,0.0000,3.00');
    const south = { latitude: -89.999_99, longitude: 140 };
    expect(serializeViewState({ ...state, camera: { ...state.camera, target: south } })).toContain(
      'cam=-90.0000,0.0000,3.00',
    );
    // Near a pole, but not on it as written, the longitude still means something.
    const near = { latitude: 89.9, longitude: -21.9531 };
    expect(serializeViewState({ ...state, camera: { ...state.camera, target: near } })).toContain(
      'cam=89.9000,-21.9531,3.00',
    );
  });

  it('reads where Earthrise is seen from, and leaves lunar orbit out of links (#1465)', () => {
    const { state, warnings } = parseViewState('view=earthrise&focus=moon&stand=smythii', NOW);
    expect(warnings).toEqual([]);
    expect(state.stand).toBe('smythii');
    expect(serializeViewState(state)).toContain('&stand=smythii');
    expect(serializeViewState({ ...state, stand: 'orbit' })).not.toContain('stand=');
    expect(parseViewState('stand=tycho', NOW).warnings[0]).toContain('stand');
  });

  it('reads and writes the one dating method whose records alone show (#1485)', () => {
    const { state } = parseViewState('dated=u-th', NOW);
    expect(state.dated).toBe('u-th');
    expect(serializeViewState(state)).toContain('dated=u-th');
    expect(serializeViewState({ ...state, dated: null })).not.toContain('dated=');
    expect(parseViewState('dated=astrology', NOW).warnings[0]).toContain('dated');
  });

  it('reads and writes the figure shown in 3D among its stars, with its culture', () => {
    const { state } = parseViewState('constellation=001&culture=chinese', NOW);
    expect(state.constellation).toBe('001');
    const indian = serializeViewState({ ...state, culture: 'indian', constellation: 'R̥kṣa' });
    expect(parseViewState(indian, NOW).state.constellation).toBe('R̥kṣa');
    expect(state.culture).toBe('chinese');
    expect(serializeViewState(state)).toContain('constellation=001');
    expect(serializeViewState({ ...state, constellation: null })).not.toContain('constellation=');
    expect(parseViewState('constellation=a%20b', NOW).warnings[0]).toContain('constellation');
    expect(parseViewState('centre=SgrA', NOW).state.centre).toBe('sgra');
    expect(serializeViewState(parseViewState('centre=sgra', NOW).state)).toContain('centre=sgra');
    expect(parseViewState('centre=EHT', NOW).state.centre).toBe('eht');
    expect(parseViewState('exo=0~unknown', NOW).warnings[0]).toContain('exo');
    expect(parseViewState('centre=m87', NOW).warnings[0]).toContain('centre');
  });

  it('leaves the free view out of links, so older links read the same', () => {
    const { state } = parseViewState('', NOW);
    expect(state.view).toBe('free');
    expect(serializeViewState(state)).not.toContain('view=');
  });

  it('reads a camera centred on the Moon, and leaves Earth focus out of links', () => {
    const { state } = parseViewState('focus=moon&cam=10,-20,4', NOW);
    expect(state.focus).toBe('moon');
    expect(serializeViewState(state)).toContain('&focus=moon');
    expect(serializeViewState(parseViewState('', NOW).state)).not.toContain('focus=');
  });

  it.each([3.6e14, 1.6e16, 3.3e17, 3.3e19, 3.6e19, 2.6e20])(
    'round trips a camera %d radii out',
    (distance) => {
      const { state } = parseViewState(`cam=30,31,${String(distance)}`, NOW);
      const restored = parseViewState(serializeViewState(state), NOW);
      expect(restored.warnings).toEqual([]);
      expect(restored.state.camera.distance).toBe(distance);
    },
  );

  it('reads a camera 50 km above Earth, to a thousandth of its radius near the ground', () => {
    const { state, warnings } = parseViewState('cam=30,31,1.008', NOW);
    expect(warnings).toEqual([]);
    expect(state.camera.distance).toBe(1.008);
    expect(serializeViewState(state)).toContain('cam=30.0000,31.0000,1.008');
    // Farther out, two decimals as before.
    expect(serializeViewState(parseViewState('cam=30,31,1.5', NOW).state)).toContain(',1.50');
    expect(parseViewState('cam=0,0,1.005', NOW).warnings).toHaveLength(1);
  });

  it('reads whose temperature maps colour the globe, writing it only when not the default', () => {
    expect(parseViewState('temp=cesm', NOW).state.temperatureModel).toBe('cesm');
    expect(parseViewState('tshow=actual', NOW).state.temperatureShow).toBe('actual');
    expect(parseViewState('tshow=nowhere', NOW).state.temperatureShow).toBe('change');
    expect(parseViewState('warm=mpwp:cesm2', NOW).state.warmPast).toBe('mpwp:cesm2');
    expect(parseViewState('warm=eocene:cesm2', NOW).state.warmPast).toBeNull();
    const sketch = parseViewState(
      'impact=young&land=flooded&snowball=slush&water=delivered',
      NOW,
    ).state;
    expect([sketch.impact, sketch.land, sketch.snowball, sketch.water]).toEqual([
      'young',
      'flooded',
      'slush',
      'delivered',
    ]);
  });

  it.each(['all', 'ott770315'])('ignores retired tree=%s while keeping the fossil view', (tree) => {
    const { state, warnings } = parseViewState(`ma=70&lineages=dinosaurs:38613&tree=${tree}`, NOW);
    expect(warnings).toEqual([]);
    expect(state.ma).toBe(70);
    expect(state.lineages).toEqual({ group: 'dinosaurs', pick: 38613 });
    expect(new URLSearchParams(serializeViewState(state)).has('tree')).toBe(false);
  });

  it('opens the impacts’ paths from the link, all or one crater, and ignores a bad one', () => {
    expect(parseViewState('craters=all', NOW).state.craters).toBe('all');
    expect(parseViewState('craters=12', NOW).state.craters).toEqual({ id: 12 });
    expect(parseViewState('craters=26&cratersin=box', NOW).state.cratersIn).toBe('box');
    expect(parseViewState('craters=26', NOW).state.cratersIn).toBe('map');
    expect(parseViewState('boundaries=pressure', NOW).state.boundaries).toBe('pressure');
    expect(parseViewState('boundaries=holocene', NOW).state.boundaries).toBe('holocene');
    expect(parseViewState('boundaries=nowhere', NOW).state.boundaries).toBeNull();
    expect(parseViewState('list=telescopes', NOW).state.list).toBe('telescopes');
    expect(parseViewState('list=nowhere', NOW).state.list).toBeNull();
    expect(parseViewState('lineages=dinosaurs', NOW).state.lineages).toEqual({
      group: 'dinosaurs',
      pick: null,
    });
    expect(parseViewState('lineages=mammals:41020', NOW).state.lineages).toEqual({
      group: 'mammals',
      pick: 41020,
    });
    for (const wrong of [
      'birds',
      'dinosaurs:rex',
      'dinosaurs:1:2',
      'dinosaurs@',
      'dinosaurs@-2',
      'dinosaurs@541',
      'dinosaurs@2@3',
      'dinosaurs@1~0',
      'dinosaurs:4@1~2~3',
    ]) {
      const read = parseViewState(`lineages=${wrong}`, NOW);
      expect(read.state.lineages).toBeNull();
      expect(read.warnings).toHaveLength(1);
    }
    const globeTree = parseViewState('lineages=globe:3d:mammals:40675@10~0', NOW).state;
    expect(globeTree.lineages).toEqual({
      depth: true,
      globe: true,
      group: 'mammals',
      pick: 40675,
      at: 10,
      site: 0,
    });
    expect(parseViewState(serializeViewState(globeTree), NOW).state.lineages).toEqual(
      globeTree.lineages,
    );
    const depth = parseViewState('lineages=3d:dinosaurs:38613@70.5~0', NOW).state;
    expect(depth.lineages).toEqual({
      depth: true,
      group: 'dinosaurs',
      pick: 38613,
      at: 70.5,
      site: 0,
    });
    expect(parseViewState(serializeViewState(depth), NOW).state.lineages).toEqual(depth.lineages);
    const moment = parseViewState('lineages=dinosaurs:38613@70.5~0', NOW).state;
    expect(moment.lineages).toEqual({ group: 'dinosaurs', pick: 38613, at: 70.5, site: 0 });
    expect(parseViewState(serializeViewState(moment), NOW).state.lineages).toEqual(moment.lineages);
    expect(parseViewState('lineages=mammals@0', NOW).state.lineages).toEqual({
      group: 'mammals',
      pick: null,
      at: 0,
    });
    const globe = parseViewState('ma=70.5&finds=dinosaurs:38613~0', NOW).state;
    expect(globe.finds).toEqual({ group: 'dinosaurs', pbdb: 38613, site: 0 });
    expect(parseViewState(serializeViewState(globe), NOW).state.finds).toEqual(globe.finds);
    const bad = parseViewState('craters=chicxulub', NOW);
    expect(bad.state.craters).toBeNull();
    expect(bad.warnings.join(' ')).toMatch(/craters/);
  });

  it('opens a why from the link, and ignores one it does not know', () => {
    expect(parseViewState('why=ways', NOW).state.why).toBe('ways');
    expect(parseViewState('why=all', NOW).state.why).toBe('all');
    const unknown = parseViewState('why=nonsense', NOW);
    expect(unknown.state.why).toBeNull();
    expect(unknown.warnings.join(' ')).toMatch(/why/);
    expect(parseViewState('land=moon', NOW).warnings).toHaveLength(1);
    expect(serializeViewState(parseViewState('temp=cesm', NOW).state)).toContain('&temp=cesm');
    expect(serializeViewState(parseViewState('', NOW).state)).not.toContain('temp=');
  });

  it('reads which model’s ice-age sea ice to show, writing it only when not the default', () => {
    expect(parseViewState('seaice=miroc-es2l', NOW).state.seaIce).toBe('miroc-es2l');
    expect(serializeViewState(parseViewState('seaice=miroc-es2l', NOW).state)).toContain(
      'seaice=miroc-es2l',
    );
    expect(serializeViewState(parseViewState('', NOW).state)).not.toContain('seaice');
  });

  it('reads one Homo species to show with Humans, writing it only when one is picked (#1047)', () => {
    expect(parseViewState('species=neanderthal', NOW).state.humanSpecies).toBe('neanderthal');
    expect(parseViewState('species=dna', NOW).state.humanSpecies).toBe('dna');
    expect(serializeViewState(parseViewState('species=erectus', NOW).state)).toContain(
      'species=erectus',
    );
    expect(serializeViewState(parseViewState('', NOW).state)).not.toContain('species');
    expect(parseViewState('species=martian', NOW).warnings[0]).toMatch(
      /^Ignored species="martian"/,
    );
  });

  it('reads a story to play on opening, writing it only while one is asked for (#177)', () => {
    expect(parseViewState('story=humans', NOW).state.story).toBe('humans');
    expect(serializeViewState(parseViewState('story=humans', NOW).state)).toContain('story=humans');
    expect(serializeViewState(parseViewState('', NOW).state)).not.toContain('story');
    expect(parseViewState('story=dinosaurs', NOW).warnings).toEqual([
      'Ignored story="dinosaurs": unknown story; expected one of off, humans',
    ]);
  });

  it('reads which dispersal scenario is shaded, writing it only when one is', () => {
    expect(parseViewState('dispersal=b', NOW).state.dispersal).toBe('b');
    expect(serializeViewState(parseViewState('dispersal=a', NOW).state)).toContain('&dispersal=a');
    expect(serializeViewState(parseViewState('', NOW).state)).not.toContain('dispersal');
    expect(parseViewState('dispersal=z', NOW).warnings).toEqual([
      'Ignored dispersal="z": unknown dispersal; expected one of off, a, b',
    ]);
  });

  it('reads whose sea level the coastlines follow, writing it only when not the default', () => {
    expect(parseViewState('coast=spratt-2016', NOW).state.coast).toBe('spratt-2016');
    expect(serializeViewState(parseViewState('coast=spratt-2016', NOW).state)).toContain(
      '&coast=spratt-2016',
    );
    expect(serializeViewState(parseViewState('', NOW).state)).not.toContain('coast=');
    expect(parseViewState('coast=haq', NOW).warnings).toEqual([
      'Ignored coast="haq": unknown coast; expected one of bintanja-2008, spratt-2016',
    ]);
  });

  it('reads the ice-age scale, writing it only when it is not the whole span', () => {
    expect(parseViewState('ma=0.021&scale=ice', NOW).state.deepScale).toBe('ice');
    // A part of the span (#1074): kept to a thousand years, the oldest first, else ignored.
    expect(parseViewState('ma=100&dw=124,76', NOW).state.deepWindow).toEqual({
      oldest: 124,
      youngest: 76,
    });
    expect(parseViewState('ma=100&dw=76,124', NOW).state.deepWindow).toBeNull();
    expect(parseViewState('ma=100&dw=124', NOW).state.deepWindow).toBeNull();
    expect(serializeViewState(parseViewState('ma=0.021&scale=ice', NOW).state)).toContain(
      '&scale=ice',
    );
    expect(serializeViewState(parseViewState('ma=250', NOW).state)).not.toContain('scale=');
  });

  it('reads deep time in millions of years, to a thousand years, writing it only when set', () => {
    expect(serializeViewState(parseViewState('ma=0.0214', NOW).state)).toContain('&ma=0.021');
    const { state } = parseViewState('ma=252.4567', NOW);
    expect(state.ma).toBe(252.457);
    expect(serializeViewState(state)).toContain('&ma=252.457');
    expect(serializeViewState(parseViewState('ma=0', NOW).state)).toContain('&ma=0');
    expect(serializeViewState(parseViewState('', NOW).state)).not.toContain('ma=');
  });

  it('reads which state’s eclipses to pick out, writing it only when there is one', () => {
    const { state } = parseViewState('seen=Neo-Babylonian+Empire', NOW);
    expect(state.seenIn).toBe('Neo-Babylonian Empire');
    expect(serializeViewState(state)).toContain('&seen=Neo-Babylonian+Empire');
    expect(serializeViewState(parseViewState('', NOW).state)).not.toContain('seen=');
  });

  it('reads the years the bar shows, writing them only when not the whole track (#749)', () => {
    const { state } = parseViewState('yw=1854,2026', NOW);
    expect(state.yearsWindow).toEqual({ first: 1854, last: 2026 });
    expect(serializeViewState(state)).toContain('&yw=1854,2026');
    expect(serializeViewState(parseViewState('t=1969-07-20T20:17Z', NOW).state)).not.toContain(
      'yw=',
    );
    for (const bad of ['2026,1854', '1854', '1854,2026,1', 'a,b', '1854.5,2026']) {
      const read = parseViewState(`yw=${bad}`, NOW);
      expect(read.state.yearsWindow).toBeNull();
      expect(read.warnings[0]).toContain('expected two whole years');
    }
  });

  it('Given a plain visit (#1440), Then the Years bar opens on the industrial era; a link with a moment keeps its own', () => {
    const plain = parseViewState('layers=enso', NOW).state;
    expect(plain.yearsWindow).toEqual(INDUSTRIAL);
    expect(serializeViewState(plain)).toContain(`&yw=1750,${String(LAST_YEAR)}`);
    // Written out, it reads back the same, and the Holocene stays whole once a moment is named.
    expect(parseViewState(serializeViewState(plain), NOW).state.yearsWindow).toEqual(INDUSTRIAL);
    for (const named of ['t=-0584-05-28T12:00Z', 'ma=66', 'sel=solar:2024-04-08', 'yw=1854,2026']) {
      expect(parseViewState(named, NOW).state.yearsWindow).not.toEqual(INDUSTRIAL);
    }
    expect(parseViewState('t=1969-07-20T20:17Z', NOW).state.yearsWindow).toBeNull();
  });

  it('reads whose borders the empires layer draws, writing it only when not Cliopatria', () => {
    const { state } = parseViewState('borders=both', NOW);
    expect(state.borders).toBe('both');
    expect(serializeViewState(state)).toContain('&borders=both');
    expect(serializeViewState(parseViewState('', NOW).state)).not.toContain('borders=');
  });

  it('reads whose constellations the sky draws, writing it only when not modern', () => {
    const { state } = parseViewState('culture=babylonian_mulapin', NOW);
    expect(state.culture).toBe('babylonian_mulapin');
    expect(serializeViewState(state)).toContain('&culture=babylonian_mulapin');
    expect(serializeViewState(parseViewState('', NOW).state)).not.toContain('culture=');
  });

  it('Given a craft in focus, Then it is read in lower case and written back (#796)', () => {
    const { state } = parseViewState('craft=D01093&focus=earth', NOW);
    expect(state.on).toEqual({ kind: 'craft', id: 'd01093' });
    expect(state.focus).toBe('earth');
    expect(serializeViewState(state)).toContain('&craft=d01093');
    expect(parseViewState('craft=S20580', NOW).state.on).toEqual({ kind: 'craft', id: 's20580' });
    expect(serializeViewState(parseViewState('', NOW).state)).not.toContain('craft=');
  });

  it('Given a telescope on the ground the camera is at, Then it is read from site, and from craft as older links say it, and written as site (#876)', () => {
    const { state } = parseViewState('site=Lovell', NOW);
    expect(state.on).toEqual({ kind: 'site', id: 'lovell' });
    const link = serializeViewState(state);
    expect(link).toContain('&site=lovell');
    expect(link).not.toContain('craft=');
    expect(parseViewState(link, NOW).state.on).toEqual(state.on);
    const older = parseViewState('craft=herschel-forty-foot', NOW).state;
    expect(older.on).toEqual({ kind: 'site', id: 'herschel-forty-foot' });
    expect(serializeViewState(older)).toContain('&site=herschel-forty-foot');
    expect(parseViewState('site=9x', NOW).warnings.join()).toContain('site=');
  });

  it('Given a gravitational wave named, Then it is read in lower case and written back (#829)', () => {
    const { state } = parseViewState('wave=GW150914', NOW);
    expect(state.wave).toBe('gw150914');
    expect(serializeViewState(state)).toContain('wave=gw150914');
    expect(parseViewState('wave=gw170817', NOW).state.wave).toBe('gw170817');
    expect(serializeViewState(parseViewState('', NOW).state)).not.toContain('wave=');
    const journey = parseViewState('wave=gw150914&chapter=journey', NOW).state;
    expect(journey.waveChapter).toBe('journey');
    expect(serializeViewState(journey)).toContain('chapter=journey');
  });

  it('Given a mission named, Then it is read in lower case and written back (#712)', () => {
    const { state } = parseViewState('mission=D00271', NOW);
    expect(state.mission).toBe('d00271');
    expect(serializeViewState(state)).toContain('&mission=d00271');
    expect(serializeViewState(parseViewState('', NOW).state)).not.toContain('mission=');
  });

  it('Given a mission that stayed about Earth, Then its satellite-catalogue id is read too (#800)', () => {
    expect(parseViewState('mission=S20580', NOW).state.mission).toBe('s20580');
    expect(parseViewState('mission=x20580', NOW).warnings).not.toHaveLength(0);
  });

  it('Given a destination named, Then it is read and written back, and absent by default (#726)', () => {
    const { state, warnings } = parseViewState('explore=human-origins', NOW);
    expect(warnings).toEqual([]);
    expect(state.explore).toBe('human-origins');
    expect(serializeViewState(state)).toContain('&explore=human-origins');
    expect(serializeViewState(parseViewState('', NOW).state)).not.toContain('explore=');
  });

  it('reads how a planet is shown close up, writing it only when not as it looks', () => {
    const { state } = parseViewState('light=radar', NOW);
    expect(state.planetLight).toBe('radar');
    expect(serializeViewState(state)).toContain('&light=radar');
    expect(serializeViewState(parseViewState('', NOW).state)).not.toContain('light=');
  });

  it('reads the channel the Sun is shown in, writing it only when not visible light', () => {
    const { state } = parseViewState('sun=171', NOW);
    expect(state.sunLayer).toBe('171');
    expect(serializeViewState(state)).toContain('&sun=171');
    expect(serializeViewState(parseViewState('', NOW).state)).not.toContain('sun=');
  });

  it('reads the calendar the years are counted in, writing it only when not western', () => {
    const { state } = parseViewState('years=hebrew', NOW);
    expect(state.years).toBe('hebrew');
    expect(serializeViewState(state)).toContain('&years=hebrew');
    expect(serializeViewState(parseViewState('', NOW).state)).not.toContain('years=');
  });

  it('reads where the sky view looks, and writes it whenever the sky is shown', () => {
    const { state } = parseViewState('mode=sky&look=370,-12.5,45&figures=all', NOW);
    expect(state.look).toEqual({ azimuth: 10, altitude: -12.5, fov: 45 });
    expect(state.figures).toBe('all');
    const link = serializeViewState(state);
    expect(link).toContain('&look=10.0,-12.5,45.0');
    expect(link).toContain('&figures=all');
    // The globe with the default look and figures leaves both out.
    const globe = serializeViewState(parseViewState('', NOW).state);
    expect(globe).not.toContain('look=');
    expect(globe).not.toContain('figures=');
    expect(serializeViewState({ ...parseViewState('', NOW).state, mode: 'sky' })).toContain(
      '&look=180.0,30.0,90.0',
    );
  });

  it('accepts old timelines and rejects identical or unknown comparison scenarios', () => {
    const link = 'layers=futures&climate=2:temperature:agreement:timeline:SSP2-4.5:2050';
    expect(parseViewState(link, NOW).state.climate.compare).toBeNull();
    expect(parseViewState(link + ':SSP5-8.5', NOW).state.climate.compare).toBe('SSP5-8.5');
    for (const id of ['SSP2-4.5', 'SSP7-9.0'])
      expect(parseViewState(link + ':' + id, NOW).warnings[0]).toContain('Ignored climate');
  });

  it('shares a fixed rise or a warming estimate separately from the projection year', () => {
    const link =
      'layers=futures&t=2072-01-01T12:00Z&climate=2:temperature:agreement:coasts:SSP2-4.5::';
    for (const [choice, coast] of [
      ['0cm', { kind: 'height', cm: 0 }],
      ['500cm', { kind: 'height', cm: 500 }],
      ['1.5C-2050', { kind: 'warming', degrees: 1.5, year: 2050 }],
      ['4C-2100', { kind: 'warming', degrees: 4, year: 2100 }],
    ] as const) {
      for (const other of ['', 'SSP5-8.5']) {
        const { state, warnings } = parseViewState(link + other + ':' + choice, NOW);
        expect(warnings).toEqual([]);
        expect(state.climate).toMatchObject({ coast, compare: other || null });
        expect(state.time.date.year).toBe(2072);
        expect(parseViewState(serializeViewState(state), NOW).state).toEqual(state);
      }
    }
    for (const bad of ['-1cm', '501cm', '2C-2090', '2.5C-2050', '1cm:extra', '']) {
      expect(parseViewState(link + ':' + bad, NOW).warnings[0]).toContain('Ignored climate');
    }
    expect(parseViewState(link.replace('coasts', 'map') + ':50cm', NOW).warnings[0]).toContain(
      'Ignored climate',
    );
  });

  it('shares a topic independently of the path, pin and old climate clock (#2404)', () => {
    const link =
      'layers=futures&loc=-33.87,151.21&climate=2:temperature:agreement:timeline:SSP3-7.0:2050:SSP5-8.5';
    const read = (topic: string) => parseViewState(link + '&climateTopic=' + topic, NOW);
    const sea = read('sea');
    expect(sea.warnings).toEqual([]);
    const url = serializeViewState(sea.state);
    expect(url).toContain('climateTopic=sea');
    expect(parseViewState(url, NOW).state).toEqual(sea.state);
    expect(sea.state.time.date.year).toBe(2050);
    const unknown = read('ice');
    expect(unknown.warnings[0]).toContain('Ignored climateTopic');
    expect(unknown.state).toEqual({ ...sea.state, climateTopic: 'here' });
    expect(serializeViewState(unknown.state)).not.toContain('climateTopic');
  });

  it('keeps a valid climate view and explains an unsupported level', () => {
    const { state, warnings } = parseViewState(
      'layers=futures&climate=2.7:temperature:agreement',
      NOW,
    );
    expect(state.climate).toEqual(defaultViewState(NOW).climate);
    expect(state.layers.has('futures')).toBe(true);
    expect(warnings[0]).toContain('Ignored climate');
  });

  it('opens a link to the page "When?" was on the Levels’ page, which has its table now (#2403)', () => {
    const { state, warnings } = parseViewState(
      'layers=futures&climate=4:temperature:agreement:when:SSP5-8.5:',
      NOW,
    );
    expect(warnings).toEqual([]);
    expect(state.climate).toMatchObject({ page: 'map', level: 4, scenario: 'SSP5-8.5' });
    expect(serializeViewState(state)).toContain('climate=4:temperature:agreement:map:SSP5-8.5:');
    // A page there never was is still refused.
    const wrong = parseViewState('layers=futures&climate=4:temperature:agreement:soon', NOW);
    expect(wrong.warnings[0]).toContain('Ignored climate');
  });

  it('keeps the step of London’s plan that is followed, and explains one it does not have (#2395)', () => {
    const open = (plan: string) =>
      parseViewState(`layers=futures&t=2050-06-01T12:00Z&plan=${plan}`, NOW);
    expect(open('london:3').state.planStep).toBe(2);
    expect(open('london:6').state.planStep).toBe(5);
    expect(serializeViewState(open('london:1').state)).toContain('plan=london:1');
    // Not followed, the link says nothing of it.
    expect(serializeViewState(parseViewState('layers=futures', NOW).state)).not.toContain('plan=');
    for (const wrong of ['london:0', 'london:7', 'london:2.5', 'london', 'paris:2', 'london:2:1']) {
      const { state, warnings } = open(wrong);
      expect(state.planStep, wrong).toBeNull();
      expect(warnings[0], wrong).toContain('Ignored plan');
      expect(warnings[0], wrong).toContain('such as london:3');
    }
  });

  it('opens the bar at the year of a link from when Climate futures had its own clock (#2182)', () => {
    const open = (climate: string, rest = '&t=2016-10-01T12:00Z') =>
      parseViewState(`layers=futures&climate=${climate}${rest}`, NOW).state;
    const old = open('2:temperature:agreement:timeline:SSP5-8.5:2085:SSP1-2.6');
    expect(old.time.date).toMatchObject({ year: 2085, month: 10, day: 1 });
    expect(old.yearsWindow).toEqual({ first: 1750, last: 2100 });
    expect(old.climate).toMatchObject({ scenario: 'SSP5-8.5', compare: 'SSP1-2.6' });
    // It left out 2050, where its clock stood at first.
    expect(open('2:temperature:agreement:timeline:SSP2-4.5').time.date.year).toBe(2050);
    // Written since, the year is the bar's, and is kept through another link.
    const at = { ...old, time: { ...old.time, date: date(2000, 10, 1, 'gregorian') } };
    const link = serializeViewState(at);
    expect(link).toContain('climate=2:temperature:agreement:timeline:SSP5-8.5::SSP1-2.6');
    expect(parseViewState(link, NOW).state.time.date.year).toBe(2000);
    // A level's map has no year; without a moment of its own the link opens in the years ahead.
    expect(open('4:precipitation:plain').climate.page).toBe('map');
    expect(open('4:precipitation:plain').time.date.year).toBe(2016);
    expect(open('4:precipitation:plain', '').time.date.year).toBe(2050);
    // Without the layer, the path alone is read.
    const off = parseViewState(
      't=2016-10-01T12:00Z&climate=2:temperature:agreement:timeline:SSP5-8.5:2085',
      NOW,
    );
    expect(off.state.time.date.year).toBe(2016);
  });

  it.each([2126, 2150])('gives Climate futures no year of its own in %i (#2061)', (year) => {
    const link = 'layers=futures&climate=2:temperature:agreement:timeline:SSP5-8.5';
    const old = parseViewState(`${link}:${String(year)}`, NOW);
    expect(old.warnings[0]).toContain('Ignored climate');
    expect(old.state.time.date.year).toBeLessThanOrEqual(LAST_YEAR);
    // The clock runs on, for eclipses: the panel says there that the paths have ended.
    const bar = parseViewState(`${link}:&t=${String(year)}-07-01T12:00Z`, NOW);
    expect(bar.warnings).toEqual([]);
    expect(bar.state.time.date.year).toBe(year);
  });

  it('reads an empty layer list as no layers', () => {
    expect(parseViewState('layers=', NOW).state.layers).toEqual(new Set());
  });

  it.each([
    ['mode=map', 'mode', 'unknown mode'],
    ['t=yesterday', 't', 'expected a time'],
    ['t=2025-02-30', 't', 'Day must be in'],
    ['t=2025-01-01T24:00Z', 't', 'time of day'],
    ['t=-9800-01-01', 't', 'year must be between'],
    ['t=2025-01-01&cal=hebrew', 'cal', 'unknown calendar'],
    ['loc=95,0', 'loc', 'latitude must be between'],
    ['loc=1,2,3', 'loc', 'expected 2'],
    ['loc=1,', 'loc', 'is not a number'],
    ['cam=0,0,0.5', 'cam', 'distance must be between'],
    ['cam=0,0,3e20', 'cam', 'distance must be between'],
    ['layers=lunar,clouds', 'layers', 'unknown layer'],
    ['view=sideways', 'view', 'unknown view'],
    ['focus=sedna', 'focus', 'unknown focus'],
    ['look=0,95,60', 'look', 'altitude must be between'],
    ['look=0,10,200', 'look', 'field of view must be between'],
    ['look=0,10', 'look', 'expected 3'],
    ['figures=some', 'figures', 'unknown figures'],
    ['years=mayan', 'years', 'unknown years'],
    ['sun=xray', 'sun', 'unknown sun'],
    ['culture=martian', 'culture', 'unknown culture'],
    ['mission=voyager', 'mission', 'GCAT id'],
    ['craft=9x', 'craft', 'GCAT id'],
    ['wave=gw190521', 'wave', 'gravitational wave'],
    ['chapter=epilogue', 'chapter', 'unknown chapter'],
    ['explore=Human_Origins', 'explore', 'destination’s id'],
    ['borders=guesswork', 'borders', 'unknown borders'],
    ['seen=%20', 'seen', 'name of a past state'],
    ['ma=5000', 'ma', 'between 0 and 4568'],
    ['ma=old', 'ma', 'not a number'],
    ['sel=lunar', 'sel', 'expected kind:date'],
    ['sel=lunar:yesterday', 'sel', 'expected a date'],
    ['sel=annular:2025-01-01', 'sel', 'unknown eclipse kind'],
    ['sel=solar:2025-13-01', 'sel', 'Month must be in'],
  ])('falls back on bad input %s', (query, name, reason) => {
    const { state, warnings } = parseViewState(query, NOW);
    const defaults = defaultViewState(NOW);
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain(`Ignored ${name}=`);
    expect(warnings[0]).toContain(reason);
    expect(state.mode).toBe(defaults.mode);
    expect(state.camera).toEqual(DEFAULT_CAMERA);
  });

  it('keeps the rest of a link when one parameter is bad', () => {
    const { state, warnings } = parseViewState(BABYLON_ECLIPSE.replace('globe', 'map'), NOW);
    expect(warnings).toHaveLength(1);
    expect(state.time.date).toEqual(date(-620, 4, 22, 'julian'));
  });

  it('uses the last value when a parameter repeats, and says so', () => {
    const { state, warnings } = parseViewState(`${BABYLON_ECLIPSE}&mode=sky`, NOW);
    expect(state.mode).toBe('sky');
    expect(warnings).toEqual(['mode appears 2 times; using the last one']);
  });

  it('warns about links from a newer format version', () => {
    const { warnings } = parseViewState('v=2&mode=sky', NOW);
    expect(warnings[0]).toMatch(/format v=2/);
  });

  it('warns when cal is given without t', () => {
    expect(parseViewState('cal=julian', NOW).warnings).toEqual([
      'Ignored cal: it only applies together with t',
    ]);
  });

  it('ignores parameters it does not know, such as tracking tags', () => {
    expect(parseViewState('utm_source=chat&mode=sky', NOW)).toEqual({
      state: { ...defaultViewState(NOW), mode: 'sky', yearsWindow: INDUSTRIAL },
      warnings: [],
    });
  });

  it('never throws, whatever the query', async () => {
    await fc.assert(
      fc.property(
        fc.dictionary(
          fc.constantFrom(
            'v',
            'mode',
            't',
            'cal',
            'loc',
            'cam',
            'layers',
            'sel',
            'look',
            'figures',
            'years',
            'sun',
            'culture',
            'orbits',
            'mission',
            'craft',
            'site',
            'wave',
            'chapter',
            'explore',
            'stand',
            'dated',
            'borders',
            'seen',
            'investigation',
            'ma',
            'x',
          ),
          fc.string(),
        ),
        (entries) => {
          expect(() => parseViewState(new URLSearchParams(entries), NOW)).not.toThrow();
        },
      ),
    );
  });
});

describe('serializeViewState', () => {
  it('writes selection dates in the calendar in use at the time', () => {
    const state: ViewState = {
      ...defaultViewState(NOW),
      selection: { kind: 'lunar', date: date(-620, 4, 15, 'gregorian') },
    };
    expect(serializeViewState(state)).toContain('sel=lunar:-0620-04-22');
  });

  it('writes no minus sign on coordinates that round to zero', () => {
    const state: ViewState = {
      ...defaultViewState(NOW),
      location: { latitude: -0.00001, longitude: -0.00004 },
    };
    expect(serializeViewState(state)).toContain('loc=0.0000,0.0000');
  });

  const rounded = (min: number, max: number, digits: number) =>
    fc
      .integer({ min: Math.round(min * 10 ** digits), max: Math.round(max * 10 ** digits) })
      .map((n) => n / 10 ** digits);

  const calendarDay = fc
    .record({
      year: fc.integer({ min: -4700, max: 9999 }),
      month: fc.integer({ min: 1, max: 12 }),
      day: fc.integer({ min: 1, max: 31 }),
    })
    .map(({ year, month, day }) => {
      const calendar = defaultCalendarFor(year, month, day);
      const last = daysInMonth(astronomicalYear(year), month, calendar);
      return date(year, month, Math.min(day, last), calendar);
    });

  // Points as links write them: at a pole, longitude 0, since every longitude is that point (#373).
  const geoPoints = fc
    .record({ latitude: rounded(-90, 90, 4), longitude: rounded(-179.9999, 180, 4) })
    .map((point) => (Math.abs(point.latitude) === 90 ? { ...point, longitude: 0 } : point));

  const withSelectionOn = (state: ViewState): ViewState =>
    state.selection === null ? state : withEclipse(state, state.selection);

  const viewStates: fc.Arbitrary<ViewState> = fc.record({
    mode: fc.constantFrom('globe' as const, 'sky' as const),
    projection: fc.constantFrom('globe' as const, 'map' as const),
    time: fc.record({ date: calendarDay, minuteOfDay: fc.integer({ min: 0, max: 1439 }) }),
    location: fc.option(geoPoints, { nil: null }),
    camera: fc.record({
      target: geoPoints,
      distance: rounded(1.1, 300_000, 2),
    }),
    view: fc.constantFrom(...VIEWPOINTS),
    focus: fc.constantFrom(...BODIES),
    layers: fc.subarray([...LAYERS]).map((layers) => new Set<Layer>(layers)),
    selection: fc.option(
      fc.record({ kind: fc.constantFrom('lunar' as const, 'solar' as const), date: calendarDay }),
      { nil: null },
    ),
    look: fc.record({
      azimuth: rounded(0, 359.9, 1),
      altitude: rounded(-90, 90, 1),
      fov: rounded(1, 120, 1),
    }),
    climate: fc.record({
      level: fc.constantFrom(1.5 as const, 2 as const, 3 as const, 4 as const),
      variable: fc.constantFrom('temperature' as const, 'precipitation' as const),
      agreement: fc.boolean(),
      page: fc.constantFrom(
        'map' as const,
        'coasts' as const,
        'amoc' as const,
        'timeline' as const,
      ),
      compare: fc.option(fc.constantFrom('SSP1-2.6' as const, 'SSP3-7.0' as const)),
      scenario: fc.constantFrom('SSP2-4.5' as const, 'SSP5-8.5' as const),
    }),
    warmingMap: fc.constantFrom('temperature' as const, 'natural' as const),
    climateTopic: fc.constantFrom(...CLIMATE_TOPICS),
    planStep: fc.option(fc.integer({ min: 0, max: 5 })),
    halo: fc.constantFrom(...HALO_CURVES),
    fuel: fc.constantFrom(...FUEL_SIDES),
    metal: fc.constantFrom(...METALS),
    metalLights: fc.constantFrom(...METAL_LIGHTS),
    metalsAs: fc.constantFrom(...METALS_AS),
    carbonBy: fc.constantFrom(...CARBON_MEASURES),
    energyChapter: fc.constantFrom(null, 'industry', 'extraction', 'electricity'),
    energyView: fc.constantFrom(
      'countries',
      'societies',
      'planet',
      'world',
      'electricity',
      'biomass',
      'food',
      'labour',
    ),
    energyBy: fc.constantFrom('person', 'total', 'power'),
    energyPeer: fc.constantFrom(null, 'CHN'),
    energyDisplay: fc.constantFrom('auto', 'spikes', 'pair', 'columns', 'clear', 'coverage'),
    energyBasis: fc.constantFrom('all', 'coal', 'fuels'),
    energyArea: fc.constantFrom(null, 'all', 'DNK', 'AUS'),
    rainMap: fc.constantFrom(...RAIN_MAPS),
    nutrient: fc.constantFrom(...NUTRIENTS),
    groundwater: fc.constantFrom(...GROUNDWATER_VIEWS),
    acidity: fc.constantFrom(...ACIDITY_MAPS),
    landWater: fc.constantFrom(...LAND_WATER_VIEWS),
    haze: fc.constantFrom(...HAZE_VIEWS),
    forest: fc.constantFrom(...FOREST_VIEWS),
    farmland: fc.constantFrom(...FARMLAND_VIEWS),
    figures: fc.constantFrom(...FIGURES),
    years: fc.constantFrom(...YEAR_CALENDARS),
    sunLayer: fc.constantFrom(...SUN_LAYERS),
    planetLight: fc.constantFrom(...PLANET_LIGHTS),
    culture: fc.constantFrom(...SKY_CULTURES),
    orbits: fc.constantFrom('zoom', 'off'),
    mission: fc.option(
      fc.integer({ min: 0, max: 99_999 }).map((n) => `d${String(n).padStart(5, '0')}`),
      { nil: null },
    ),
    on: fc.option(
      fc.oneof(
        fc
          .tuple(fc.constantFrom('d', 's'), fc.integer({ min: 0, max: 99_999 }))
          .map(([kind, n]) => ({
            kind: 'craft' as const,
            id: `${kind}${String(n).padStart(5, '0')}`,
          })),
        fc
          .constantFrom('lovell', 'ska-mid', 'herschel-forty-foot')
          .map((id) => ({ kind: 'site' as const, id })),
      ),
      { nil: null },
    ),
    wave: fc.option(fc.constantFrom('gw150914' as const, 'gw170817' as const), { nil: null }),
    waveChapter: fc.constantFrom(...WAVE_CHAPTERS),
    explore: fc.option(fc.constantFrom('human-origins', 'moon-landings', 'a1'), { nil: null }),
    stand: fc.constantFrom(...MOON_STANDS),
    dated: fc.option(fc.constantFrom(...METHOD_IDS), { nil: null }),
    constellation: fc.option(fc.constantFrom('Ori', 'UMa', '001'), { nil: null }),
    // What is selected out there overrules the view: its own cases are above.
    cosmos: fc.constant(null),
    ageGyr: fc.constant(null),
    cosmicScale: fc.constant('physical' as const),
    galaxies: fc.constantFrom('formed' as const, 'observed' as const),
    epoch: fc.constantFrom(null, ...EARLY_STAGE_IDS),
    exo: fc.option(fc.constantFrom('7599', '43587~55 Cnc e'), { nil: null }),
    galactic: fc.option(fc.constantFrom('local', 'perseus', 'threeKpc'), { nil: null }),
    hole: fc.option(fc.constantFrom('gaia-bh1', 'v404-cygni'), { nil: null }),
    topic: fc.constantFrom(null, ...GALAXY_TOPICS),
    colourBy: fc.constantFrom(...COLOUR_BYS),
    lit: fc.constantFrom(null, ...STAR_KINDS),
    centre: fc.option(fc.constantFrom('sgra' as const, 'eht' as const), { nil: null }),
    // A close-up overrules the selection and the view (#2036): its own cases are above.
    close: fc.constant(null),
    investigation: fc.constant(null),
    borders: fc.constantFrom(...BORDER_SOURCES),
    seenIn: fc.option(
      fc.string({ minLength: 1, maxLength: 120 }).filter((name) => name.trim() === name),
      { nil: null },
    ),
    yearsWindow: fc.option(
      fc
        .tuple(fc.integer({ min: -12000, max: 2000 }), fc.integer({ min: 1, max: 14000 }))
        .map(([first, width]) => ({ first, last: first + width })),
      { nil: null },
    ),
    // Kept to a thousand years.
    ma: fc.option(
      fc.integer({ min: 0, max: 4_568_000 }).map((thousands) => thousands / 1000),
      { nil: null },
    ),
    deepScale: fc.constantFrom(...DEEP_SCALES),
    // Kept to a thousand years, the oldest first.
    deepWindow: fc.option(
      fc
        .tuple(fc.integer({ min: 1, max: 4_568_000 }), fc.integer({ min: 0, max: 4_567_999 }))
        .filter(([oldest, youngest]) => youngest < oldest)
        .map(([oldest, youngest]) => ({ oldest: oldest / 1000, youngest: youngest / 1000 })),
      { nil: null },
    ),
    coast: fc.constantFrom(...COAST_SOURCES),
    dispersal: fc.constantFrom(...DISPERSAL_SCENARIOS),
    story: fc.constantFrom('off' as const, 'humans' as const),
    humanSpecies: fc.constantFrom('all' as const, ...HUMAN_SPECIES),
    seaIce: fc.constantFrom(...SEA_ICE_MODELS),
    temperatureModel: fc.constantFrom(...TEMPERATURE_MODELS),
    temperatureShow: fc.constantFrom(...TEMPERATURE_SHOWS),
    warmPast: fc.constantFrom(null, 'mpwp:pliomip2', 'lig127k:ensemble-jja'),
    warmSea: fc.constantFrom('off', 'range'),
    impact: fc.constantFrom(...IMPACT_MODELS),
    growth: fc.constantFrom(...GROWTH_MODELS),
    theia: fc.constantFrom(...THEIA_MODELS),
    cooling: fc.constantFrom(...COOLING_MODELS),
    land: fc.constantFrom(...LAND_MODELS),
    snowball: fc.constantFrom(...SNOWBALL_MODELS),
    water: fc.constantFrom(...WATER_MODELS),
    finds: fc.option(
      fc.record({
        group: fc.constantFrom(...LINEAGE_GROUPS),
        pbdb: fc.integer({ min: 0, max: 9_999_999 }),
      }),
    ),
    life: fc.option(
      fc.record({
        group: fc.constantFrom('mammals' as const, 'dinosaurs' as const),
        pbdb: fc.integer({ min: 0, max: 9_999_999 }),
        focus: fc.option(fc.integer({ min: 0, max: 9_999_999 })),
      }),
    ),
    interior: fc.constantFrom(null, ...INTERIOR_VIEWS),
    flare: fc.option(fc.integer({ min: -180, max: 1000 })),
    outflow: fc.constantFrom(null, ...WIND_IDS),
    why: fc.constantFrom(null, ...WHY_VIEWS),
    craters: fc.oneof(
      fc.constant(null),
      fc.constant('all' as const),
      fc.integer({ min: 0, max: 999_999 }).map((id) => ({ id })),
    ),
    cratersIn: fc.constantFrom(...CRATERS_SHAPES),
    comparison: fc.constant(null),
    lineages: fc.option(
      fc.record({
        group: fc.constantFrom(...LINEAGE_GROUPS),
        pick: fc.option(fc.integer({ min: 0, max: 9_999_999 })),
      }),
    ),
    boundaries: fc.option(fc.constantFrom(...BOUNDARY_CHAPTERS)),
    list: fc.option(fc.constant('telescopes' as const)),
  });

  it('round-trips every view state through a link', async () => {
    await fc.assert(
      // A view with an eclipse picked has the eclipses on (#634), as a link reads it.
      fc.property(
        viewStates.map(withSelectionOn).map((view) =>
          // A saved flare position belongs to the orbit of its source.
          view.flare === null ? view : { ...view, galactic: 'flare' },
        ),
        (state) => {
          const { state: parsed, warnings } = parseViewState(serializeViewState(state), NOW);
          expect(warnings).toEqual([]);
          expect(parsed).toEqual(state);
        },
      ),
    );
  });
});

describe('view state helpers', () => {
  it('converts moments to Julian Days in UT', () => {
    const moment = momentFromDate(new Date(Date.UTC(2000, 0, 1, 12, 0)));
    expect(momentJulianDay(moment)).toBe(2_451_545);
  });

  it('opens with no layers on a first visit (#634)', () => {
    expect([...DEFAULT_LAYERS]).toEqual([]);
    expect([...parseViewState('', NOW).state.layers]).toEqual([]);
  });

  it('opens old links naming retired layers, without them, and their eclipse layers as one', () => {
    const { state, warnings } = parseViewState(
      '?layers=lunar,solar,terminator,places,asteroids,empires',
      NOW,
    );
    expect(warnings).toEqual([]);
    expect([...state.layers]).toEqual(['eclipses', 'empires']);
    expect([...parseViewState('?layers=solar', NOW).state.layers]).toEqual(['eclipses']);
  });

  it('turns the eclipses on for a link that picks one, whatever its layers say (#634)', () => {
    const picked = parseViewState('?layers=empires&sel=solar:2024-04-08', NOW).state;
    expect(picked.layers.has('eclipses')).toBe(true);
    expect(picked.layers.has('empires')).toBe(true);
    expect(parseViewState('?layers=&sel=solar:2024-04-08', NOW).state.layers.has('eclipses')).toBe(
      true,
    );
  });
});
