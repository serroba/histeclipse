import { element } from '../ui/dom';
import { followStop, journeyButton } from './lifeJourney';
import type { Stop } from './journeyStops';
import './birdJourney.css';

interface BirdStop extends Stop {
  subject?: string;
  question: string;
  source?: readonly [string, string];
}
const route: readonly [BirdStop, ...BirdStop[]] = [
  {
    subject: 'Gallus',
    title: 'Chicken · Today',
    find: '',
    query: 'ma=0&scale=all&layers=&life=birds:39340:99150&cam=15,103,2.4',
    question:
      'A chicken is a living theropod dinosaur. What traces of feathers can we see in its Jurassic relatives?',
    source: [
      'AMNH',
      'https://www.amnh.org/explore/ology/paleontology/ask-a-scientist-about-dinosaurs',
    ],
  },
  {
    title: 'Feathers · 147 Ma',
    find: 'feathers:archaeopteryx-berlin',
    query: 'ma=147.1&scale=all&layers=feathers&cam=40.63,18.91,3',
    question:
      'Look for the feather impressions around the Berlin specimen. What would tell us whether Archaeopteryx could flap its wings?',
  },
  {
    title: 'Wings · 147 Ma',
    find: 'flight:archaeopteryx-flight',
    query: 'ma=147.1&scale=all&layers=flight&cam=40.91,18.85,3',
    question:
      'The wing bones here come from three other specimens. Compare their evidence with the feathers, then jump ahead to the impact.',
  },
  {
    title: 'Impact · 66 Ma',
    find: 'dinosaurs:tanis-spring',
    query: 'ma=66&scale=all&layers=dinosaurs&cam=51.76,-79.1,3',
    question:
      'Fish at Tanis help date the impact. To find evidence of birds after the extinction, look in younger rocks in New Zealand.',
  },
  {
    subject: 'Waimanu',
    title: 'Penguin · 60 Ma',
    find: '',
    query: 'ma=60&scale=all&layers=&life=birds:36626:139506&cam=-54.8,-159.2,3',
    question:
      'Waimanu was an early penguin. Where does another flightless branch of living birds take us today?',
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
      'In Australia we meet the emu. It and the chicken share a common ancestor. Each belongs to a different branch of the bird family tree.',
  },
];

function step(to: BirdStop, label: string, from?: BirdStop) {
  const button = element('button', { type: 'button' }, label);
  button.addEventListener('click', () => {
    button.closest('dialog')?.close();
    followStop(to, from?.find);
  });
  return button;
}

export function birdJourneyButton(): HTMLButtonElement {
  return step(route[0], 'Chicken to emu');
}

export function birdGuide(key: string): HTMLElement[] {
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
  if (previous) actions.append(step(previous, '← ' + previous.title, here));
  actions.append(next ? step(next, next.title + ' →', here) : journeyButton());
  return [
    element(
      'nav',
      { class: 'bird-guide', 'aria-label': 'Chicken to emu' },
      element('strong', {}, 'Chicken to emu · ' + String(i + 1) + ' of ' + String(route.length)),
      text,
      actions,
    ),
  ];
}
