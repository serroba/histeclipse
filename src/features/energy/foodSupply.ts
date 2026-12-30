import { FOOD } from '../../data/energyDownloads';
import { CURRENT, LEGACY, type FoodRecord } from '../../data/foodSupply';
import { FOOD_YEARS } from '../../data/worldYears';
import { element } from '../../ui/dom';
import { svg } from '../../ui/seaLevelChart';
import { elementAt } from '../../util/arrays';

const link = (href: string, label: string) =>
  element('a', { href, target: '_blank', rel: 'noopener' }, label);
const number = new Intl.NumberFormat('en', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const units = 'kcal per person per day';
const { first, last } = FOOD_YEARS;
const x = (year: number) => (8 + (264 * (year - first)) / (last - first)).toFixed(2);
const y = (amount: number) => (75 - (70 * (amount - 2000)) / 1100).toFixed(2);

function notes() {
  return element(
    'div',
    { class: 'energy-source' },
    element(
      'details',
      {},
      element('summary', {}, 'Why are there two estimates?'),
      element(
        'p',
        {},
        'FAO changed how it estimates food supply and the population it uses. The earlier edition covers 1961–2013. The current edition starts in 2010. Both report 2010–2013. Compare years within the same edition.',
      ),
      link(
        'https://files-faostat.fao.org/production/FBS/Key%20differences%20between%20new%20and%20old%20FBS%20June2022%20.pdf',
        'How FAO changed its methods',
      ),
    ),
    element(
      'details',
      {},
      element('summary', {}, 'From harvest to food · Download the tables'),
      element(
        'p',
        {},
        'Harvests also go to seed, processing and animal feed. Animal foods are already in the total. Adding feed would count some energy twice. Livestock counts alone cannot tell us how much work animals did.',
      ),
      element(
        'p',
        {},
        'A field can produce several harvests in one year. Harvested area can therefore exceed the land used. The wheat balance includes processed products, so its figures can differ from raw wheat harvests.',
      ),
      element(
        'ul',
        {},
        ...FOOD.tables.map(({ label, href }) => element('li', {}, link(href, label + ' (CSV)'))),
      ),
      link(FOOD.bundle, 'All five tables with credits (ZIP)'),
    ),
    element(
      'p',
      {},
      link(FOOD.csv, 'Food supply (CSV)'),
      ' · ',
      link(FOOD.notes, 'FAO sources and terms'),
    ),
  );
}

function series(
  label: string,
  span: { first: number; last: number },
  amounts: number[],
  style: string,
) {
  const d = 'M' + amounts.map((value, i) => x(span.first + i) + ',' + y(value)).join('L');
  const line = svg('path', { d, class: 'energy-line ' + style });
  const dot = svg('circle', {
    r: span === LEGACY ? '4.4' : '3',
    class: style,
    stroke: '#101a2f',
    'stroke-width': '1.2',
  });
  const reading = element('strong');
  const row = element(
    'div',
    { class: 'energy-reading ' + style },
    element('span', {}, label + ' · ' + String(span.first) + '–' + String(span.last)),
    reading,
  );
  return {
    line,
    dot,
    row,
    show(year: number) {
      const covered = year >= span.first && year <= span.last;
      dot.style.display = covered ? '' : 'none';
      reading.textContent = '—';
      if (!covered) return '';
      const value = elementAt(amounts, year - span.first);
      dot.setAttribute('cx', x(year));
      dot.setAttribute('cy', y(value));
      reading.textContent = number.format(value);
      return label + ' ' + reading.textContent;
    },
  };
}

function yearSlider(go: (year: number) => void) {
  const slider = element('input', {
    type: 'range',
    min: String(first),
    max: String(last),
    step: '1',
    'aria-label': 'Food supply year',
  });
  slider.oninput = () => {
    go(Number(slider.value));
  };
  return slider;
}

export function foodSupply(
  file: FoodRecord,
  go: (year: number) => void,
): { root: HTMLElement; show(year: number): string } {
  const earlier = series('Earlier', LEGACY, file.legacy, 'food-earlier');
  const current = series('Current', CURRENT, file.current, 'food-current');
  const plot = svg('svg', {
    viewBox: '0 0 280 80',
    preserveAspectRatio: 'none',
    'aria-hidden': 'true',
  });
  const cursor = svg('line', { y1: '0', y2: '80', stroke: 'white', 'stroke-width': '1' });
  plot.append(earlier.line, current.line, cursor, earlier.dot, current.dot);
  const slider = yearSlider(go);
  const caption = element('div', { class: 'energy-caption' });
  const choices = [first, CURRENT.first, LEGACY.last, last].map((year) => {
    const button = element('button', { type: 'button' }, String(year));
    button.onclick = () => {
      go(year);
    };
    return button;
  });
  const chart = element(
    'div',
    {},
    earlier.row,
    current.row,
    element('div', { class: 'energy-plot' }, plot, slider),
    element(
      'div',
      { class: 'energy-axis' },
      element('span', {}, '1961'),
      element('span', {}, '2,000–3,100 ' + units),
      element('span', {}, '2024'),
    ),
    element('div', { class: 'world-years' }, ...choices),
  );
  const jump = element('button', { type: 'button' });
  const root = element(
    'div',
    { class: 'world-readings food-supply' },
    caption,
    chart,
    jump,
    notes(),
  );
  return {
    root,
    show(year: number) {
      const gap = year < first || year > last;
      chart.hidden = gap;
      jump.hidden = !gap;
      if (gap) {
        const target = year < first ? first : last;
        const message = 'No world food estimate for ' + String(year);
        caption.textContent =
          message +
          '. FAO covers 1961–2024.' +
          (year < first ? ' Earlier regional records cannot establish a world average.' : '');
        jump.textContent = 'Go to ' + String(target);
        jump.onclick = () => {
          go(target);
        };
        return message;
      }
      caption.textContent =
        'FAO estimates how much food was available per person each day. Individual diets vary.';
      const values =
        [earlier.show(year), current.show(year)].filter(Boolean).join(' · ') + ' ' + units;
      cursor.setAttribute('x1', x(year));
      cursor.setAttribute('x2', x(year));
      slider.value = String(year);
      slider.setAttribute('aria-valuetext', String(year) + ', ' + values);
      choices.forEach((button) => {
        button.setAttribute('aria-pressed', String(button.textContent === String(year)));
      });
      return values;
    },
  };
}
