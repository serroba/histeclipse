/**
 * Earth's surface cooling after the giant impact (#1730), for the formation clock to draw close
 * up: how much of it is still open melt, how hot its crust's cracks glow, how thick the steam
 * over it is, how much of the ocean has rained out, and how hot that ocean still is.
 *
 * The magma ocean freezes under a steam atmosphere that holds its heat in; once its surface has
 * frozen, the steam rains out into a hot ocean under thick carbon dioxide, which cools as the
 * carbon dioxide is drawn down into the rocks. How long each stage takes is argued: here the
 * stages are spaced from one model's moment the surface freezes, `freezeYears`, by default
 * Lebrun et al. (2013)'s 1.5 million years, the moment the deep sketch also turns to ocean.
 *
 * Every stage eases in over log time, as the clock runs: a tenfold drawn as long as the next.
 *
 * Pure.
 */

/** When the surface has frozen, years after the impact, by default: Lebrun et al. (2013). */
export const FREEZE_YEARS = 1.5e6;
/**
 * How long the steam takes to rain out once the surface has frozen, years: about 2.7 km of water
 * (the oceans, 270 bar of steam: Zahnle et al. 2010) at about a metre a year (Zahnle et al. 2007),
 * a few thousand years, as after an ocean-boiling impact (Sleep 2010).
 */
export const RAIN_YEARS = 3e3;
/**
 * When the ocean has cooled to mild temperatures, years after the impact, as the carbon dioxide
 * is drawn down into the mantle: argued, from about ten to over a hundred million years (Zahnle et
 * al. 2007; Sleep 2010); drawn at twenty.
 */
export const MILD_YEARS = 2e7;

export interface Surface {
  /** Share of the surface still open melt, 0–1: the rest is crust. */
  readonly melt: number;
  /** How hot the crust's cracks glow, 0–1. */
  readonly heat: number;
  /** How thick the steam and cloud over it, 0–1. */
  readonly steam: number;
  /** Share of the ocean rained out, 0–1. */
  readonly ocean: number;
  /** How hot that ocean still is, 0–1: 1 just rained out, 0 mild. */
  readonly warmth: number;
  /**
   * How strongly steam vents from the melt and the young crust, 0–1: the water outgassing from
   * Earth's own rock (#1732). Drawn only where the water is Earth's own; 0 from `surfaceAt`.
   */
  readonly outgas: number;
  /** Which stage it is in, to be told by: `boiled` while an impact has boiled the ocean away. */
  readonly stage: 'magma' | 'crust' | 'rain' | 'ocean' | 'boiled';
}

/** 0 before `from`, 1 after `to`, eased between, both in log years. */
function ease(years: number, from: number, to: number): number {
  const t = (Math.log10(years) - Math.log10(from)) / (Math.log10(to) - Math.log10(from));
  const clamped = Math.min(1, Math.max(0, t));
  return clamped * clamped * (3 - 2 * clamped);
}

/**
 * The surface `years` after the impact, its surface frozen at `freezeYears`. Before the impact,
 * or at it, null: the impact's own drawing has the globe then.
 */
export function surfaceAt(years: number, freezeYears = FREEZE_YEARS): Surface | null {
  if (!(years > 0)) return null;
  // The surface stays molten while the magma ocean freezes from below; the crust gathers over
  // its last tenfold.
  const crust = ease(years, freezeYears / 10, freezeYears);
  const rainEnd = freezeYears + RAIN_YEARS;
  const ocean = years <= freezeYears ? 0 : Math.min(1, (years - freezeYears) / RAIN_YEARS);
  // The steam thickens as the vapour from the impact gives way to a steam atmosphere, and rains
  // out with the ocean, leaving a haze of carbon dioxide that thins as it is drawn down.
  const thickening = ease(years, 1, 100);
  const left = 0.45 - 0.3 * ease(years, rainEnd, MILD_YEARS);
  const steam = years <= freezeYears ? 0.55 + 0.45 * thickening : 1 - (1 - left) * ocean;
  const stage =
    crust < 0.02 ? 'magma' : years <= freezeYears ? 'crust' : ocean < 1 ? 'rain' : 'ocean';
  return {
    melt: 1 - crust,
    // The cracks dim as the crust thickens, out by the time the ocean is over it.
    heat: 1 - ease(years, freezeYears / 3, rainEnd),
    steam,
    ocean,
    warmth: 1 - ease(years, rainEnd, MILD_YEARS),
    outgas: 0,
    stage,
  };
}

/**
 * `surface` with Earth's own water venting from it (#1732): as strong as the melt and the young
 * crust's heat, while the steam has yet to rain out. The magma ocean releases its water as it
 * freezes (Elkins-Tanton 2008; Hamano et al. 2013).
 */
export function outgassing(surface: Surface): Surface {
  return { ...surface, outgas: (1 - surface.ocean) * Math.max(surface.melt, 0.6 * surface.heat) };
}
