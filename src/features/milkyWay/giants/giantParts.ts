/** How each part of a giant black hole's close-up is known, for its card's chips (`../bodyModels.ts`,
 * `docs/giants.md`). Pure: no DOM. */

import type { Part } from '../../../closeUp/contract';
import type { FamousObject } from '../famousObjects';
import { darkAcross, type Giant, giantOf } from './giants';

const MADE: Readonly<Record<string, string>> = {
  'ton-618':
    'To every telescope it is a point of light. Close up, its disc of hot gas and the light bent round the black hole are worked out from its mass and from how much gas falls in, for one that does not spin ([Laor & Davis 2011](laorDavis2011)). Each cloud, the streaks and the look of its jet are drawn for looks.',
  'phoenix-a':
    'Its black hole is far too small for any telescope to show, and hidden by dust ([Ueda et al. 2013](ueda2013Phoenix)). Close up, its disc of hot gas and the light bent round it are worked out from a guessed mass and from how much gas falls in, for one that does not spin ([Laor & Davis 2011](laorDavis2011)). The dust, the streaks and the look of its jets are drawn for looks.',
  'holmberg-15a':
    'Its black hole is far too small for any telescope to show. Close up, the starlight bent round it is worked out from its mass, for one that does not spin. So little gas falls in that only a thin, hot haze is drawn ([Yuan & Narayan 2014](yuanNarayan2014)). Each star is drawn for looks.',
};

const days = (years: number) =>
  (years * 365.25).toLocaleString('en', { maximumSignificantDigits: 2 });

function darkMiddle({ billions }: Giant): Part {
  const widths = billions.map(darkAcross).toSorted((a, b) => a - b);
  const [least = 0, most = 0] = [widths[0], widths.at(-1)];
  return {
    part: 'size',
    of: 'its dark middle',
    grade: 'workedOut',
    note: `About ${days(darkAcross(billions[0]))} light-days across, from its mass: √27 GM/c² either side of the centre ([EHT 2019](ehtM87PaperI)).`,
    sources: [],
    error: `From ${days(least)} to ${days(most)} light-days, by which of the masses on this card is right.`,
  };
}

/** What a giant's model shows, in place of a form nobody has measured; none for the others. */
export function giantParts(item: Pick<FamousObject, 'id'>): readonly Part[] | undefined {
  const [giant, made] = [giantOf(item), MADE[item.id]];
  if (giant === undefined || made === undefined) return undefined;
  return [
    { part: 'shape', grade: 'modelled', note: made, sources: [] },
    darkMiddle(giant),
    {
      part: 'orientation',
      of: 'the black hole',
      grade: 'imagined',
      note: 'How it is tilted has not been measured: it is drawn leaning, to show its shape.',
      sources: [],
    },
  ];
}
