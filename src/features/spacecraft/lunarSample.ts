import { citedParagraph } from '../../ui/citedText';
import { element } from '../../ui/dom';
import './lunarSample.css';

const stages = [
  {
    name: 'Site',
    title: 'Shorty crater · December 1972',
    text: 'Harrison Schmitt spotted orange soil at [Station 4](nasa74220). Find sample 74220 in the [trench photograph](meyer74220) on the crater rim. What gave it that colour?',
  },
  {
    name: 'Lab',
    title: 'Houston · 27 December 1972',
    text: 'Schmitt watched as scientists opened the container at the [Lunar Receiving Laboratory](apollo17Houston). Under a microscope the soil resolved into tiny beads of titanium-rich glass. [An eruption](meyer74220) had sprayed droplets of lava that cooled into glass.',
  },
  {
    name: 'Age',
    title: 'Which came first, the glass or the crater?',
    text: 'For the glass, [isotope measurements](meyer74220) gave 3.60 ± 0.04 billion years using argon and 3.48 ± 0.03 billion using lead. Both put the eruption long before the impact that exposed the deposit about 17 million years ago.',
  },
  {
    name: 'Compare',
    title: 'Could a sample reach Earth without a crew?',
    text: 'Yes. [Luna 16](nasaLuna16) brought soil back in 1970. [Lunar meteorites](nasaMeteoriteOrigins) arrive naturally. Even Earth’s volcanoes make [glass droplets](usgsPeleTears). What connects 74220 to the crew is the record from the trench to the lab.',
  },
] as const;

/** Read the record of one sample without moving the globe to its geological age. */
export function lunarSample(): HTMLElement {
  const story = element('div', { 'aria-live': 'polite', 'aria-atomic': 'true' });
  const choices = element('div', { role: 'group', 'aria-label': 'Follow sample 74220' });
  function select(stage: (typeof stages)[number]): void {
    buttons.forEach((button, index) => {
      button.setAttribute('aria-pressed', String(stages[index] === stage));
    });
    story.replaceChildren(element('strong', {}, stage.title), citedParagraph(stage.text));
  }
  const buttons = stages.map((stage) => {
    const button = element('button', { type: 'button' }, stage.name);
    button.addEventListener('click', () => {
      select(stage);
    });
    return button;
  });
  choices.append(...buttons);
  select(stages[0]);
  return element('div', { class: 'lunar-sample' }, choices, story);
}
