/**
 * Earth and the Moon forming, as the aeons begin (#1218): when deep time starts playing from
 * before the giant impact, the formation clock opens at that moment, on the shared own-time
 * service. It carries deep time's moment along, so the sketched globe goes from molten to the
 * first ocean as the clock passes it, and at its end, or closed, hands back to deep time playing
 * on through the aeons. The impact's date is the reader's choice of model (`impact=`).
 *
 * Not a layer: made beside the own-time service, as the start of deep time itself. From Theia's
 * approach the clock draws the impact and the Moon gathering (#180); the disc and Earth growing
 * before it come with #1219.
 */

import {
  APPROACH,
  FIRST_SOLIDS_MA,
  formationMa,
  formationScale,
  formationSeconds,
  HADEAN_END_MA,
} from '../../deepTime/formationClock';
import {
  DEFAULT_LAND_MODEL,
  DEFAULT_WATER_MODEL,
  IMPACTS,
  landShare,
  waterStrikesPassed,
  type ImpactModel,
  type LandModel,
  type WaterModel,
  type WaterStrike,
} from '../../deepTime/sketch';
import { EARTH_AGE_MA, type ViewState } from '../../state/viewState';
import type { Capabilities } from '../feature';
import type { OwnTimeEvent } from '../ownTime';
import { DEFAULT_THEIA_MODEL, THEIA_CHOICES, type TheiaModel } from '../../deepTime/theia';
import { COOLING_CHOICES, DEFAULT_COOLING_MODEL, type CoolingModel } from '../../deepTime/cooling';
import { DEFAULT_GROWTH_MODEL, earthRadius, type GrowthModel } from '../../deepTime/growth';
import { outgassing, RAIN_YEARS, surfaceAt, type Surface } from './coolingModel';
import { boilingStrike, BOILINGS } from './oceanBoiling';
import { inView, strikeSpec } from '../../deepTime/waterStrike';
import type { ImpactSpec } from '../../globe/impactAnimation';
import { coolingSkin } from './coolingSkin';
import { discLayer } from './discLayer';
import { growthLayer } from './growthLayer';
import { impactLayer } from './impactLayer';
import { IMPACT_DISTANCE, IMPACT_VIEW, RECEDED, RECEDED_DISTANCE } from './impactModel';
import { formationLingers, formationPhases } from './phases';
import { temperatureCharts } from './temperatureChart';

/** The formation clock's key, the one it is watched by. */
const FORMATION_KEY = 'formation';

/** How far out the camera stands while Earth grows, Earth radii: room for it to fill. */
const GROWTH_DISTANCE = 7;

/** At most this many icy strikes in a frame: a fast pace passes many at once. */
const STRIKES_PER_FRAME = 3;

/** Seconds in a year, and in a million. */
const YEAR = 365.25 * 86_400;
const MYR = 1e6 * YEAR;

/**
 * When the camera comes back in to watch Earth's surface cool (#1730), seconds after the impact:
 * once the Moon has been seen drawing away, before the crust closes over the melt.
 */
export const COOLING_CLOSE = 3e5 * YEAR;
/** How far out it stands then, Earth radii: the surface filling the view, the globe's edge in it. */
export const COOLING_DISTANCE = 3.4;

/** What the clock draws to illustrate, not measure. */
const DRAWN =
  'Illustration: Earth grows as the model on the rail has it, thinning the swarm round it, whose pieces are drawn far larger than they were; the impact goes as the scenario on the rail has it, its sizes, speed and distances from the papers, the paths, glow and turning invented. The faint circle is the Roche limit, inside which Earth’s tides kept the leftover disc from gathering into a moon. White is hottest; the Moon greys as it crusts. Earth’s cooling is drawn close up: the melt, its crust, the steam and the ocean’s patches are invented in shape, its stages timed from the papers; the rain, a few thousand years, is drawn over a second or so. Where the water is Earth’s own, steam vents from the melt in plumes; where delivered, icy bodies land on the ocean in puffs of steam, as many as drawn, not counted. Two impacts boil the ocean away, at invented dates, each played over a few seconds as the clock passes it. The clock slows at its key moments to be read; the slider and dates keep their true scale.';

/**
 * Where the camera stands, Earth radii, `seconds` after the impact: close enough to see the Moon
 * gather; back again once it has drawn away; then in close to Earth to watch it cool (#1730).
 */
export function standOff(seconds: number): number {
  if (seconds < RECEDED) return IMPACT_DISTANCE;
  return seconds < COOLING_CLOSE ? RECEDED_DISTANCE : COOLING_DISTANCE;
}

/** Once the ocean has first rained out, Ma, for an impact at `impactMa` freezing as `cool` has it. */
function oceanMa(impactMa: number, cool: CoolingModel): number {
  return formationMa(impactMa, (COOLING_CHOICES[cool].years + RAIN_YEARS) * YEAR);
}

/** The delivered water's icy strikes the clock plays: after the ocean, on the side in view. */
function icyPassed(from: number, to: number, ocean: number): readonly WaterStrike[] {
  return waterStrikesPassed(from, to).filter(
    (strike) => strike.ma < ocean && inView(strike, IMPACT_VIEW),
  );
}

/**
 * When the first icy strike lands on the ocean, seconds after an impact at `impactMa`, for the
 * clock to linger at (#1732); null if none does.
 */
export function firstIcyStrike(impactMa: number, cool: CoolingModel): number | null {
  const [first] = icyPassed(impactMa, HADEAN_END_MA, oceanMa(impactMa, cool));
  return first === undefined ? null : formationSeconds(impactMa, first.ma);
}

/**
 * The strikes on the clock, played by `play` as the clock passes them: the delivered water's
 * icy strikes once the ocean has rained out, on the side in view (#1731), deep time no longer
 * playing through them; and the impacts that boil the ocean, whatever the water (#1732). None
 * played backwards, or for a reader who asks for less motion. Each frame it says which boiling
 * impact was last passed, for the skin to boil the ocean: none once moved back before it.
 */
export function icyStrikes(
  impactMa: number,
  cool: CoolingModel,
  water: WaterModel,
  play: (spec: ImpactSpec) => void,
  lessMotion: boolean,
): (seconds: number) => number | null {
  const ocean = oceanMa(impactMa, cool);
  // Deep time's moment at the frame before: the strikes since are passed.
  let last: number | null = null;
  // The boiling impact last passed, while the clock stays after it.
  let boil: number | null = null;
  const strike = (from: number, ma: number): void => {
    BOILINGS.forEach((boiling, index) => {
      if (boiling.ma > from || boiling.ma <= ma) return;
      play(boilingStrike(boiling));
      boil = index;
    });
    if (water !== 'delivered') return;
    const passed = icyPassed(from, ma, ocean);
    for (const icy of passed.slice(-STRIKES_PER_FRAME)) play(strikeSpec(icy));
  };
  return (seconds) => {
    const ma = formationMa(impactMa, seconds);
    const from = last;
    last = ma;
    // Moved back before it, it is undone.
    if (boil !== null && ma > (BOILINGS[boil]?.ma ?? 0)) boil = null;
    if (!lessMotion && from !== null && ma < from) strike(from, ma);
    return boil;
  };
}

/**
 * Earth's surface `seconds` after an impact at `impactMa`, as the rail's answers have it, and
 * its land; none before. Earth's own water vents from it (#1732).
 */
export function coolingAt(
  impactMa: number,
  answers: { readonly cool: CoolingModel; readonly land: LandModel; readonly water: WaterModel },
  seconds: number,
): { readonly surface: Surface; readonly land: number } | null {
  const cooled = surfaceAt(seconds / YEAR, COOLING_CHOICES[answers.cool].years);
  if (cooled === null) return null;
  const vented = answers.water === 'inherited' ? outgassing(cooled) : cooled;
  return { surface: vented, land: landShare(answers.land, formationMa(impactMa, seconds)) };
}

/**
 * Earth and the Moon forming, for an impact as `model` dates it, Earth growing before it as
 * `growth` has it (#1219).
 */
export function formationEvent(
  model: ImpactModel,
  growth: GrowthModel = DEFAULT_GROWTH_MODEL,
  theia: TheiaModel = DEFAULT_THEIA_MODEL,
  land: LandModel = DEFAULT_LAND_MODEL,
  cool: CoolingModel = DEFAULT_COOLING_MODEL,
  water: WaterModel = DEFAULT_WATER_MODEL,
): OwnTimeEvent {
  const impactMa = IMPACTS[model].ma;
  const { hit } = THEIA_CHOICES[theia];
  // Millions of years from the first solids to the impact.
  const before = FIRST_SOLIDS_MA - impactMa;
  const phases = formationPhases(impactMa, theia, cool);
  const icy = water === 'delivered' ? firstIcyStrike(impactMa, cool) : null;
  return {
    key: FORMATION_KEY,
    title: 'Earth and the Moon forming, in their own time',
    phases,
    proxies: temperatureCharts(impactMa),
    lingers: formationLingers(phases, icy),
    scale: formationScale(impactMa),
    offer: 'Watch Earth and the Moon form',
    drawn: DRAWN,
    // Its zero, the impact: the header counts from it, not from where play started.
    ma: impactMa,
    deep: {
      maAt: (seconds) => formationMa(impactMa, seconds),
      secondsAt: (ma) => formationSeconds(impactMa, ma),
    },
    play(tools) {
      const on = tools.strikes.on;
      on.dataset['formationClock'] = model;
      on.dataset['formationGrowth'] = growth;
      on.dataset['formationTheia'] = theia;
      on.dataset['formationCooling'] = cool;
      const impact = tools.layer(impactLayer);
      const size = tools.layer(growthLayer);
      const disc = tools.layer(discLayer);
      const cooling = tools.layer(coolingSkin);
      // Drawn back once, as Theia comes in, to see the Moon's orbit whole.
      let framed = false;
      let standing: number | null = null;
      // Opened before it, stood back so Earth is seen to grow against a still frame (#1219).
      let opened = false;
      const strikes = icyStrikes(
        impactMa,
        cool,
        water,
        (spec) => tools.strikes.playImpact(spec),
        window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      );
      return {
        at(seconds) {
          if (!opened && seconds < -APPROACH) tools.strikes.zoomTo(GROWTH_DISTANCE);
          opened = true;
          const drawn = seconds >= -APPROACH;
          if (drawn && !framed) tools.strikes.flyTo(IMPACT_VIEW);
          framed ||= drawn;
          const distance = standOff(seconds);
          if (drawn && distance !== standing) tools.strikes.zoomTo(distance);
          if (drawn) standing = distance;
          impact.update(drawn ? { seconds, hit } : null);
          // The proto-Earth's size until Theia strikes; whole after.
          const myr = before + seconds / MYR;
          size.update(seconds < 0 ? earthRadius(growth, myr, hit.protoEarth) : null);
          // The disc round it until Theia comes in.
          disc.update(drawn ? null : { myr, growth });
          const boil = strikes(seconds);
          const surface = coolingAt(impactMa, { cool, land, water }, seconds);
          cooling.update(surface === null ? null : { ...surface, boil });
        },
        end() {
          impact.update(null);
          size.update(null);
          disc.update(null);
          cooling.update(null);
          delete on.dataset['formationClock'];
          delete on.dataset['formationGrowth'];
          delete on.dataset['formationTheia'];
          delete on.dataset['formationCooling'];
        },
      };
    },
  };
}

/**
 * Whether the formation clock opens now: deep time has just started playing (it was not a moment
 * before), from anywhere in the Hadean, which the clock now runs to (#1731), and the reader has
 * not asked for less motion. From after the impact it opens where play started.
 */
export function opensFormation(
  was: boolean,
  playing: boolean,
  ma: number | null,
  lessMotion: boolean,
): boolean {
  return !was && playing && !lessMotion && ma !== null && ma > HADEAN_END_MA;
}

export interface Formation {
  /** Deep time's moment and playing, seen each time the features are shown. */
  show(state: ViewState): void;
  /**
   * Open the clock now, as a milestone's card asks (#1218): from the moment shown if it is before
   * the impact, else from the start, the first solids. Whether it opened: not outside deep time.
   */
  watch(state: ViewState): boolean;
}

export function createFormation(
  lent: Pick<Capabilities, 'ownTime' | 'timeline'>,
  lessMotion: () => boolean,
): Formation {
  // Whether deep time was playing when last seen.
  let was = false;
  return {
    show(state) {
      const playing = lent.timeline.playing();
      // Less motion is asked only as play starts.
      const opens = !was && playing && opensFormation(was, playing, state.ma, lessMotion());
      was = playing;
      if (opens && state.ma !== null)
        lent.ownTime.watch(
          formationEvent(
            state.impact,
            state.growth,
            state.theia,
            state.land,
            state.cooling,
            state.water,
          ),
          state.ma,
        );
    },
    watch(state) {
      if (state.ma === null) return false;
      const ma = state.ma > IMPACTS[state.impact].ma ? state.ma : EARTH_AGE_MA;
      lent.ownTime.watch(
        formationEvent(
          state.impact,
          state.growth,
          state.theia,
          state.land,
          state.cooling,
          state.water,
        ),
        ma,
      );
      return true;
    },
  };
}
