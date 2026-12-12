/**
 * What the Sturtian's and the Marinoan's clocks say happened, and when (#1548): counted from when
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

/** The phases both glaciations share: the runaway, the freeze, the melt, the mixing. */
interface Shared {
  readonly runaway: EventPhase;
  readonly freeze: EventPhase;
  readonly melt: EventPhase;
  readonly mixing: EventPhase;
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
    melt: phase(
      'melt',
      length,
      'The melt: in about 2,000 years',
      'Once the tropical ocean opens, the darker water takes in sunlight, and the ice line runs back toward the poles in some 2,000 years, in Hyde et al.’s model as Hoffman et al. read it. Under all that CO₂, a hothouse follows.',
      ['hoffman2017', 'hyde2000'],
    ),
    mixing: phase(
      'mixing',
      length + MELT,
      'A fresh, hot sea over a cold one',
      'The meltwater lies over the salty, cold deep ocean as a fresh, hot layer; the two take 10,000 to 100,000 years to mix, about 50,000 at best estimate, and as the deep warms the sea rises 40 to 50 metres more. Carbonate settles over the glacial deposits worldwide: a flood of weathering into the sea (Hoffman & Schrag), and formed mostly in fresh water (Yang et al.).',
      ['yang2017', 'hoffmanSchrag2002'],
    ),
  };
}

/** The Sturtian's phases: the Franklin province erupting as it began, the algae after. */
function sturtian(length: number): EventPhase[] {
  const { runaway, freeze, melt, mixing } = shared(length);
  return [
    phase(
      'franklin',
      -100 * KYR,
      'Lavas near the equator',
      'The Franklin province erupts over perhaps more than 3 million km², near the equator, dated 716.33 ± 0.54 million years ago. How it set the ice off is argued: fresh basalt weathering fast and drawing down CO₂ (Cox et al.), sulfur haze reflecting sunlight (Macdonald & Wordsworth), or little CO₂ from the mid-ocean ridges as well (Dutkiewicz et al.).',
      ['macdonald2010', 'hoffman2017', 'cox2016', 'macdonaldWordsworth2017', 'dutkiewicz2024'],
    ),
    runaway,
    freeze,
    phase(
      'long',
      length / 2,
      'Nearly as long as the Cenozoic',
      'The Sturtian lasts 57 to 59 million years, dated by rhenium–osmium on three continents. Why so long is argued: little CO₂ from the mid-ocean ridges (Dutkiewicz et al.) is one answer.',
      ['hoffman2017', 'rooney2015', 'dutkiewicz2024'],
    ),
    melt,
    mixing,
    phase(
      'algae',
      length + MYR,
      'The rise of algae',
      'Between the Sturtian and the Marinoan, 659 to 645 million years ago, algae rise to dominate the seas, perhaps fed by nutrients the melt washed in: a new food web, a step toward animals.',
      ['brocks2017'],
    ),
  ];
}

/** The Marinoan's phases: its loosely dated start, the sea rising fast, the oxygen after. */
function marinoan(length: number): EventPhase[] {
  const { runaway, freeze, melt, mixing } = shared(length);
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
      'Ash beds in its deposits show it lasted at least 4 million years, with at least some open water at times 4 million years before its end (Prave et al.); 3 to 15 million years in Hoffman et al.’s reading of the dates.',
      ['prave2016', 'hoffman2017'],
    ),
    melt,
    phase(
      'sea',
      length + RETREAT,
      'The sea rises fast',
      'In South Australia, ripples in the Elatina Formation show the sea rising 0.2 to 0.27 metres a year as the ice melted.',
      ['myrow2018'],
    ),
    mixing,
    phase(
      'oxygen',
      length + 2 * MYR,
      'Oxygen in the seas',
      'Soon after the Marinoan, about 635 to 630 million years ago, the oceans gain oxygen; the Ediacaran’s large life follows.',
      ['sahoo2012'],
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
 * How far the ice reaches at `seconds` since it began to spread, 0 (none) to 1 (as far as the
 * chosen snowball goes): spreading over `SPREAD`, held, then retreating over `RETREAT`.
 */
export function iceReach(length: number, seconds: number): number {
  if (seconds <= 0) return 0;
  if (seconds < SPREAD) return seconds / SPREAD;
  if (seconds <= length) return 1;
  return Math.max(0, 1 - (seconds - length) / RETREAT);
}
