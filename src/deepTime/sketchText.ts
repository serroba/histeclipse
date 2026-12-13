/** Wording for the sketched surface: what is drawn, on whose say-so, and what is invented. */

import { COOLING_CHOICES } from './cooling';
import { GROWTH_CHOICES } from './growth';
import { THEIA_CHOICES } from './theia';
import { formatRange } from './milestoneText';
import {
  crustShare,
  EMERGENCE_MA,
  IMPACTS,
  LAND_CHOICES,
  OLDEST_WATER_ZIRCON_MA,
  type Sketch,
  type SketchChoices,
  SNOWBALL_CHOICES,
  WATER_CHOICES,
} from './sketch';

function percent(share: number): string {
  return `${(share * 100).toFixed(share < 0.1 ? 1 : 0)}%`;
}

/** One short line for what is sketched: "Sketch, not a map: 18% land, its shapes invented". */
export function sketchHeadline(sketch: Sketch): string {
  if (sketch.kind === 'magma') return 'Sketch, not a map: a molten surface.';
  const parts: string[] = [];
  if (sketch.questions.includes('land')) {
    parts.push(`${percent(sketch.land)} of the surface land, its shapes and places invented`);
  }
  if (sketch.reconstructed)
    parts.push('the continents from [Cao et al. 2024](cao2024), flooded or not');
  if (sketch.episode !== null) parts.push(`${sketch.episode.name} snowball`);
  return `Sketch, not a map: ${parts.join(' · ')}.`;
}

/** Where the water came from, while it is arriving (#1142): the choice and its sources. */
function waterLines(sketch: Sketch, choices: SketchChoices): readonly string[] {
  if (!sketch.questions.includes('water')) return [];
  const choice = WATER_CHOICES[choices.water];
  return [`Where the water came from, argued over: ${choice.note} (${choice.source})`];
}

/** How fast Earth grew, before the impact (#1219): the choice and its sources. */
function growthLines(sketch: Sketch, choices: SketchChoices): readonly string[] {
  if (!sketch.questions.includes('growth')) return [];
  const choice = GROWTH_CHOICES[choices.growth];
  return [`How fast Earth grew, argued over: ${choice.note} (${choice.source})`];
}

/** How the impact went (#1220): the scenario chosen and its source. */
function theiaLines(sketch: Sketch, choices: SketchChoices): readonly string[] {
  if (!sketch.questions.includes('theia')) return [];
  const choice = THEIA_CHOICES[choices.theia];
  return [`How the impact went, argued over: ${choice.note} (${choice.source})`];
}

/** What the globe shows at this moment, a sentence or two per question it answers. */
export function sketchLines(sketch: Sketch, choices: SketchChoices, ma: number): readonly string[] {
  if (sketch.kind === 'magma') {
    const impact = IMPACTS[choices.impact];
    const lines = [
      `Molten: the surface after the Moon-forming impact, until it freezes and the steam rains out into an ocean. How long that took is argued: ${COOLING_CHOICES[choices.cooling].note} Impact ${formatRange(impact.ma, impact.ma)} (${impact.source}). Before it, the proto-Earth is drawn molten too, though its surface is not known.`,
    ];
    if (impact.ma < OLDEST_WATER_ZIRCON_MA) {
      lines.push(
        `This impact comes after the ${OLDEST_WATER_ZIRCON_MA.toLocaleString('en')}-million-year-old zircon that already shows liquid water ([Wilde et al. 2001](wilde2001)): the camps disagree on what the dates measure.`,
      );
    }
    return [
      ...growthLines(sketch, choices),
      ...lines,
      ...theiaLines(sketch, choices),
      ...waterLines(sketch, choices),
    ];
  }
  const lines: string[] = [...waterLines(sketch, choices)];
  if (sketch.questions.includes('impact')) {
    const impact = IMPACTS[choices.impact];
    lines.push(
      `Past the Moon-forming impact as ${impact.source} dates it, ${formatRange(impact.ma, impact.ma)}: an ocean has formed. Other camps date the impact later.`,
    );
  }
  lines.push(...theiaLines(sketch, choices));
  if (sketch.questions.includes('land')) {
    const choice = LAND_CHOICES[choices.land];
    const flooded = choices.land === 'flooded' && ma > EMERGENCE_MA;
    lines.push(
      flooded
        ? `A sketch, not a map: land’s shapes and places are invented. ${percent(sketch.land)} of the surface is drawn as land, the crust above the sea in ${choice.source}.`
        : `A sketch, not a map: land’s shapes and places are invented. ${percent(sketch.land)} of the surface is drawn as land: ${percent(crustShare(choices.land, ma))} of today’s crust (${choice.source}), as if it stood as high above the sea as today’s.`,
      choice.note,
    );
  }
  if (sketch.reconstructed) {
    lines.push(
      'The continents are [Cao et al. 2024](cao2024)’s reconstruction: where continental crust lay, drawn as shallow sea, since how much of it stood above the sea is not known. The elevation maps from 540 million years ago show most of it flooded.',
    );
  }
  if (sketch.episode !== null) {
    const { name, young, old, source } = sketch.episode;
    const choice = SNOWBALL_CHOICES[choices.snowball];
    lines.push(
      `${name} glaciation, ${formatRange(young, old)} (${source}). ${choice.note} (${choice.source})`,
    );
  }
  return lines;
}
