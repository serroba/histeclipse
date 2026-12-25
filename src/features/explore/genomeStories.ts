/** The stories of places with ancient genomes (#2213), each asked in Explore at its place and time. */
import type { ExploreEntry } from './explorePanel';
import type { Visit } from './journeyEntries';

interface GenomeStory {
  readonly id: string;
  readonly question: string;
  readonly label: string;
  /** Its year, as read. */
  readonly when: string;
  /** Its year and camera, as the address says them. */
  readonly time: string;
  readonly camera: string;
  /** The story's own id in the genomes layer. */
  readonly story: string;
}

const STORIES: readonly GenomeStory[] = [
  {
    id: 'gurgy-story',
    question: 'Who was in a family 6,700 years ago?',
    label: 'Seven generations at Gurgy',
    when: '4700 BCE',
    time: '-4699-06-01T12:00Z',
    camera: '34,3.5,2',
    story: 'gurgy',
  },
  {
    id: 'winterborne-story',
    question: 'Did husbands once move in with their wives’ families?',
    label: 'A family traced through its women',
    when: '50 BCE',
    time: '-0049-06-01T12:00Z',
    camera: '39,-3,2',
    story: 'winterborne-kingston',
  },
  {
    id: 'avar-neighbours-story',
    question: 'Can neighbours live alike but have different ancestors?',
    label: 'Neighbours with different ancestors',
    when: '730 CE',
    time: '0730-06-01T12:00Z',
    camera: '36,17,2',
    story: 'avar-neighbours',
  },
  {
    id: 'fralsegarden-story',
    question: 'Did plague end a farming community 5,000 years ago?',
    label: 'A family tomb and an ancient plague',
    when: '3000 BCE',
    time: '-2999-06-01T12:00Z',
    camera: '47,13,2',
    story: 'fralsegarden',
  },
  {
    id: 'hazleton-north-story',
    question: 'Did mothers decide your place in a tomb 5,700 years ago?',
    label: 'One tomb, four mothers',
    when: '3650 BCE',
    time: '-3649-06-01T12:00Z',
    camera: '40,-2,2',
    story: 'hazleton-north',
  },
  {
    id: 'koszyce-story',
    question: 'Who were the 15 people buried together 4,900 years ago?',
    label: 'A family buried with care',
    when: '2870 BCE · About a violent death',
    time: '-2869-06-01T12:00Z',
    camera: '38,21,2',
    story: 'koszyce',
  },
  {
    id: 'mtwapa-story',
    question: 'Where did the families of a Swahili town come from?',
    label: 'A Swahili town and its families',
    when: '1500 CE',
    time: '1500-06-01T12:00Z',
    camera: '-15,39,2',
    story: 'mtwapa',
  },
  {
    id: 'catalhoyuk-story',
    question: 'Who was buried beneath your floor 8,500 years ago?',
    label: 'The dead beneath the floor',
    when: '6550 BCE',
    time: '-6549-06-01T12:00Z',
    camera: '25,33,2',
    story: 'catalhoyuk',
  },
  {
    id: 'roopkund-story',
    question: 'Why did hundreds of people die at a lake in the Himalayas?',
    label: 'Strangers at a mountain lake',
    when: '800 CE',
    time: '0800-06-01T12:00Z',
    camera: '19,79,2',
    story: 'roopkund',
  },
  {
    id: 'kulubnarti-story',
    question: 'Why did one community on the Nile have two cemeteries?',
    label: 'Two cemeteries on the Nile',
    when: '800 CE',
    time: '0800-06-01T12:00Z',
    camera: '9,31,2',
    story: 'kulubnarti',
  },
  {
    id: 'la-caleta-story',
    question: 'Who lived in the Caribbean before Columbus?',
    label: 'Cousins across the sea',
    when: '1100 CE',
    time: '1100-06-01T12:00Z',
    camera: '7,-69,2',
    story: 'la-caleta',
  },
  {
    id: 'log-coffins-story',
    question: 'Who was laid to rest in giant wooden coffins in Thailand’s caves?',
    label: 'Coffins in the caves',
    when: '330 CE',
    time: '0330-06-01T12:00Z',
    camera: '7,99,2',
    story: 'log-coffins',
  },
];

export function genomeStories(visit: Visit): readonly ExploreEntry[] {
  return STORIES.map(({ id, question, label, when, time, camera, story }) => ({
    id,
    topics: ['people'],
    questions: [question],
    label,
    action: `Ancient DNA · ${when}`,
    open: visit(`t=${time}&layers=genomes&cam=${camera}`, `genome:story:${story}`),
  }));
}
