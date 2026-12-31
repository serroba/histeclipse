import { element as el } from '../src/ui/dom';
import { elementAt } from '../src/util/arrays';
import { field, globeYear, link, mapLink, num, p, params, save, select, table } from './helpers';
import {
  britain,
  rome,
  national,
  western,
  eastern,
  tikal,
  type Snapshot,
} from '../src/data/societyCases';
import { newcastle, london, sagalassos } from '../src/data/societyHistory';
export async function cases(root: HTMLElement): Promise<void> {
  const [coal, roman, modern] = await Promise.all([
    table('accounts/coal'),
    table('energy-society/cases/roman-scenarios'),
    table('comparison/snapshots'),
  ]);
  const groups = new Map<string, [string, Snapshot[]]>([
    ['industrial-britain', ['Industrial Britain', coal.rows.map(britain)]],
    ['united-states', ['United States', modern.rows.map((r) => national(r, false))]],
    [
      'sweden',
      ['Sweden', modern.rows.filter((r) => num(r, 0) >= 1970).map((r) => national(r, true))],
    ],
    ['rome', ['Rome', roman.rows.map(rome)]],
    ['sagalassos', ['Sagalassos', [sagalassos]]],
    ['newcastle', ['Newcastle shipments', newcastle]],
    ['london', ['London imports', london]],
    ['western-han', ['Western Han', western]],
    ['eastern-han', ['Eastern Han', eastern]],
    ['tikal', ['Tikal', tikal]],
  ]);
  const choices: [string, string][] = Array.from(groups, ([id, [label]]) => [id, label]);
  const a = select(choices, params.get('a'), 'industrial-britain');
  const b = select(
    choices,
    params.get('b'),
    a.value === 'united-states'
      ? 'industrial-britain'
      : a.value === 'rome'
        ? 'eastern-han'
        : 'united-states',
  );
  function side(area: HTMLSelectElement, id: string, which: string) {
    const date = el('select');
    const display = el('div', { 'aria-live': 'polite' });
    const card = el(
      'article',
      {},
      field(which + ' society', area),
      field(which + ' observation', date),
      display,
    );
    function update(initial: boolean) {
      const rows = groups.get(area.value)?.[1] ?? [];
      const request = initial ? params.get(id) : null;
      const year = Number(params.get('year') ?? 1850);
      const selected =
        rows.find((r) => r.label === request) ??
        rows.find((r) => r.year === year) ??
        rows.reduce((best, row) =>
          Math.abs(row.year - year) < Math.abs(best.year - year) ? row : best,
        );
      date.replaceChildren(...rows.map((r) => el('option', { value: r.label }, r.label)));
      date.value = selected.label;
      date.disabled = rows.length === 1;
      function render() {
        const row = elementAt(rows, date.selectedIndex);
        if (area === a) globeYear(mapLink(row.year, area.value));
        display.replaceChildren(
          el('h2', {}, row.basis),
          el('strong', {}, row.headline),
          p(row.detail),
          el('small', {}, row.limit),
          p(
            link(row.source, 'Evidence ↗'),
            ' · ',
            link(mapLink(row.year, area.value).href, 'Globe at start of period ↗'),
          ),
        );
      }
      date.onchange = () => {
        render();
        sync();
      };
      render();
    }
    area.onchange = () => {
      update(false);
      sync();
    };
    update(true);
    return { card, date };
  }
  const left = side(a, 'left', 'First');
  const right = side(b, 'right', 'Second');
  function sync() {
    save({
      view: 'history',
      a: a.value,
      b: b.value,
      left: left.date.value,
      right: right.date.value,
    });
  }
  root.replaceChildren(
    p(
      'Choose each date independently. These records cover different activities and territories. The figures cannot rank whole societies.',
    ),
    ...(params.has('year')
      ? [
          p(
            'Globe year ' +
              String(
                Math.abs(Number(params.get('year'))) + (Number(params.get('year')) <= 0 ? 1 : 0),
              ) +
              (Number(params.get('year')) <= 0 ? ' BCE' : ' CE') +
              '. Only the listed observations are available. Check the period on each card.',
          ),
        ]
      : []),
    p(link('?view=industry', 'Compare England and Wales with Sweden, 1800–1914 →')),
    el('section', { class: 'pair choices' }, left.card, right.card),
    el(
      'div',
      { class: 'notes' },
      p(
        link(
          '?view=history&a=industrial-britain&b=industrial-britain&left=1850&right=1900',
          'UK coal over 50 years',
        ),
        ' · ',
        link('?view=history&a=newcastle&b=london&year=1700', 'British coal ports'),
        ' · ',
        link('?view=history&a=sweden&b=sweden&left=1989&right=1990', 'Sweden’s aviation change'),
        ' · ',
        link(
          '?view=history&a=rome&b=rome&left=100+CE+%C2%B7+low&right=100+CE+%C2%B7+high',
          'Roman fuel scenarios',
        ),
      ),
      p(
        'Ranges test assumptions. They are neither measured totals nor statistical confidence intervals. ',
        link('../downloads/comparison/sources.txt', 'Sources, calculations and licences'),
        ' · ',
        link('../downloads/comparison/snapshots.csv', 'US and Swedish snapshots (CSV)'),
        ' · ',
        link('../accounts/#records', 'Historical records'),
      ),
    ),
  );
  sync();
}
