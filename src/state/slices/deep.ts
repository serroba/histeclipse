/**
 * Deep time's slice of the view state (#381): the moment in millions of years, the span of the
 * bar, and every choice of how its globe is drawn.
 *
 * In a link:
 * - `ma` switches the globe to deep time: Earth's surface that many million years ago (0 to
 *   4,568, to a thousandth). Absent means historical time, given by `t`.
 * - `scale` is the span the bar runs over: `all` (absent), `ice` or `eons`.
 * - `compare` keeps story order and the optional highlighted find (tracks:story:id).
 * - `dw` is the part of it the bar shows (#1074), `oldest,youngest` in Ma to a thousandth
 *   (`124,76`). Absent means the whole span.
 * - `coast`, `seaice`, `temp` and `tshow` pick whose sea level, sea ice and temperature maps the
 *   globe follows, and whether the temperature shows the change from today or °C.
 * - `warm` colours the globe by one map of a past warm period (#533), its period, `:` and the
 *   map (`mpwp:pliomip2`), while `ma` is at its moment. Absent means none.
 * - `dispersal` shades Timmermann & Friedrich's dispersal model with Humans: `off` (absent),
 *   `a` or `b`.
 * - `species` shows only one Homo species' finds with Humans (#1047): `all` (absent), or a
 *   species, such as `neanderthal`; or `dna`, only the finds and places with ancient DNA (#1059).
 * - `story=humans` plays the human story once on opening (#177): the link a reader shares, or
 *   Explore's, to watch it; it leaves the address as soon as it starts.
 * - `growth` picks how fast Earth grew before the Moon-forming impact (#1219), `theia` how that
 *   impact went (#1220), `cooling` how fast the magma ocean froze after it (#1731).
 * - `impact`, `water`, `land` and `snowball` pick the hypotheses the deep-time globe sketches
 *   before the reconstructions reach: when the Moon-forming impact struck, where the oceans'
 *   water came from (#1142), how much of the surface was land, and how far a snowball's ice
 *   reached. Absent means the first of each.
 * - `life` is an animal's story (a prototype): a fossil group, `:` and the PBDB number of the
 *   lineage it is told of, then optionally `:` and the kind picked out in it
 *   (`mammals:41045:41066`, the cats with Panthera picked out). Absent means none.
 * - `finds` is a fossil group, `:` and a PBDB number (`dinosaurs:38613`): the genus, or group of
 *   genera, whose finds Fossils marks on the globe (#309). A trailing ~ and track index
 *   remember the chosen map site when returning to the lines through time.
 */

import { comparisonParam, type Comparison } from '../comparison';
import { WARM_SEAS, type WarmSea } from '../../deepTime/seaRange';
import { COAST_SOURCES, DEFAULT_COAST, type CoastSource } from '../../deepTime/coastline';
import { DEFAULT_SEA_ICE_MODEL, SEA_ICE_MODELS, type SeaIceModel } from '../../data/seaIce';
import { DEEP_SCALES, EARTH_AGE_MA, roundMa, type DeepScale } from '../../deepTime/scale';
import { COOLING_MODELS, DEFAULT_COOLING_MODEL, type CoolingModel } from '../../deepTime/cooling';
import { DEFAULT_GROWTH_MODEL, GROWTH_MODELS, type GrowthModel } from '../../deepTime/growth';
import { DEFAULT_THEIA_MODEL, THEIA_MODELS, type TheiaModel } from '../../deepTime/theia';
import {
  DEFAULT_IMPACT_MODEL,
  DEFAULT_LAND_MODEL,
  DEFAULT_SNOWBALL_MODEL,
  DEFAULT_WATER_MODEL,
  IMPACT_MODELS,
  LAND_MODELS,
  SNOWBALL_MODELS,
  WATER_MODELS,
  type ImpactModel,
  type LandModel,
  type SnowballModel,
  type WaterModel,
} from '../../deepTime/sketch';
import {
  DEFAULT_TEMPERATURE_MODEL,
  DEFAULT_TEMPERATURE_SHOW,
  TEMPERATURE_MODELS,
  TEMPERATURE_SHOWS,
  type TemperatureModel,
  type TemperatureShow,
} from '../../deepTime/temperatureModels';
import { HUMAN_SPECIES, type HumanSpecies } from '../../data/humanClaims';
import { LINEAGE_GROUPS, type LineageGroup } from '../../data/lineages';
import { LIFE_GROUPS, type LifeGroup } from '../../data/lifeStories';
import { choice, type Params } from '../slice';

/** Timmermann & Friedrich's dispersal model: off, or the early or the late exit from Africa. */
export const DISPERSAL_SCENARIOS = ['off', 'a', 'b'] as const;
export type DispersalScenario = (typeof DISPERSAL_SCENARIOS)[number];

/** A part of deep time's span the bar shows (#1074), in Ma: `oldest` before `youngest`. */
interface DeepWindow {
  readonly oldest: number;
  readonly youngest: number;
}

/** A story told by playing deep time, started by a link: none, or the human story (#177). */
const STORIES = ['off', 'humans'] as const;
type Story = (typeof STORIES)[number];

const MA_RANGE = { min: 0, max: EARTH_AGE_MA } as const;

/** A genus, or a group of genera, whose finds Fossils marks (#309): its group and PBDB number. */
export interface FossilFinds {
  readonly group: LineageGroup;
  readonly pbdb: number;
  readonly site?: number;
}

/** An animal's story: its group, the lineage it is told of, and the kind picked out in it. */
export interface LifeStory {
  readonly group: LifeGroup;
  readonly pbdb: number;
  readonly focus: number | null;
}

export interface DeepState {
  readonly comparison: Comparison | null;
  /** Deep time: millions of years ago the globe shows Earth's surface for; null for history. */
  readonly ma: number | null;
  /** Which span the deep-time bar runs over. */
  readonly deepScale: DeepScale;
  /** The part of it the bar shows, oldest and youngest Ma (#1074); null for the whole span. */
  readonly deepWindow: DeepWindow | null;
  /** Whose sea level the ice-age coastlines follow. */
  readonly coast: CoastSource;
  /** Timmermann & Friedrich's dispersal model shaded with Humans: off, early or late exit. */
  readonly dispersal: DispersalScenario;
  /** The one Homo species whose finds Humans shows, all of them, or those with DNA (#1059). */
  readonly humanSpecies: HumanSpecies | 'all' | 'dna';
  /** A story to play on opening, asked for by a link; off once it starts. */
  readonly story: Story;
  /** Which climate model's ice-age sea ice the globe blends towards. */
  readonly seaIce: SeaIceModel;
  /** Whose temperature maps colour the deep-time globe. */
  readonly temperatureModel: TemperatureModel;
  /** What its colours show: the change from today (where the map allows) or °C (#457). */
  readonly temperatureShow: TemperatureShow;
  /** The map of a past warm period picked (#533), as `mpwp:pliomip2`; null for none. */
  readonly warmPast: string | null;
  /** Whether it shows how far the sea could have reached then (#2328). */
  readonly warmSea: WarmSea;
  /** Before the reconstructions: which hypotheses the sketched surface follows. */
  readonly impact: ImpactModel;
  /** How fast Earth grew before the impact (#1219). */
  readonly growth: GrowthModel;
  /** How the impact went (#1220). */
  readonly theia: TheiaModel;
  /** How fast the magma ocean froze after it (#1731). */
  readonly cooling: CoolingModel;
  /** Whose finds Fossils marks on the globe (#309); null for none. */
  readonly finds: FossilFinds | null;
  /** The animal's story told on the globe; null for none. */
  readonly life: LifeStory | null;
  readonly land: LandModel;
  readonly snowball: SnowballModel;
  readonly water: WaterModel;
}

export const DEEP_DEFAULTS: DeepState = {
  comparison: null,
  ma: null,
  deepScale: 'all',
  deepWindow: null,
  coast: DEFAULT_COAST,
  dispersal: 'off',
  humanSpecies: 'all',
  story: 'off',
  seaIce: DEFAULT_SEA_ICE_MODEL,
  temperatureModel: DEFAULT_TEMPERATURE_MODEL,
  temperatureShow: DEFAULT_TEMPERATURE_SHOW,
  warmPast: null,
  warmSea: 'off',
  impact: DEFAULT_IMPACT_MODEL,
  growth: DEFAULT_GROWTH_MODEL,
  theia: DEFAULT_THEIA_MODEL,
  cooling: DEFAULT_COOLING_MODEL,
  finds: null,
  life: null,
  land: DEFAULT_LAND_MODEL,
  snowball: DEFAULT_SNOWBALL_MODEL,
  water: DEFAULT_WATER_MODEL,
};

export const DEEP_PARAMS: Params<DeepState> = {
  comparison: comparisonParam,
  ma: {
    key: 'ma',
    parse: parseMa,
    // Millions of years to a thousandth (a thousand years), without trailing zeros: 250, 0.021.
    format: (ma) => (ma === null ? null : String(roundMa(ma))),
  },
  deepScale: choice('scale', DEEP_SCALES, DEEP_DEFAULTS.deepScale),
  deepWindow: {
    key: 'dw',
    parse: (raw) => {
      const [oldest, youngest, extra] = raw.split(',').map((part) => parseMa(part));
      if (extra !== undefined || oldest === undefined || youngest === undefined) {
        throw new Error('expected two moments in Ma, the oldest first');
      }
      if (oldest <= youngest) throw new Error('expected the oldest moment first');
      return { oldest, youngest };
    },
    format: (window) =>
      window === null
        ? null
        : `${String(roundMa(window.oldest))},${String(roundMa(window.youngest))}`,
  },
  coast: choice('coast', COAST_SOURCES, DEEP_DEFAULTS.coast),
  dispersal: choice('dispersal', DISPERSAL_SCENARIOS, DEEP_DEFAULTS.dispersal),
  humanSpecies: choice(
    'species',
    ['all', 'dna', ...HUMAN_SPECIES] as const,
    DEEP_DEFAULTS.humanSpecies,
  ),
  story: choice('story', STORIES, DEEP_DEFAULTS.story),
  seaIce: choice('seaice', SEA_ICE_MODELS, DEEP_DEFAULTS.seaIce),
  temperatureModel: choice('temp', TEMPERATURE_MODELS, DEEP_DEFAULTS.temperatureModel),
  temperatureShow: choice('tshow', TEMPERATURE_SHOWS, DEEP_DEFAULTS.temperatureShow),
  warmPast: {
    key: 'warm',
    parse: (raw) => {
      if (!/^(?:lig127k|mpwp):[a-z\d-]{1,40}$/.test(raw)) {
        throw new Error('expected lig127k or mpwp, : and a map, such as mpwp:pliomip2');
      }
      return raw;
    },
    format: (picked) => picked,
  },
  warmSea: choice('warmsea', WARM_SEAS, DEEP_DEFAULTS.warmSea),
  impact: choice('impact', IMPACT_MODELS, DEEP_DEFAULTS.impact),
  growth: choice('growth', GROWTH_MODELS, DEEP_DEFAULTS.growth),
  theia: choice('theia', THEIA_MODELS, DEEP_DEFAULTS.theia),
  cooling: choice('cooling', COOLING_MODELS, DEEP_DEFAULTS.cooling),
  finds: {
    key: 'finds',
    parse: parseFinds,
    format: (finds) => {
      if (finds === null) return null;
      const name = `${finds.group}:${String(finds.pbdb)}`;
      return finds.site === undefined ? name : `${name}~${String(finds.site)}`;
    },
  },
  life: {
    key: 'life',
    parse: parseLife,
    format: (life) =>
      life === null
        ? null
        : `${life.group}:${String(life.pbdb)}${life.focus === null ? '' : `:${String(life.focus)}`}`,
  },
  land: choice('land', LAND_MODELS, DEEP_DEFAULTS.land),
  snowball: choice('snowball', SNOWBALL_MODELS, DEEP_DEFAULTS.snowball),
  water: choice('water', WATER_MODELS, DEEP_DEFAULTS.water),
};

function parseMa(raw: string): number {
  const ma = Number(raw);
  if (raw.trim() === '' || !Number.isFinite(ma)) throw new Error('is not a number');
  if (ma < MA_RANGE.min || ma > MA_RANGE.max) {
    throw new Error(
      `must be between ${String(MA_RANGE.min)} and ${String(MA_RANGE.max)} million years ago`,
    );
  }
  return roundMa(ma);
}

/** `finds=` a fossil group, `:` and a PBDB number (#309). */
function parseFinds(raw: string): FossilFinds {
  const match = /^([a-z]+):(\d{1,7})(?:~(\d{1,7}))?$/.exec(raw);
  const group = LINEAGE_GROUPS.find((each) => each === match?.[1]);
  if (match === null || group === undefined) {
    throw new Error(
      `expected ${LINEAGE_GROUPS.join(', ')}, : and a PBDB number, such as dinosaurs:38613`,
    );
  }
  return {
    group,
    pbdb: Number(match[2]),
    ...(match[3] === undefined ? {} : { site: Number(match[3]) }),
  };
}

/** `life=` a fossil group, `:` a lineage's PBDB number, and optionally `:` a kind's. */
function parseLife(raw: string): LifeStory {
  const match = /^([a-z]+):(\d{1,7})(?::(\d{1,7}))?$/.exec(raw);
  const group = LIFE_GROUPS.find((each) => each === match?.[1]);
  if (match === null || group === undefined) {
    throw new Error(
      `expected ${LIFE_GROUPS.join(' or ')}, : and a PBDB number, such as mammals:41045`,
    );
  }
  return {
    group,
    pbdb: Number(match[2]),
    focus: match[3] === undefined ? null : Number(match[3]),
  };
}
