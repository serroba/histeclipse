/**
 * The universe's own clock (#1950): its age, from the oldest light we can see to today, on a
 * logarithmic axis, so the first million years get as much room as the last billions; and the
 * marks along it, each dated from its source through the expansion model. Pure.
 */

import {
  CMB_AGE,
  LAST_SCATTERING_Z,
  OMEGA_MATTER,
  OMEGA_RADIATION,
  TODAY,
  ageAtScale,
  expansionAt,
} from '../astro/expansion';
import { FIRST_SOLIDS_MA } from './formationClock';

/** The axis runs from the oldest light (the expansion table's first age) to today, Gyr. */
export const COSMIC_START = CMB_AGE;
export const COSMIC_END = TODAY;

const SPAN = Math.log(COSMIC_END / COSMIC_START);

/** Where `ageGyr` lies along the axis, 0 at the oldest light to 1 today. */
export function cosmicFraction(ageGyr: number): number {
  const age = Math.min(COSMIC_END, Math.max(COSMIC_START, ageGyr));
  return Math.log(age / COSMIC_START) / SPAN;
}

/** The age, Gyr, at `fraction` along the axis. */
export function cosmicAgeAt(fraction: number): number {
  const f = Math.min(1, Math.max(0, fraction));
  return f >= 1 ? COSMIC_END : COSMIC_START * Math.exp(f * SPAN);
}

/** How far the clock moves on in a second of playing while a light is followed on its way to us
 * (`features/milkyWay/light/`), Gyr. */
export const LIGHT_PACE = 0.6;

/** The age, Gyr, of light seen today at redshift `z`. */
function ageAtRedshift(z: number): number {
  return ageAtScale(1 / (1 + z));
}

/** A mark along the clock: what happened, when, and whose figure dates it. */
export interface CosmicMark {
  readonly id: string;
  /** A sky landmark that appears at exactly this stop. */
  readonly landmarkId?: string;
  /** Its name on the clock. */
  readonly label: string;
  /** Gyr after the Big Bang. */
  readonly ageGyr: number;
  /** What it was, with its sources as citations. */
  readonly about: string;
}

/**
 * Dark energy's density stays the same as space grows while matter thins out, so it takes over
 * where the two are equal: a³ = Ωm / ΩΛ, in a flat universe ΩΛ = 1 − Ωm − Ωr.
 */
const DARK_ENERGY_SCALE = Math.cbrt(OMEGA_MATTER / (1 - OMEGA_MATTER - OMEGA_RADIATION));

/**
 * The expansion stops slowing and starts to speed up earlier, where dark energy's push equals
 * matter's pull, which is twice as strong for the same density: a³ = Ωm / 2ΩΛ (#1986).
 */
const SPEED_UP_SCALE = Math.cbrt(OMEGA_MATTER / (2 * (1 - OMEGA_MATTER - OMEGA_RADIATION)));

/** The marks, in order of age. */
export const COSMIC_MARKS: readonly CosmicMark[] = [
  {
    id: 'oldest-light',
    label: 'Oldest light',
    ageGyr: COSMIC_START,
    about: `The universe turns transparent and light first travels freely, over some tens of thousands of years around redshift ${String(LAST_SCATTERING_Z)} ([Planck](planck2018Cosmology)). It is the oldest light we can see, from when the universe was about 1,100 times smaller than today. The dark ages follow, until the first stars light.`,
  },
  {
    id: 'earliest-galaxy',
    landmarkId: 'mom-z14',
    label: 'Earliest galaxy confirmed',
    ageGyr: ageAtRedshift(14.44),
    about:
      'MoM-z14, the most distant galaxy whose distance has been measured from its spectrum, at redshift 14.44 ([Naidu et al. 2026](naidu2026MomZ14)). No earlier galaxy has yet had its distance confirmed by a spectrum, though fainter candidates seen only in images may be older; the next, JADES-GS-z14-0, follows at 14.1793 ([Schouws et al. 2025](schouws2025Jades)). Webb’s earliest galaxies appear on the sky as their light leaves them.',
  },
  {
    id: 'reionization',
    label: 'Gas lit up',
    ageGyr: ageAtRedshift(7.7),
    about:
      'Half the hydrogen between the galaxies has been split into ions by the first stars’ and galaxies’ ultraviolet light: redshift 7.7 ± 0.7, about 690 million years ([Groom & Scott](pdgAstroConstants), from [Planck](planck2018Cosmology)). The dark ages are long over.',
  },
  {
    id: 'speed-up',
    label: 'Expansion speeds up',
    ageGyr: ageAtScale(SPEED_UP_SCALE),
    about:
      'Dark energy’s push overcomes matter’s pull, and the stretching of space stops slowing and starts to speed up: at redshift 0.656 ± 0.018, about 7.7 billion years ([Groom & Scott](pdgAstroConstants)).',
  },
  {
    id: 'sun-forms',
    label: 'Sun forms',
    ageGyr: TODAY - FIRST_SOLIDS_MA / 1000,
    about:
      'The Sun and its planets begin to form: the Solar System’s first solids condense 4,567.3 million years ago ([Connelly et al. 2012](connelly2012)).',
  },
  {
    id: 'dark-energy',
    label: 'Dark energy takes over',
    ageGyr: ageAtScale(DARK_ENERGY_SCALE),
    about:
      'From here dark energy outweighs matter, by the densities in the [Planck](planck2018Cosmology) model this clock follows; the stretching of space has been speeding up since about 7.7 billion years. The clock keeps dark energy’s density fixed.',
  },
  {
    id: 'today',
    label: 'Today',
    ageGyr: COSMIC_END,
    about:
      'Today: each galaxy placed at its present distance, from its redshift, though we see it as it was when its light left.',
  },
];

/** A jump and its shared link use four significant figures. If that rounds down,
 * the stop must already be reached there. Keep the exact model age valid too. */
export function markThreshold(mark: CosmicMark): number {
  return Math.min(mark.ageGyr, cosmicAgeParam(mark.ageGyr));
}

/** The last mark reached at `ageGyr`. */
export function cosmicMarkAt(ageGyr: number): CosmicMark {
  let reached = COSMIC_MARKS[0];
  for (const mark of COSMIC_MARKS) if (markThreshold(mark) <= ageGyr * (1 + 1e-9)) reached = mark;
  if (reached === undefined) throw new Error('No cosmic marks');
  return reached;
}

/** An age in words: "372,000 years", "290 million years", "9.2 billion years". */
export function formatCosmicAge(ageGyr: number): string {
  if (ageGyr < 0.001) {
    const thousands = Math.round(ageGyr * 1e6);
    return `${thousands.toLocaleString('en-GB')},000 years`;
  }
  if (ageGyr < 1) return `${String(Math.round(ageGyr * 1000))} million years`;
  return `${ageGyr.toFixed(1)} billion years`;
}

/** The age as the address keeps it: four significant figures. */
export function cosmicAgeParam(ageGyr: number): number {
  return Number(ageGyr.toPrecision(4));
}

const FIRST_GALAXY_MARK = COSMIC_MARKS.find((mark) => mark.id === 'earliest-galaxy');
const EARLIEST_GALAXY = FIRST_GALAXY_MARK ? markThreshold(FIRST_GALAXY_MARK) : 0.283;
/** By here most of the galaxies the surveys map are drawn whole. */
const GALAXIES_WHOLE = 2;

/**
 * While today's galaxies come in on the clock (#1986), what they are and are not: today's
 * galaxies, not their forming; null when none is drawn, all are, or they are drawn as observed.
 */
export function formedNote(ageGyr: number): string | null {
  const shown = galaxiesShown(ageGyr);
  if (shown <= 0 || shown >= 1) return null;
  return 'Today’s galaxies, placed where their matter was then, fade in for orientation, not to show them forming. Real galaxies began before the earliest one yet confirmed and kept growing for billions of years. The oldest light’s sphere fades only to make room: its light still arrives. “What we observe” shows the galaxies as we see them.';
}

/**
 * How much of today's galaxies to draw at `ageGyr`, 0 to 1. The catalogues give them as they
 * are now, so before the earliest galaxy seen none is drawn, and they come in over the first
 * two billion years. How they formed is #1953's to show; this only keeps today's galaxies out
 * of a time before them.
 */
export function galaxiesShown(ageGyr: number): number {
  if (ageGyr <= EARLIEST_GALAXY) return 0;
  if (ageGyr >= GALAXIES_WHOLE) return 1;
  return Math.log(ageGyr / EARLIEST_GALAXY) / Math.log(GALAXIES_WHOLE / EARLIEST_GALAXY);
}

/**
 * The observed past light cone at `ageGyr` (#1953): how far away today, in millions of
 * light-years, are the galaxies whose light we see left them then. As the clock runs this shell
 * sweeps in, from the oldest light to us today.
 */
export function lightConeMly(ageGyr: number): number {
  return 1000 * expansionAt(ageGyr).comoving;
}

/** What “What we observe” shows at `ageGyr` (#1953). */
export function observedNote(ageGyr: number): string {
  const gly = lightConeMly(ageGyr) / 1000;
  const away = gly >= 1 ? `${gly.toFixed(1)} billion` : `${String(Math.round(gly * 1000))} million`;
  return `What we observe: lit are the galaxies whose light we see left them now, a shell ${away} light-years away today, sweeping in as the clock runs. Farther ones, seen as they were earlier, stay faint; from nearer ones, the light we see has not left yet. Only the surveys’ points follow it: none is lit before the light of their farthest quasars left.`;
}

/** Space is drawn at least this big, relative to today: earlier, the view comes closer (#1951). */
const CLOSE_UNTIL_SCALE = 0.12;

/**
 * How many times closer the view comes at `ageGyr`, 1 from when space was an eighth of today's
 * size. Drawn at its true size the young universe would be a dot: at the oldest light it was
 * about 1,100 times smaller. The view comes closer instead, and says how much.
 */
export function cosmicCloser(ageGyr: number): number {
  return Math.max(1, CLOSE_UNTIL_SCALE / expansionAt(ageGyr).scale);
}

/** The words for coming `closer`, or null when the view is at its own size. */
export function closerWords(closer: number): string | null {
  if (closer < 1.05) return null;
  const times = closer < 10 ? closer.toFixed(1) : Math.round(closer).toLocaleString('en-GB');
  return `Seen ${times} times closer, so the part of the young universe we can now see fills the view.`;
}

/** The oldest light's temperature today, kelvin ([Fixsen 2009](fixsen2009Cmb)). */
export const CMB_TODAY_K = 2.7255;
/** The Draper point: below this, kelvin, a hot body gives off too little light to be seen. */
const DRAPER_K = 798;

/** The oldest light's temperature at `ageGyr`, kelvin: it cools as space stretches its waves. */
export function cmbTemperature(ageGyr: number): number {
  return CMB_TODAY_K / expansionAt(ageGyr).scale;
}

const LAST_SCATTERING_K = CMB_TODAY_K * (1 + LAST_SCATTERING_Z);

/**
 * How brightly the oldest light glows to the eye at `ageGyr`, 0 to 1: whole as it is set free,
 * nothing once it has cooled below the Draper point and the dark ages begin.
 */
export function cmbGlow(ageGyr: number): number {
  const kelvin = cmbTemperature(ageGyr);
  if (kelvin <= DRAPER_K) return 0;
  return Math.min(1, Math.log(kelvin / DRAPER_K) / Math.log(LAST_SCATTERING_K / DRAPER_K));
}

/**
 * The colour of a glowing body at `kelvin`, red, green and blue from 0 to 1: Tanner Helland's
 * fit to the blackbody colours, good from 1,000 to 40,000 kelvin and close enough below.
 */
export function blackbodyColour(kelvin: number): [number, number, number] {
  const t = kelvin / 100;
  const channel = (value: number) => Math.min(1, Math.max(0, value / 255));
  if (t > 66) {
    return [
      channel(329.698727446 * (t - 60) ** -0.1332047592),
      channel(288.1221695283 * (t - 60) ** -0.0755148492),
      1,
    ];
  }
  const green = channel(99.4708025861 * Math.log(t) - 161.1195681661);
  const blue = t <= 19 ? 0 : channel(138.5177312231 * Math.log(t - 10) - 305.0447927307);
  return [1, green, blue];
}

/** What the sphere of the oldest light is at `ageGyr`, with its sources as citations. */
export function cmbNote(ageGyr: number): string {
  const kelvin = cmbTemperature(ageGyr);
  const map =
    'The sphere is where the oldest light we see left from, mapped by [ESA/Planck and the Planck Collaboration](planckSmicaMap) ([Planck 2018 IV](planck2018Components)); its ripples, 1 part in 100,000 ([Smoot et al. 1992](smoot1992Cobe)), are shown far stronger.';
  if (ageGyr >= COSMIC_END) {
    return `${map} Today it arrives as microwaves at ${String(CMB_TODAY_K)} kelvin ([Fixsen 2009](fixsen2009Cmb)); with the galaxies lit, the sphere is no longer drawn.`;
  }
  const degrees = Math.round(kelvin).toLocaleString('en-GB');
  if (cmbGlow(ageGyr) > 0) {
    return `${map} At this age the whole universe, here too, is filled with this glow, at about ${degrees} kelvin and cooling as space stretches its light; the sphere marks only where the light reaching us today set off.`;
  }
  if (ageGyr < EARLIEST_GALAXY) {
    return `${map} At ${degrees} kelvin its light has cooled too far for the eye to see: the dark ages, from the oldest light until the first stars.`;
  }
  return `${map} Its light, at ${degrees} kelvin now infrared and then microwaves, still fills all of space; the sphere marks only where the light reaching us today set off.`;
}
