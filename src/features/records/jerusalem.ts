import { type TabletSky, offsetBetween } from '../../tablets/tabletSky';
import { element } from '../../ui/dom';
import { verdictMoment, type Verdict } from './check';
import { action, createGuide, type Guide } from './guide';
import { investigation } from './investigation';
import { civilDateText } from './verdictText';

const article = 'https://wol.jw.org/en/wol/d/r1/lp-e/2011810';
const translation = 'https://www.caeno.org/pdf/F019_Translation.pdf';
const chronicle =
  'https://cojs.org/the_babylonian_chronicle_-chronicle_5-_nebuchadnezzar_besieges_jerusalem-_597_bce/';
const archaeology = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7413505/';
const source = (label: string, href: string) =>
  element('a', { href, target: '_blank', rel: 'noopener noreferrer' }, label + ' ↗');
const p = (text: string) => element('p', {}, text);
const group = (...children: Node[]) => element('div', {}, ...children);
const note = (text: string) => element('p', { class: 'case-note' }, text);

function question(): HTMLElement {
  return group(
    element('div', { class: 'case-scene', 'aria-hidden': 'true' }),
    element('strong', { class: 'case-dates' }, '607 BCE or 587/586 BCE?'),
    p(
      'A Babylonian scribe recorded where the Moon and planets appeared among the stars. Could those observations help date the destruction of Jerusalem’s first temple?',
    ),
    note(
      'Start with one clue. You’ll compare two nights in Babylon and decide which reading fits. No astronomy background needed.',
    ),
  );
}

function tablet(): HTMLElement {
  return group(
    p(
      'Jerusalem fell to Babylon more than once. The Babylonian Chronicle describes an earlier capture. In the conventional chronology that was in 597 BCE, about a decade before the burning of the city and temple. That later event is our question.',
    ),
    p(
      'A clay tablet in Berlin, catalogued as VAT 4956, dates its observations to year 37 of King Nebuchadnezzar II. It says nothing about Jerusalem. Its value is that we can calculate when the recorded sky occurred.',
    ),
    element(
      'blockquote',
      {},
      'On the ninth night, early in the evening, the Moon stood one cubit in front of β Virginis.',
      element('small', {}, 'Line 3, paraphrased. The editors suggest the eighth night.'),
    ),
    p(
      'β Virginis is a star in Virgo. Here “in front” means west along the path of the Sun. A cubit measures about 2.2° across the sky, roughly four Moon widths.',
    ),
    source('Read the diary and editorial notes', translation),
    source('See the photographed line in The Watchtower', article),
    source('Read the earlier conquest record', chronicle),
  );
}

function plot(sky: TabletSky, verdict: Verdict): HTMLElement {
  const { observation, date } = verdict;
  const moment = verdictMoment(sky, verdict);
  if (!moment || date === null || observation.kind !== 'position')
    throw new Error('No position for this night.');
  const { along, across } = offsetBetween(sky, observation.body, observation.reference, moment);
  const chart = element('div', { class: 'case-chart', 'aria-hidden': 'true' });
  // Same ±16° field in both charts. Horizontal distance alone is tested on this line.
  for (const [name, x] of [
    ['target', -2.2],
    ['star', 0],
    ['moon', along],
  ] as const) {
    const point = element('span', { class: 'case-' + name });
    point.style.left = String(50 + (x * 100) / 32) + '%';
    chart.append(point);
  }
  return element(
    'article',
    {},
    element('strong', {}, civilDateText(date)),
    chart,
    element('b', {}, Math.abs(along).toFixed(2) + '° ' + (along < 0 ? 'west' : 'east')),
    element(
      'small',
      {},
      Math.abs(across).toFixed(2) + '° ' + (across < 0 ? 'south' : 'north') + ' of the star',
    ),
    element(
      'p',
      {},
      verdict.fits
        ? 'Fits the westward distance'
        : along >= 0
          ? 'Wrong side of the star'
          : 'Too far west',
    ),
  );
}

function compare(sky: () => Promise<TabletSky>): HTMLElement {
  const output = element('div', { class: 'case-pair', 'aria-live': 'polite' });
  const eighth = element('input', { type: 'checkbox' });
  const label = element('label', {}, eighth, ' Try the editors’ suggestion of night 8');
  let request = 0;
  async function draw(): Promise<void> {
    const token = ++request;
    output.replaceChildren('Calculating the two skies…');
    try {
      const model = await sky();
      if (token !== request) return;
      const charts = [588, 568].map((year) => {
        const first = investigation(year, 0, {
          anchors: year === 588,
          eighth: eighth.checked,
          filter: 'moon',
        })
          .check(model)
          .find((v) => v.observation.id === 'I-9-moon');
        if (!first) throw new Error('Line 3 unavailable.');
        return plot(model, first);
      });
      output.replaceChildren(...charts);
    } catch {
      output.replaceChildren(
        action('Retry sky calculation', () => {
          void draw();
        }),
      );
    }
  }
  eighth.addEventListener('change', () => {
    void draw();
  });
  void draw();
  return group(
    p(
      'The 607 BCE argument places the king’s 37th year in 588 BCE. The conventional chronology puts it in 568 BCE. Look 90 minutes after sunset on night 9 in each calendar. Which Moon is west of the star?',
    ),
    note(
      'West is left. The gold ring marks the diary’s target, the white dot is the Moon and the blue star is β Virginis. Only east–west distance is drawn.',
    ),
    output,
    label,
    p(
      'The 588 BCE calculation uses the May start proposed in The Watchtower. The 568 BCE calculation uses the project’s crescent calendar. Dates are Julian.',
    ),
  );
}

function evidence(sky: () => Promise<TabletSky>): HTMLElement {
  const scores = element(
    'div',
    { class: 'case-pair', 'aria-live': 'polite' },
    'Checking the diary…',
  );
  void sky()
    .then((model) => {
      scores.replaceChildren(
        ...[588, 568].map((year) => {
          const all = investigation(year, 0, {
            anchors: false,
            eighth: false,
            filter: 'all',
          }).check(model);
          const planets = all.filter(
            (v) => v.observation.kind === 'position' && v.observation.body !== 'moon',
          );
          const count = (rows: readonly Verdict[]) =>
            String(rows.filter((v) => v.fits).length) + ' of ' + String(rows.length);
          return element(
            'article',
            {},
            element('strong', {}, String(year) + ' BCE'),
            element('b', {}, count(all) + ' fit'),
            element('small', {}, count(planets) + ' planet positions fit'),
          );
        }),
      );
    })
    .catch(() => {
      scores.textContent = 'Could not load the sky. Go back and try again.';
    });
  return group(
    p(
      'One puzzling line deserves attention. So do the others. On line 12 the scribe puts Mars and Mercury together west of Regulus, another bright star. Their positions help distinguish years when the Moon looks similar.',
    ),
    p(
      'For a fair full-year comparison, both columns now use the same calendar model and the written ninth night. The May proposal specifies only two month starts, so it has a separate check.',
    ),
    scores,
    note(
      'These 21 checks include positions, timings and a calendar clue. Some share a date or assumption. The counts are not probabilities.',
    ),
    p(
      'The Watchtower reports 13 lunar matches for 588 BCE. This checker scores six lunar positions. The published article gives no complete scoring table, so the two counts cannot be compared directly.',
    ),
    source('Examine the argument for 588 BCE', article),
  );
}

function conclusion(): HTMLElement {
  return group(
    p(
      'The selected observations favour 568/567 BCE for the king’s 37th year. The Moon on the written ninth night still disagrees. Moving it to night 8 improves the fit, but a calculation cannot tell us what the scribe intended.',
    ),
    p(
      'Jehovah’s Witnesses date the destruction to 607 BCE from their interpretation of seventy years of desolation. Their proposed year 37 begins in 588 BCE. The diary results here weigh against that identification.',
    ),
    p(
      'The conventional chronology connects the destruction to the king’s 18th or 19th year. Counting back 19 or 18 years from 568 BCE gives 587 or 586 BCE. Resolving that difference requires historical evidence about how reigns and years were counted.',
    ),
    note(
      'A sky calculation can test a proposed date for the diary. Establishing when Jerusalem burned also requires the historical link between the diary and the destruction.',
    ),
    source(
      'Read the seventy-year argument',
      'https://www.jw.org/en/library/magazines/wp20111001/When-Was-Ancient-Jerusalem-Destroyed-Part-One/',
    ),
    source('How archaeologists use the destruction date', archaeology),
    source(
      'Review the historical chronology',
      'https://www.sbl-site.org/wp-content/uploads/2024/12/9781628375121.pdf#page=446',
    ),
  );
}

export function jerusalemGuide(
  sky: () => Promise<TabletSky>,
  check: (may: boolean) => void,
): Guide {
  return createGuide('jerusalem', [
    {
      slug: 'question',
      title: 'When was Jerusalem destroyed?',
      next: 'Explore the evidence',
      content: question,
    },
    {
      slug: 'tablet',
      title: 'What did the scribe see?',
      next: 'Compare the skies',
      content: tablet,
    },
    {
      slug: 'skies',
      title: 'Which night fits the clue?',
      next: 'Check the other records',
      content: () => compare(sky),
    },
    {
      slug: 'evidence',
      title: 'Does the rest of the diary agree?',
      next: 'Test the assumptions',
      content: () => evidence(sky),
    },
    {
      slug: 'assumptions',
      title: 'Could a different clock or calendar explain it?',
      next: 'What can we conclude?',
      content: () =>
        group(
          p(
            'A Babylonian month began when the crescent first appeared. That evening can be uncertain. So can the difference between time measured by Earth’s rotation and the steady clock used to calculate the Moon’s motion. Astronomers call that difference ΔT.',
          ),
          p(
            'For the proposed May 588 BCE calendar, we tried starting the month one day earlier and later. On each of the three nights we tested seven clock settings, up to 23 minutes either side of the estimate.',
          ),
          note(
            'Across all 21 trials the Moon was either too far west or already east. None placed it one cubit west during the night.',
          ),
          p(
            'Try it yourself. Open the May dates and choose “Compare dates and ΔT” below line 3. Close the checker to return here.',
          ),
          action('Test the May dates', () => {
            check(true);
          }),
          action('Inspect all 21 records', () => {
            check(false);
          }),
        ),
    },
    {
      slug: 'conclusion',
      title: 'What does the sky date?',
      next: 'Start again',
      content: conclusion,
    },
  ]);
}
