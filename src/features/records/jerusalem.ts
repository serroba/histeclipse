import { type TabletSky, offsetBetween } from '../../tablets/tabletSky';
import { element } from '../../ui/dom';
import { verdictMoment, type Verdict } from './check';
import { action, createGuide, type Guide, type Stage } from './guide';
import { herodChapters } from './herodGuide';
import { investigation } from './investigation';
import { civilDateText } from './verdictText';

const translation = 'https://www.caeno.org/pdf/F019_Translation.pdf';
const chronicle =
  'https://cojs.org/the_babylonian_chronicle_-chronicle_5-_nebuchadnezzar_besieges_jerusalem-_597_bce/';
const archaeology = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7413505/';
const source = (label: string, href: string) =>
  element('a', { href, target: '_blank', rel: 'noopener noreferrer' }, label + ' ↗');
const p = (text: string) => element('p', {}, text);
const group = (...children: Node[]) => element('div', {}, ...children);
function references(...links: HTMLElement[]): HTMLElement {
  return element(
    'details',
    { class: 'case-sources' },
    element('summary', {}, 'Sources and further reading'),
    ...links,
  );
}
const note = (text: string) => element('p', { class: 'case-note' }, text);

type Visit = (year: number | 'both', eighth: boolean) => void;

function question(visit: Visit): HTMLElement {
  return group(
    element(
      'a',
      { href: '#investigations/herod', class: 'case-switch' },
      'Another investigation · The eclipse before Herod’s death →',
    ),
    element('div', { class: 'case-scene', 'aria-hidden': 'true' }),
    element('strong', { class: 'case-dates' }, '607 BCE or 587/586 BCE?'),
    p(
      'A Babylonian scribe recorded where the Moon and planets appeared among the stars. Could those observations help date the destruction of Jerusalem’s first temple?',
    ),
    action('Look up from Babylon', () => {
      visit('both', false);
    }),
    note(
      'Press Play to watch both skies at the same time after sunset. Follow the Moon or a planet, or drag either sky to look around in both years.',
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
    references(
      source('The diary and editorial notes', translation),
      source('The earlier conquest record', chronicle),
    ),
  );
}

function plot(sky: TabletSky, verdict: Verdict, enter: () => void): HTMLElement {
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
    action('Enter sky', enter),
  );
}

function compare(sky: () => Promise<TabletSky>, visit: Visit): HTMLElement {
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
        return plot(model, first, () => {
          visit(year, eighth.checked);
        });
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
    action('Play both skies together', () => {
      visit('both', eighth.checked);
    }),
    label,
    p(
      'For 588 BCE, we test a calendar that starts the first month at sunset on 2 May. For 568 BCE, the crescent model starts it on 22 April. Count the first sunset as night 1.',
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
          const lunar = all.filter(
            (v) => v.observation.kind === 'position' && v.observation.body === 'moon',
          );
          const count = (rows: readonly Verdict[]) =>
            String(rows.filter((v) => v.fits).length) + ' of ' + String(rows.length);
          return element(
            'article',
            {},
            element('strong', {}, String(year) + ' BCE'),
            element('b', {}, count(all) + ' fit'),
            element('small', {}, count(lunar) + ' Moon positions fit'),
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
      'For a fair full-year comparison, both columns now use the same calendar model and the written ninth night. The alternative May calendar specifies only two month starts, so we test it separately.',
    ),
    scores,
    note(
      'These 21 checks include positions, timings and a calendar clue. Some share a date or assumption. The counts are not probabilities.',
    ),
    element('h2', {}, 'What if the planet names are uncertain?'),
    p(
      'Some signs are damaged. One argument for 588 BCE gives the Moon more weight and counts 13 lunar matches. Compare the Moon rows above. We can test six positions against named stars. The other passages include broad constellations and missing words, so these six cannot settle the claim about all 13.',
    ),
    element('h2', {}, 'Can the eclipse decide it?'),
    p(
      'A lunar eclipse occurred in both candidate years. Line 17 describes an omitted eclipse. Without a clear eyewitness account, a calendar match alone cannot identify the year.',
    ),
    references(
      source('Diary, lines 12–17', translation),
      source(
        'The case for an alternative calendar and lunar readings',
        'https://wol.jw.org/en/wol/d/r1/lp-e/2011810',
      ),
    ),
  );
}

function conclusion(): HTMLElement {
  return group(
    p(
      'The selected observations favour 568/567 BCE for the king’s 37th year. The Moon on the written ninth night still disagrees. Moving it to night 8 improves the fit, but a calculation cannot tell us what the scribe intended.',
    ),
    element('h2', {}, 'Where does 607 BCE come from?'),
    p(
      'One reading of Jeremiah takes seventy years as the time Jerusalem lay desolate. If that period ended with a return in 537 BCE, counting back gives 607 BCE. Another reading connects the seventy years to Babylonian rule over several nations. The two readings start the clock at different events.',
    ),
    p(
      'If Jerusalem burned in the king’s 18th year, his 37th year began 19 years later. Starting from 607 BCE gives 588 BCE. That is the date that fits fewer of the diary’s observations.',
    ),
    p(
      'Now work back from 568 BCE. Counting back 19 years gives 587 BCE. Counting back 18 years gives 586 BCE. Which interval applies depends on how the historical sources count the king’s reign.',
    ),
    note(
      'A sky calculation can test a proposed date for the diary. Establishing when Jerusalem burned also requires the historical link between the diary and the destruction.',
    ),
    references(
      source(
        'The seventy-year calculation and its assumptions',
        'https://www.jw.org/en/library/magazines/wp20111001/When-Was-Ancient-Jerusalem-Destroyed-Part-One/',
      ),
      source('Jeremiah 25, verses 11–12', 'https://bible.usccb.org/bible/jeremiah/25'),
      source('How archaeologists use the destruction date', archaeology),
      source(
        'Review the historical chronology',
        'https://www.sbl-site.org/wp-content/uploads/2024/12/9781628375121.pdf#page=446',
      ),
    ),
  );
}

export function jerusalemGuide(
  sky: () => Promise<TabletSky>,
  check: (may: boolean) => void,
  visit: Visit,
  eclipses: Stage,
): Guide {
  return createGuide(
    'jerusalem',
    [
      {
        slug: 'question',
        title: 'When was Jerusalem destroyed?',
        next: 'Explore the evidence',
        content: () => question(visit),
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
        content: () => compare(sky, visit),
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
    ],
    { herod: herodChapters(eclipses, sky) },
  );
}
