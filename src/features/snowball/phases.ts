/**
 * What the Sturtian's and the Marinoan's clocks say happened, and when (#1548), and how each
 * broke (#1549): counted from when
 * the ice began to spread, each phase from the time its studies place it, with those studies;
 * where they disagree, each side. The ice is drawn spreading over 10,000 years, an assumption,
 * and melting over 2,000, as Hoffman et al. (2017) read Hyde et al.'s (2000) model.
 *
 * Pure.
 */

import { lastedSeconds, MELT, SPREAD } from '../../deepTime/snowballClock';
import { phase, type EventPhase } from '../ownTime';
import { glaciationOf, type Glaciation, type GlaciationId } from './glaciations';

const YEAR = 365.25 * 86_400;
const KYR = 1000 * YEAR;
const MYR = 1000 * KYR;
/** How long the ice line takes to retreat once the tropics open: ~2,000 years (Hoffman 2017). */
export const RETREAT = 2 * KYR;

/** How long a glaciation lasted on its clock, seconds: from its dates on the milestone. */
export function lasted(glaciation: Glaciation): number {
  return lastedSeconds(glaciation.began, glaciation.ended);
}

/**
 * The phases both glaciations share: the runaway, the freeze, how much CO₂ it took, the dust, the
 * melt, the mixing, the cap carbonates, and the hothouse drawn down (#1549).
 */
interface Shared {
  readonly runaway: EventPhase;
  readonly freeze: EventPhase;
  readonly threshold: EventPhase;
  readonly dust: EventPhase;
  readonly melt: EventPhase;
  readonly mixing: EventPhase;
  readonly caps: EventPhase;
  readonly after: EventPhase;
}

function shared(length: number): Shared {
  return {
    runaway: phase(
      'runaway',
      0,
      'The ice runs away',
      'Past a point, ice reflecting sunlight cools Earth further, and the ice runs to the equator: the oceans freeze over, in the hard snowball, or nearly. How fast it spread is not measured; it is drawn over 10,000 years.',
      ['budyko1969', 'hoffman2017'],
    ),
    freeze: phase(
      'freeze',
      SPREAD,
      'The long freeze: CO₂ builds under the ice',
      'With the land frozen and dry, rock barely weathers, and weathering is what takes CO₂ out of the air. Volcanoes go on adding it, over millions to tens of millions of years, until the greenhouse is strong enough to overcome the ice’s brightness.',
      ['hoffman2017', 'hoffmanSchrag2002'],
    ),
    threshold: phase(
      'threshold',
      length * 0.8,
      'How much CO₂ it took is argued',
      'Today’s air holds about 0.0004 bar of CO₂. In [Pierrehumbert](pierrehumbert2005)’s model the ice is still nearly 30 °C short of melting at 0.2 bar; [Le Hir et al.](leHir2008)’s needs 0.29 bar, and the seafloor takes CO₂ up so fast that it might never get there. Clouds the early models missed cut the CO₂ needed 10 to 100 times ([Abbot et al.](abbot2012)): proxies and models put the end at 0.01 to 0.1 bar, and [Hoffman et al.](hoffman2017) find the melt no longer a puzzle.',
      ['pierrehumbert2004', 'pierrehumbert2005', 'leHir2008', 'abbot2012', 'hoffman2017'],
    ),
    dust: phase(
      'dust',
      length - 10 * KYR,
      'Dust darkens the ice',
      'As the ice flows, dust and volcanic ash may gather on its surface in the tropics, darkening it so it takes in more sunlight: in models that melts a snowball at 0.01 to 0.1 bar ([Abbot & Pierrehumbert](abbotPierrehumbert2010); [Le Hir et al. 2010](leHir2010)), and dust in the air warms it too ([Abbot & Halevy](abbotHalevy2010)). Dark dust may have sunk into pans of meltwater, oases for life ([Hoffman 2016](hoffman2016)).',
      ['abbotPierrehumbert2010', 'leHir2010', 'abbotHalevy2010', 'hoffman2016'],
    ),
    melt: phase(
      'melt',
      length,
      'The melt: in about 2,000 years',
      'Once the tropical ocean opens, the darker water takes in sunlight, and the ice line runs back toward the poles in some 2,000 years, in [Hyde et al.](hyde2000)’s model as [Hoffman et al.](hoffman2017) read it. Under all that CO₂, a hothouse follows.',
      ['hoffman2017', 'hyde2000'],
    ),
    mixing: phase(
      'mixing',
      length + MELT,
      'A fresh, hot sea over a cold one',
      'The meltwater lies over the salty, cold deep ocean as a fresh, hot layer; the two take 10,000 to 100,000 years to mix, about 50,000 at best estimate, and as the deep warms the sea rises 40 to 50 metres more ([Yang et al.](yang2017)).',
      ['yang2017'],
    ),
    caps: phase(
      'caps',
      length + 20 * KYR,
      'Cap carbonates, read two ways',
      'Worldwide, a layer of carbonate lies straight on the glacial deposits. In one reading, the hothouse weathers the land hard and washes a flood of alkalinity into the sea ([Hoffman & Schrag](hoffmanSchrag2002)). In another, a fresh plume of meltwater covers the oceans for a thousand years or more and microbes lay the carbonate down in it ([Shields](shields2005)); [Yang et al.](yang2017) too find it formed mostly in fresh water. [Le Hir et al.](leHir2009) find weathering of the land alone too slow to supply it all during the melt.',
      ['hoffmanSchrag2002', 'shields2005', 'yang2017', 'leHir2009'],
    ),
    after: phase(
      'after',
      length + 300 * KYR,
      'A hothouse, drawn down slowly',
      'With the ice gone and the CO₂ still there, the seas warm: about 40 °C at the poles and 60 °C at the equator in the meltwater, in the models [Hoffman et al.](hoffman2017) cite. Weathering then draws the CO₂ down, but slowly: in some 10 million years in their reading, millions at least, as rain and runoff barely rise ([Le Hir et al. 2009](leHir2009)).',
      ['hoffman2017', 'leHir2009'],
    ),
  };
}

/** The Sturtian's phases: the Franklin province erupting as it began, the algae after. */
function sturtian(length: number): EventPhase[] {
  const { runaway, freeze, threshold, dust, melt, mixing, caps, after } = shared(length);
  return [
    phase(
      'franklin',
      -100 * KYR,
      'Lavas near the equator',
      'The Franklin province erupts over perhaps more than 3 million km², near the equator, dated 716.33 ± 0.54 million years ago. How it set the ice off is argued: fresh basalt weathering fast and drawing down CO₂ ([Cox et al.](cox2016)), sulfur haze reflecting sunlight ([Macdonald & Wordsworth](macdonaldWordsworth2017)), or little CO₂ from the mid-ocean ridges as well ([Dutkiewicz et al.](dutkiewicz2024)).',
      ['macdonald2010', 'hoffman2017', 'cox2016', 'macdonaldWordsworth2017', 'dutkiewicz2024'],
    ),
    runaway,
    freeze,
    phase(
      'long',
      length / 2,
      'Nearly as long as the Cenozoic',
      'The Sturtian lasts 57 to 59 million years, dated by rhenium–osmium on three continents. Why so long is argued: little CO₂ from the mid-ocean ridges ([Dutkiewicz et al.](dutkiewicz2024)) is one answer.',
      ['hoffman2017', 'rooney2015', 'dutkiewicz2024'],
    ),
    threshold,
    dust,
    melt,
    mixing,
    caps,
    phase(
      'evidence',
      length + 50 * KYR,
      'What the rocks say of the CO₂',
      'Less than for the Marinoan: boron isotopes show no sign of very high CO₂ after the Sturtian ([Kasemann et al. 2010](kasemann2010)), and nearly all the evidence for high CO₂ comes from the Marinoan, whose rocks keep it better. [Hoffman et al.](hoffman2017) see no reason the Sturtian needed less to end.',
      ['kasemann2010', 'hoffman2017'],
    ),
    after,
    phase(
      'algae',
      length + MYR,
      'The rise of algae',
      'Between the Sturtian and the Marinoan, 659 to 645 million years ago, algae rise to dominate the seas, perhaps fed by nutrients the melt washed in: a new food web, a step toward animals.',
      ['brocks2017'],
    ),
    phase(
      'again',
      length + 5 * MYR,
      'Why it happened again',
      'Hypotheses only. If weathering is held back by how much fresh rock is exposed, CO₂ takes more than 10 million years to settle, and a model with the ice’s brightness swings in and out of glaciation on that time scale ([Mills et al.](mills2011)); the 10 to 20 million years between the Sturtian and the Marinoan match it, [Hoffman et al.](hoffman2017) note.',
      ['mills2011', 'hoffman2017'],
    ),
  ];
}

/** The Marinoan's phases: its loosely dated start, the sea rising fast, the oxygen after. */
function marinoan(length: number): EventPhase[] {
  const { runaway, freeze, threshold, dust, melt, mixing, caps, after } = shared(length);
  return [
    phase(
      'start',
      -100 * KYR,
      'Ice again, 9 to 19 million years on',
      'The Marinoan’s start is only loosely dated: after 651.69 million years ago in Death Valley, before an ash bed of 639.29 inside its deposits in Namibia. No trigger is agreed. The clock counts from the milestone’s 649.9.',
      ['nelson2020', 'prave2016', 'hoffman2017'],
    ),
    runaway,
    freeze,
    phase(
      'long',
      length / 2,
      'At least 4 million years',
      'Ash beds in its deposits show it lasted at least 4 million years, with at least some open water at times 4 million years before its end ([Prave et al.](prave2016)); 3 to 15 million years in [Hoffman et al.](hoffman2017)’s reading of the dates.',
      ['prave2016', 'hoffman2017'],
    ),
    threshold,
    dust,
    melt,
    phase(
      'sea',
      length + RETREAT,
      'The sea rises fast',
      'In South Australia, ripples in the Elatina Formation show the sea rising 0.2 to 0.27 metres a year as the ice melted.',
      ['myrow2018'],
    ),
    mixing,
    caps,
    phase(
      'evidence',
      length + 50 * KYR,
      'What the rocks say of the CO₂',
      'Barite in the Marinoan’s cap carbonate points to CO₂ at its highest in 750 million years, or to a large burst of methane ([Bao et al.](bao2008)). Boron isotopes show the sea turning acid as it ended ([Kasemann et al. 2005](kasemann2005), [2010](kasemann2010)). Iridium from cosmic dust that gathered on the ice says it lasted at least 3 million years, most likely 12 ([Bodiselitsch et al.](bodiselitsch2005)).',
      ['bao2008', 'kasemann2005', 'kasemann2010', 'bodiselitsch2005'],
    ),
    after,
    phase(
      'oxygen',
      length + 2 * MYR,
      'Oxygen in the seas',
      'Soon after the Marinoan, about 635 to 630 million years ago, the oceans gain oxygen; the Ediacaran’s large life follows.',
      ['sahoo2012'],
    ),
    phase(
      'never',
      length + 6 * MYR,
      'Why never again',
      'Why snowballs did not come back after these is unresolved. One proposal: oxygen rising, in the air and in the deep sea, helped keep them from starting ([Tziperman et al.](tziperman2011)).',
      ['tziperman2011'],
    ),
  ];
}

/** A glaciation's phases on its clock. */
export function phasesOf(id: GlaciationId): readonly EventPhase[] {
  const length = lasted(glaciationOf(id));
  return id === 'sturtian' ? sturtian(length) : marinoan(length);
}

/** Its key moments, where play lingers to be read: the runaway, the melt, the sea's mixing. */
export function lingersOf(id: GlaciationId): readonly number[] {
  const length = lasted(glaciationOf(id));
  return [0, length, length + MELT];
}

/**
 * How dusty the ice is at `seconds` (#1567), 0–1: none until halfway through the freeze, rising
 * to the melt, as models gather dust while CO₂ builds (Abbot & Pierrehumbert 2010); an
 * illustration, as deep time's sketch draws it.
 */
export function iceDust(length: number, seconds: number): number {
  const t = Math.min(1, Math.max(0, (seconds / length - 0.5) / 0.5));
  return t * t * (3 - 2 * t);
}

/**
 * How far the ice reaches at `seconds` since it began to spread, 0 (none) to 1 (as far as the
 * chosen snowball goes): spreading over `SPREAD`, held, then retreating over `RETREAT`.
 */
export function iceReach(length: number, seconds: number): number {
  if (seconds <= 0) return 0;
  if (seconds < SPREAD) return seconds / SPREAD;
  if (seconds <= length) return 1;
  return Math.max(0, 1 - (seconds - length) / RETREAT);
}
