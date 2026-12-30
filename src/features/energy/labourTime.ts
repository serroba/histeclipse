import { LABOUR } from '../../data/energyDownloads';
import type { LabourRecord } from '../../data/labour';
import { LABOUR_YEARS } from '../../data/worldYears';
import { element } from '../../ui/dom';
import { elementAt } from '../../util/arrays';
import { labourHistory } from './labourHistory';
import { productionChart } from './productionChart';

const link = (href: string, label: string) =>
  element('a', { href, target: '_blank', rel: 'noopener' }, label);
const { first, last } = LABOUR_YEARS;
const billions = (hours: number) => (hours / 1e9).toFixed(2) + ' billion hours';

function example(title: string, description: string, file: string, label: string) {
  return element(
    'details',
    {},
    element('summary', {}, title),
    element('p', {}, description),
    link(file, label + ' (CSV)'),
  );
}

function factoryWeeks(): HTMLDetailsElement {
  return element(
    'details',
    {},
    element('summary', {}, 'Factory weeks · 1840–1950'),
    element(
      'p',
      {},
      'The US series gives 68.4 hours a week in 1840, 63 in 1870 and 40.5 in 1950. Records mix actual, paid and scheduled hours and sometimes cover only men. Repeated values can reflect estimates.',
    ),
    element(
      'p',
      {},
      'The early sample covers four series. Ireland and the United Kingdom may overlap. The later sample covers eight. Borders changed, so compare dates within each series.',
    ),
    'Gilmore · CC BY-SA 4.0 · ',
    link(LABOUR.examples.earlyWeeks, '1840–1860 (CSV)'),
    ' · ',
    link(LABOUR.examples.manufacturing, '1870–1950 (CSV)'),
  );
}

function evidence(file: LabourRecord) {
  const { oxen, care, malmo, london, cycling } = LABOUR.examples;
  return element(
    'div',
    { class: 'energy-source' },
    element(
      'p',
      {},
      link(LABOUR.csv, 'World hours by sex (CSV)'),
      ' · ',
      link(LABOUR.notes, 'Sources and terms'),
    ),
    element('strong', {}, 'Historical comparisons · Separate timelines'),
    labourHistory(file, 'farm'),
    labourHistory(file, 'sample'),
    example(
      'Building the White House · February 1795',
      'A payroll for carpenters and joiners in Washington records 308½ days across 17 entries. Individual entries range from 7½ to 23 days. The roll includes enslaved workers whose wages went to their enslavers. It gives no hours per day.',
      LABOUR.examples.washington,
      'US National Archives · Payroll summary',
    ),
    factoryWeeks(),
    example(
      'Pulling a plough · Vermont, 1868',
      'Four horses pulled a plough nearly 399 metres in six timed passes. Multiplying the recorded pulling force by the distance of each pass gives about 977 kilojoules in 387 seconds. That averages 2.52 kilowatts for the team while pulling. It tells us little about a full day with turns and rest.',
      LABOUR.examples.traction,
      'Brattleboro · Six plough trials',
    ),
    example(
      'Horse hours · 27 US farms, 1909–1914',
      'Annual work averaged 1,053 hours per horse on the Illinois farms and 1,020 in New York. Two tables give Ohio as 866 and 867. Each group covers different years. These records give no measure of pulling force.',
      LABOUR.examples.horses,
      'USDA · Hours per horse',
    ),
    example(
      'Why team size matters · US haying, 1921',
      'On 354 farms with one tractor each, haying took 157 animal-hours per farm on average. Animals worked in pairs, so that represents 78½ hours of team work. Other tasks could use larger teams. Weighting each group by farm count reproduces the survey average of 482 hours per owned animal across all tasks.',
      LABOUR.examples.hay,
      'USDA · Four haying tasks',
    ),
    example(
      'US manufacturing payrolls · 1939–1950',
      'In January 1939, US factories reported 7.68 million production and nonsupervisory jobs averaging 36.7 paid hours a week. Payrolls count jobs, including second jobs. Paid time can include leave and standby.',
      LABOUR.examples.payroll,
      'Bureau of Labor Statistics monthly records',
    ),
    example(
      'Working oxen · US farms, 1850–1890',
      'The census counted 1,700,744 working oxen in 1850 and 1,117,494 in 1890. Farm coverage and territory changed. The counts tell us little about time spent pulling or the loads moved. The farm model above estimates work from assumptions about time and power.',
      oxen,
      'Five US census counts',
    ),
    example(
      'Household work and care · US, 2024',
      'People aged 15 and over averaged 2.01 hours a day on household activities and 0.51 helping household members. That adds up to about 151 minutes a day. The US survey counts the main activity, including days with none. Child supervision can overlap other tasks. Adding these averages to the ILO figures would mix different populations.',
      care,
      'Bureau of Labor Statistics diary averages',
    ),
    example(
      'Days on one payroll · Malmö, 1517–1799',
      'In years when one employer bought at most 100 days of labour, unskilled men on its payroll averaged 4.94 paid days each. In years above 4,000 days they averaged 24.8. Gary grouped surviving records by demand. A gap in this payroll can mean work elsewhere.',
      malmo,
      'Paid days by skill and demand',
    ),
    example(
      'Women’s time · London, 1748–61 and 1829–31',
      'Sheng estimated annual paid hours from court testimony. The estimates rise from 3,070 to 3,169 hours. Excluding activities closely tied to the alleged offence gives 2,298 and 2,538. Witnesses could more easily see work in public than care at home. These estimates cannot represent all women.',
      london,
      'Paid and unpaid time estimates',
    ),
    example(
      'When can we calculate work? · Cycling study, 2014',
      'Fourteen trained male cyclists alternated 30 seconds under load with 30 seconds unloaded. Their average 464 watts under load for 900 seconds gives 417.6 kilojoules at the pedals. The same work follows from 232 watts over the full 1,800 seconds. This experiment cannot tell us how hard people worked on a farm.',
      cycling,
      'Nicolò and colleagues’ trials',
    ),
  );
}

export function labourTime(
  file: LabourRecord,
  go: (year: number) => void,
): { root: HTMLElement; show(year: number): string } {
  const chart = productionChart(
    { ...LABOUR_YEARS, output: file.weekly },
    billions,
    'Weekly hours year',
    go,
  );
  const note = element('p', { class: 'energy-caption' });
  const total = element('strong');
  const mean = element('strong');
  chart.root.prepend(
    element('div', { class: 'energy-reading' }, element('span', {}, 'World · per week'), total),
    element('div', { class: 'energy-reading' }, element('span', {}, 'Per employed person'), mean),
  );
  const jump = element('button', { type: 'button' });
  const root = element(
    'div',
    { class: 'world-readings labour-time' },
    note,
    chart.root,
    jump,
    evidence(file),
  );
  return {
    root,
    show(year: number) {
      const value = chart.show(year);
      jump.hidden = value !== null;
      if (value === null) {
        const target = year < first ? first : last;
        const message = 'No world hours estimate for ' + String(year);
        note.textContent =
          message +
          '. This ILO series covers 2005–2024. Explore the separate historical comparisons below. We omit 2025–2027 because the edition includes projections and the totals differ from the breakdown by sex.';
        jump.textContent = 'Go to ' + String(target);
        jump.onclick = () => {
          go(target);
        };
        return message;
      }
      note.textContent =
        'The ILO models weekly hours in the main job, filling gaps in national reports. Hours alone cannot tell us how much energy people used or how much work animals did.';
      total.textContent = value;
      mean.textContent = elementAt(file.means, year - first).toFixed(2) + ' hours per week';
      return value + ' per week · ' + mean.textContent + ' per employed person';
    },
  };
}
