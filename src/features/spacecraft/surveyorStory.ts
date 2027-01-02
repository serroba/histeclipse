import { gcatJd, type Craft } from '../../data/spacecraft';
import { citedParagraph } from '../../ui/citedText';
import { element } from '../../ui/dom';
import { elementAt } from '../../util/arrays';
import type { Timeline, StoryClock } from '../part';

/** Only the landing times have minute precision. Other stops are calendar markers. */
export function surveyorStory(
  timeline: Timeline,
  catalogue: readonly Craft[],
): { clock: StoryClock; guide: HTMLElement[] } | undefined {
  const landing = (id: string) => catalogue.find((craft) => craft.id === id)?.landing?.date;
  const probe = landing('D00150');
  const lander = landing('D00293');
  if (typeof probe !== 'string' || typeof lander !== 'string') return;
  const chapters = [
    [
      probe,
      '20 April 1967 · Surveyor 3',
      'The robotic probe lands inside a crater in the Ocean of Storms.',
    ],
    [
      lander,
      '19 November 1969 · Intrepid',
      'Conrad and Bean land about 180 metres away. Locate both spacecraft on the [orbital map](lrocApollo12).',
    ],
    [
      '1969-11-20',
      '20 November 1969 · On foot',
      'In [Bean’s photograph](apolloSurveyorPhoto), Conrad examines the camera before removing it. The clock marks the day of the visit.',
    ],
    [
      '1970-01',
      'January 1970 · Back on Earth',
      'Engineers examine [the returned camera](jplSurveyorCamera). The clock marks mid-month because the exact day of the photograph is unknown.',
    ],
    [
      '2009-09-03',
      '3 September 2009 · Published',
      'NASA releases [the orbital view](lroSurveyor). Look for the two landers and the paths in the soil. This date marks publication.',
    ],
  ] as const;
  const previous = element('button', { type: 'button' }, 'Previous');
  const toggle = element('button', { type: 'button' }, 'Play');
  const next = element('button', { type: 'button' }, 'Next');
  const text = element('div', { 'aria-live': 'polite' });
  let current = 0;
  let active = false;
  const clock = timeline.spacecraftStory?.(
    chapters.map(([when]) => gcatJd(when)),
    (index, playing) => {
      current = index;
      active = playing;
      previous.disabled = index === 0;
      next.disabled = index === chapters.length - 1;
      toggle.textContent = playing ? 'Pause' : next.disabled ? 'Replay' : 'Play';
      const [, date, description] = elementAt(chapters, index);
      text.replaceChildren(element('strong', {}, date), citedParagraph(description));
    },
  );
  if (!clock) return;
  previous.onclick = () => {
    clock.seek(current - 1);
  };
  next.onclick = () => {
    clock.seek(current + 1);
  };
  toggle.onclick = () => {
    if (active) clock.pause();
    else clock.play();
  };
  return {
    clock,
    guide: [element('div', { class: 'sky-actions' }, previous, toggle, next), text],
  };
}
