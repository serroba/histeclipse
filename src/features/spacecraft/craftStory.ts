/**
 * A craft told of beside the view (#350): what it did, in a sentence, then the rest of its record.
 * A space telescope's own record leads, with the pictures it took.
 */

import { craftCard } from '../../data/craftCard';
import type { Craft } from '../../data/spacecraft';
import { telescopeCard } from '../../data/telescopeCard';
import type { Telescope } from '../../data/telescopes';
import type { MarkerCardContent, RelatedStep } from '../../ui/markerCard';
import type { CardPictures } from '../../ui/pictureStrip';
import { sceneModelOf } from './craftModels';

interface Known {
  /** Whether its path is the planned one, not the one flown. */
  readonly approximate: boolean;
  readonly telescope: Telescope | undefined;
  readonly pictures: CardPictures | undefined;
  readonly related: readonly RelatedStep[];
}

/** What a telescope's record and the craft's both say, said once. */
const TWICE: ReadonlySet<string> = new Set(['Launched', 'Orbit']);

/** What it did in a sentence, as the chronology has it, or when it set out and for where. */
function lead(facts: MarkerCardContent['facts']): readonly [string, string] {
  const said = (label: string) => facts.find(([each]) => each === label)?.[1];
  const went = said('Went to');
  const out = `Set out ${said('Set out') ?? ''}${went === undefined ? '' : `, for ${went}`}.`;
  return ['What', said('Mission') ?? out];
}

export function craftStory(
  craft: Craft,
  { approximate, telescope, pictures, related }: Known,
): MarkerCardContent {
  const card = craftCard(craft, approximate);
  const model = sceneModelOf(craft.id);
  const record = telescope === undefined ? null : telescopeCard(telescope);
  const first = record === null ? lead(card.facts) : (['What', record.note] as const);
  return {
    title: record?.title ?? card.title,
    facts: [
      first,
      ...(record?.facts.filter(([label]) => !TWICE.has(label)) ?? []),
      // What leads is not said again.
      ...card.facts.filter(([, said]) => said !== first[1]),
      ...(model === undefined
        ? []
        : [['Pointing', model.pointing] as const, ['The model', model.caption] as const]),
    ],
    links: [...(record?.links ?? []), ...card.links],
    note: card.note,
    ...(pictures === undefined ? {} : { pictures }),
    related,
  };
}
