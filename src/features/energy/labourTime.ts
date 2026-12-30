import { LABOUR } from '../../data/energyDownloads';
import type { LabourRecord } from '../../data/labour';
import { LABOUR_YEARS } from '../../data/worldYears';
import { element } from '../../ui/dom';
import { elementAt } from '../../util/arrays';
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

function evidence() {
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
    element('strong', {}, 'Separate examples · Each has its own dates'),
    example(
      'Working oxen · US farms, 1850–1890',
      'The census counted 1,700,744 working oxen in 1850 and 1,117,494 in 1890. Farm coverage and territory changed. The counts tell us little about time spent pulling or the loads moved. We have no world series for animal work.',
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
    evidence(),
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
          '. This ILO series covers 2005–2024. Earlier local records cannot fill the gap. We omit 2025–2027 because the edition includes projections and the totals differ from the breakdown by sex.';
        jump.textContent = 'Go to ' + String(target);
        jump.onclick = () => {
          go(target);
        };
        return message;
      }
      note.textContent =
        'The ILO models weekly hours in employment, filling gaps in national reports. Hours alone cannot tell us how much energy people used or how much work animals did.';
      total.textContent = value;
      mean.textContent = elementAt(file.means, year - first).toFixed(2) + ' hours per week';
      return value + ' per week · ' + mean.textContent + ' per employed person';
    },
  };
}
