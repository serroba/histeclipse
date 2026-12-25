/** Guided questions also work as named destinations in Search and the A–Z index. */
import { anchorQuery } from '../../text/anchors';
import { storyless } from '../../explore/storyless';
import { startBirdJourney } from '../lifeJourney';
import type { ExploreContext } from '.';
import type { ExploreEntry } from './explorePanel';

type Visit = (view: string, marker?: string) => () => void;

/** The stories of places with ancient genomes (#2213), each at its place and time. */
function genomeStories(visit: Visit): readonly ExploreEntry[] {
  return [
    {
      id: 'gurgy-story',
      topics: ['people'],
      questions: ['Who was in a family 6,700 years ago?'],
      label: 'Seven generations at Gurgy',
      action: 'Ancient DNA · 4700 BCE',
      open: visit('t=-4699-06-01T12:00Z&layers=genomes&cam=34,3.5,2', 'genome:story:gurgy'),
    },
    {
      id: 'winterborne-story',
      topics: ['people'],
      questions: ['Did husbands once move in with their wives’ families?'],
      label: 'A family traced through its women',
      action: 'Ancient DNA · 50 BCE',
      open: visit(
        't=-0049-06-01T12:00Z&layers=genomes&cam=39,-3,2',
        'genome:story:winterborne-kingston',
      ),
    },
    {
      id: 'avar-neighbours-story',
      topics: ['people'],
      questions: ['Can neighbours live alike but have different ancestors?'],
      label: 'Neighbours with different ancestors',
      action: 'Ancient DNA · 730 CE',
      open: visit('t=0730-06-01T12:00Z&layers=genomes&cam=36,17,2', 'genome:story:avar-neighbours'),
    },
    {
      id: 'fralsegarden-story',
      topics: ['people'],
      questions: ['Did plague end a farming community 5,000 years ago?'],
      label: 'A family tomb and an ancient plague',
      action: 'Ancient DNA · 3000 BCE',
      open: visit('t=-2999-06-01T12:00Z&layers=genomes&cam=47,13,2', 'genome:story:fralsegarden'),
    },
    {
      id: 'hazleton-north-story',
      topics: ['people'],
      questions: ['Did mothers decide your place in a tomb 5,700 years ago?'],
      label: 'One tomb, four mothers',
      action: 'Ancient DNA · 3650 BCE',
      open: visit('t=-3649-06-01T12:00Z&layers=genomes&cam=40,-2,2', 'genome:story:hazleton-north'),
    },
    {
      id: 'koszyce-story',
      topics: ['people'],
      questions: ['Who were the 15 people buried together 4,900 years ago?'],
      label: 'A family buried with care',
      action: 'Ancient DNA · 2870 BCE · About a violent death',
      open: visit('t=-2869-06-01T12:00Z&layers=genomes&cam=38,21,2', 'genome:story:koszyce'),
    },
    {
      id: 'mtwapa-story',
      topics: ['people'],
      questions: ['Where did the families of a Swahili town come from?'],
      label: 'A Swahili town and its families',
      action: 'Ancient DNA · 1500 CE',
      open: visit('t=1500-06-01T12:00Z&layers=genomes&cam=-15,39,2', 'genome:story:mtwapa'),
    },
    {
      id: 'catalhoyuk-story',
      topics: ['people'],
      questions: ['Who was buried beneath your floor 8,500 years ago?'],
      label: 'The dead beneath the floor',
      action: 'Ancient DNA · 6550 BCE',
      open: visit('t=-6549-06-01T12:00Z&layers=genomes&cam=25,33,2', 'genome:story:catalhoyuk'),
    },
    {
      id: 'roopkund-story',
      topics: ['people'],
      questions: ['Why did hundreds of people die at a lake in the Himalayas?'],
      label: 'Strangers at a mountain lake',
      action: 'Ancient DNA · 800 CE',
      open: visit('t=0800-06-01T12:00Z&layers=genomes&cam=19,79,2', 'genome:story:roopkund'),
    },
  ];
}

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
