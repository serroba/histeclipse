/** Guided questions also work as named destinations in Search and the A–Z index. */
import { anchorQuery } from '../../text/anchors';
import { storyless } from '../../explore/storyless';
import { startBirdJourney } from '../lifeJourney';
import type { ExploreContext } from '.';
import type { ExploreEntry } from './explorePanel';
import { genomeStories } from './genomeStories';

export type Visit = (view: string, marker?: string) => () => void;

export function journeyEntries({ opener, animals, pick }: ExploreContext): readonly ExploreEntry[] {
  // A question may be opened from another story. Leave that story before adding this one's layers.
  function visit(view: string, marker?: string) {
    return () => {
      opener.query((current) =>
        anchorQuery({ body: 'earth', view }, storyless(current, animals.storyLayers, view)),
      );
      if (marker !== undefined) pick(marker);
    };
  }
  return [
    {
      id: 'mammoth',
      topics: ['life'],
      questions: ['Where did mammoths live?'],
      label: 'Mammoth fossils',
      action: 'Ice age · 21,000 years ago',
      open: visit('ma=0.021&scale=ice&life=mammals:157625:43266&cam=46,-84,3'),
    },
    {
      id: 'rex-family',
      topics: ['life'],
      questions: ['Who were T. rex’s relatives?'],
      label: 'T. rex’s family tree',
      action: '3D family tree · 70.5 million years ago',
      open: () => {
        opener.query(() => 'lineages=3d:dinosaurs:38613@70.5');
      },
    },
    {
      id: 'horse-tooth',
      topics: ['life'],
      questions: ['What can a horse tooth tell us?'],
      label: 'Horses and grasslands',
      action: 'Grasslands · 17 million years ago',
      open: visit(
        'ma=17&scale=all&layers=horses&cam=43.02,-100.56,2.4',
        'horse:merychippus-primus-sheep-creek',
      ),
    },
    {
      id: 'bird-journey',
      topics: ['life'],
      questions: ['Is a chicken a dinosaur?'],
      label: 'Birds and dinosaurs',
      action: 'Follow six clues in the fossil record',
      open: startBirdJourney,
    },
    ...genomeStories(visit),
    {
      id: 'snowball-evidence',
      topics: ['earth', 'climate'],
      questions: ['Did Earth freeze over?'],
      label: 'Snowball Earth evidence',
      action: 'Snowball Earth · 700 million years ago',
      open: visit('ma=700&scale=eons&layers=snowball&cam=5,140,3', 'snowball:franklin'),
    },
  ];
}
