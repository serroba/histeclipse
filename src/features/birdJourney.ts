import { citedParagraph } from '../ui/citedText';
import { element } from '../ui/dom';
import { followStop, journeyButton } from './lifeJourney';
import type { Stop } from './journeyStops';
import './birdJourney.css';

const journeyTitle = 'Birds are living dinosaurs';

interface BirdStop extends Stop {
  subject?: string;
  question: string;
  onward?: string;
  source?: readonly [string, string];
}
const wings: BirdStop = {
  title: 'Archaeopteryx, wing bones built for flapping',
  find: 'flight:archaeopteryx-flight',
  query: 'ma=147.1&scale=all&layers=flight&cam=40.91,18.85,3',
  question:
    'The bones of three other Archaeopteryx suggest short bursts of flapping flight. What happened when the asteroid struck?',
  onward: 'Visit the impact site',
};
const bat: BirdStop = {
  title: 'Icaronycteris gunnelli, the oldest bat skeletons',
  find: 'flight:icaronycteris-gunnelli',
  query: 'ma=51.98&scale=all&layers=flight&cam=46.06,-94.8,3',
  question:
    'Look at the [long fingers](rietbergen2023) of this bat. In bats, fingers support a [skin membrane](sears2006). Archaeopteryx had feathered wings. Birds and bats inherited the [same basic forelimb](ford2020) and evolved [powered flight independently](dudley2007).',
};

const route: readonly [BirdStop, ...BirdStop[]] = [
  {
    subject: 'Gallus',
    title: 'Chicken · Today',
    find: '',
    query: 'ma=0&scale=all&layers=&life=birds:39340:99150&cam=15,103,2.4',
    question: 'Chickens are living dinosaurs. Can you spot feathers in a Jurassic fossil?',
    onward: 'Follow the evidence',
    source: [
      'AMNH',
      'https://www.amnh.org/explore/ology/paleontology/ask-a-scientist-about-dinosaurs',
    ],
  },
  {
    title: 'Archaeopteryx, the Berlin specimen',
    find: 'feathers:archaeopteryx-berlin',
    query: 'ma=147.1&scale=all&layers=feathers&cam=40.63,18.91,3',
    question:
      'Look closely at the wing. Can you see the outlines of feathers pressed into the stone?',
    onward: 'Could it fly?',
  },
  wings,
  {
    title: 'Tanis: the impact came in spring',
    find: 'dinosaurs:tanis-spring',
    query: 'ma=66&scale=all&layers=dinosaurs&cam=51.76,-79.1,3',
    question: 'Fish at Tanis tell us when the asteroid struck. Did any birds survive?',
    onward: 'Look for birds in New Zealand',
  },
  {
    subject: 'Waimanu',
    title: 'Penguin · 60 Ma',
    find: '',
    query: 'ma=60&scale=all&layers=&life=birds:36626:139506&cam=-54.8,-159.2,3',
    question:
      'About six million years later, an early penguin lived in New Zealand. Which flightless bird lives across the Tasman Sea today?',
    onward: 'Meet the emu',
    source: [
      'University of Otago',
      'https://www.otago.ac.nz/geology/research/paleontology/waimanu',
    ],
  },
  {
    subject: 'Dromaius',
    title: 'Emu · Today',
    find: '',
    query: 'ma=0&scale=all&layers=&life=birds:39286:173845&cam=-25,134,2.4',
    question:
      'Emus and chickens share a common ancestor. They sit on separate branches of the bird family tree. Which clues would you share?',
  },
];

export const firstBird: Stop = route[0];

function step(to: BirdStop, label: string, from?: BirdStop) {
  const button = element('button', { type: 'button' }, label);
  button.addEventListener('click', () => {
    if (to.find === '') button.closest('dialog')?.close();
    followStop(to, from?.find, to.find === '' ? undefined : birdGuide(to.find));
  });
  return button;
}

export function birdJourneyButton(): HTMLButtonElement {
  return step(route[0], journeyTitle);
}

export function birdGuide(key: string): HTMLElement[] {
  if (key === bat.find) {
    return [
      element(
        'nav',
        {
          class: 'bird-guide',
          'aria-label': 'Bird and bat',
          'aria-live': 'polite',
          'data-stop': key,
        },
        element('strong', {}, 'One forelimb, two origins of flight'),
        citedParagraph(bat.question),
        element('div', {}, step(wings, 'Resume the bird journey at 147.1 Ma →', bat)),
      ),
    ];
  }
  const i = route.findIndex((stop) => (stop.subject ?? stop.find) === key);
  const here = route[i];
  if (!here) return [];
  const previous = route[i - 1];
  const next = route[i + 1];
  const text = element('p', {}, here.question);
  if (here.source)
    text.append(
      ' ',
      element(
        'a',
        { href: here.source[1], target: '_blank', rel: 'noopener noreferrer' },
        here.source[0],
      ),
    );
  const actions = element('div');
  if (previous) {
    const prior = step(previous, '←', here);
    prior.setAttribute('aria-label', 'Previous stop: ' + previous.title);
    prior.title = previous.title;
    actions.append(prior);
  }
  if (here === wings) {
    actions.append(step(bat, 'Compare a bat · 51.98 Ma', here));
  }
  actions.append(next ? step(next, (here.onward ?? next.title) + ' →', here) : journeyButton());
  return [
    element(
      'nav',
      { class: 'bird-guide', 'aria-label': journeyTitle, 'aria-live': 'polite', 'data-stop': key },
      element('strong', {}, journeyTitle + ' · ' + String(i + 1) + ' of ' + String(route.length)),
      text,
      actions,
    ),
  ];
}
