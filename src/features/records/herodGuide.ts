import type { TabletSky } from '../../tablets/tabletSky';
import { surveyPanel } from './surveyPanel';
import { passoverPanel } from './passoverPanel';
import { element } from '../../ui/dom';
import './herodStage.css';
import { type Stage, type Chapter } from './guide';

export function herodChapters(stage: Stage, load: () => Promise<TabletSky>): Chapter[] {
  let timeline: HTMLElement | undefined;
  return [
    {
      stage,
      slug: 'question',
      title: 'Which eclipse came before Herod’s death?',
      next: 'Read the evidence',
      content: () =>
        element(
          'p',
          {},
          'Josephus records a lunar eclipse before Herod died. Drag the divider to compare the skies over Jerusalem or tap a date to follow one night.',
        ),
    },
    {
      stage,
      slug: 'evidence',
      title: 'What can the sky tell us?',
      next: 'Compare timelines',
      content: () =>
        element(
          'div',
          {},
          element(
            'p',
            {},
            'In the early hours of 13 March 4 BCE, Earth’s dark shadow covered part of the Moon. On 10 January 1 BCE, it covered the whole disc. Both eclipses were above Jerusalem’s horizon at maximum.',
          ),
          element(
            'p',
            {},
            'Josephus gives no hour or depth of eclipse. He recounts Herod’s death, a funeral and a later Passover. Identifying the eclipse also depends on the time available for those events and evidence for Herod’s reign.',
          ),
          surveyPanel(load),
          element(
            'p',
            { class: 'case-note' },
            'These are two candidates. Jerusalem is our observing site. The account does not establish that an eyewitness stood there. Dates are Julian. Local mean solar time is approximate because Earth’s past rotation is uncertain.',
          ),
          element(
            'a',
            { href: '#investigations/jerusalem', class: 'case-switch' },
            'Another investigation · The Babylonian diary →',
          ),
          sources(),
        ),
    },
    {
      stage,
      slug: 'timelines',
      title: 'From eclipse to Passover',
      next: 'Start again',
      content: () => (timeline ??= passoverPanel()),
    },
  ];
}

function sources(): HTMLElement {
  return element(
    'details',
    { class: 'case-sources' },
    element('summary', {}, 'Sources and method'),
    element(
      'a',
      {
        href: 'https://greekdoc.com/DOCUMENTS/josephus/ant-17.html',
        target: '_blank',
        rel: 'noopener noreferrer',
      },
      'Josephus, Antiquities 17.167, 191 and 213 ↗',
    ),
    element(
      'a',
      {
        href: 'https://eclipse.gsfc.nasa.gov/LEcat5/LE-0099-0000.html',
        target: '_blank',
        rel: 'noopener noreferrer',
      },
      'NASA lunar eclipses 04803–04823 ↗',
    ),
    element(
      'p',
      {},
      'We align NASA’s times of greatest eclipse in dynamical time and calculate the Moon’s position and Earth’s shadow independently. The shadow edge and colour are approximations.',
    ),
  );
}
