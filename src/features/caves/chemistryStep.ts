/**
 * The step from a cave's card to its uranium–thorium measurements (#1656): the dates' file is
 * read the first time one is asked for, and again after a failure; the card it opens draws them
 * and leads back.
 */

import type { Cave } from '../../data/caves';
import type { CaveDates } from '../../data/caveDates';
import type { MarkerCardContent, RelatedStep } from '../../ui/markerCard';
import { errorMessage } from '../../util/errors';
import { caveDatesOf, chemistryCard, chemistryDrawing } from './chemistry';
import { chemistryModel } from './chemistryModel';

/** The dates' file, read once and kept; asked again only after a failure. */
export function caveDatesLoader(load: () => Promise<CaveDates>): () => Promise<CaveDates> {
  let loading: Promise<CaveDates> | null = null;
  return () => {
    if (loading === null) {
      const started = load();
      loading = started;
      started.catch(() => {
        loading = null;
      });
    }
    return loading;
  };
}

export interface ChemistryOptions {
  readonly dates: () => Promise<CaveDates>;
  readonly show: (content: MarkerCardContent) => void;
  /** The cave's card, for the way back. */
  readonly back: () => MarkerCardContent;
  readonly notify: (message: string) => void;
}

/** The step, where the cave has uranium–thorium dates to show; null where it has none. */
export function chemistryStep(cave: Cave, options: ChemistryOptions): RelatedStep | null {
  if (!cave.speleothems.some((each) => each.dates['u-th'] !== undefined)) return null;
  return {
    label: 'Its uranium–thorium measurements',
    explain: 'Each date’s thorium-230 to uranium-238, drawn against its age.',
    run: () => {
      options.dates().then(
        (data) => {
          options.show(chemistryContent(cave, data, options));
        },
        (error: unknown) => {
          options.notify(`Could not load the caves’ dates: ${errorMessage(error)}`);
        },
      );
    },
  };
}

function chemistryContent(
  cave: Cave,
  data: CaveDates,
  options: ChemistryOptions,
): MarkerCardContent {
  const speleothems = caveDatesOf(cave, data);
  const drawing = chemistryDrawing(speleothems);
  return {
    ...chemistryCard(cave, speleothems),
    ...(drawing === null ? {} : { model: chemistryModel(drawing) }),
    related: [
      {
        label: `Back to ${cave.name}`,
        explain: 'The card this came from.',
        run: () => {
          options.show(options.back());
        },
      },
    ],
  };
}
