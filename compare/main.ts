import * as v from 'valibot';
import { EnergyMetabolismSchema } from '../src/data/energyMetabolism';
import { WorldEnergySchema, WorldPopulationSchema } from '../src/data/worldEnergy';
import { element as el } from '../src/ui/dom';
import { elementAt } from '../src/util/arrays';
import { population1800 } from '../src/features/energy/population1800';
import {
  national,
  globalSupply,
  formations,
  decade,
  peak,
  type Metric,
} from '../src/data/societyRates';
import { plot, type Track } from '../src/features/energy/societyPlot';
import {
  link,
  p,
  field,
  params,
  fmt,
  save,
  select,
  read,
  table,
  num,
  globeYear,
  mapLink,
} from './helpers';
import { addTrade } from './trade';
import { industrial } from '../src/data/industrialRates';
import { industryNotes } from './industry';
import { cases } from './cases';

const content = document.querySelector<HTMLElement>('#content');
if (!content) throw new Error('Missing comparison');
const view = params.get('view');
const world = view === 'world';
const industry = view === 'industry';
document
  .getElementById(
    industry ? 'industry' : world ? 'world' : view === 'history' ? 'history' : 'final',
  )
  ?.setAttribute('aria-current', 'page');

function number(value: number | null, unit: string) {
  return value === null
    ? 'Unavailable'
    : fmt(value, value < 1 ? 4 : value < 100 ? 2 : 0) + ' ' + unit;
}

function summary(
  track: Track,
  cursor: number,
  metric: Metric,
  code: string,
  axis: string,
  href: string,
) {
  const { name, origin, points } = track;
  const year = cursor + origin;
  const row = points.find((r) => r.year === year);
  const card = el('article', {}, el('h2', {}, name + ' · ' + String(year)));
  if (axis === 'formation') {
    const source = formations.get(code);
    if (source) card.append(link(source.url, 'Formation · ' + String(source.year) + ' (UN)'));
  } else if (axis === 'peak') {
    const count = peak(points, metric)?.count ?? 1;
    card.append(
      p(
        'Highest observed · ' +
          String(origin) +
          (count > 1 ? ' · First of ' + String(count) + ' ties' : ''),
      ),
    );
  }
  if (!row) {
    card.append(p('Outside the observation window.'));
    return card;
  }
  const watts = number(row.person, 'W/person');
  const power =
    world && row.power !== null ? number(row.power / 1000, 'TW') : number(row.power, 'GW');
  const change = decade(points, year, metric);
  card.append(
    el('strong', {}, metric === 'person' ? watts : power),
    p(
      (metric === 'person' ? power : watts) +
        (row.population === null ? '' : ' · ' + fmt(row.population) + ' residents'),
    ),
    p(
      change === null
        ? 'No continuous 10-year comparison.'
        : (change > 0 ? '+' : '') +
            fmt(change, 1) +
            '% since ' +
            String(year - 10) +
            ' · ' +
            (metric === 'person' ? 'per person' : 'total power'),
    ),
    el('small', {}, row.flag + ' ' + row.note),
  );
  if (row.power !== null) card.append(link(href, 'Open ' + String(year) + ' on the globe ↗'));
  return card;
}

function wheat(rows: string[][], year: number) {
  const row = rows.find((r) => num(r, 0) === year);
  if (!row) return p('US wheat exposure is available from 2010 to 2024.');
  return el(
    'details',
    {},
    el('summary', {}, 'US wheat · ' + String(year) + ' · ' + fmt(num(row, 11), 1) + '% imported'),
    p(
      'Imports ' +
        fmt(num(row, 4)) +
        ' kt ÷ (production ' +
        fmt(num(row, 10)) +
        ' kt + imports). Exports ' +
        fmt(num(row, 5)) +
        ' kt. Stock build ' +
        fmt(num(row, 7)) +
        ' kt (negative means drawdown).',
    ),
    p(
      'FAO imputed flows. This is gross wheat exposure before exports and stock changes. US oil coverage differs in the UN balance. Wheat trade cannot establish energy dependence. ',
      link('../accounts/#trade', 'Matched US account'),
    ),
  );
}

async function json(path: string): Promise<unknown> {
  return (await read('data/' + path + '.json')).json();
}

async function annual(root: HTMLElement) {
  const historyRows = industry ? (await table('comparison/industry')).rows : null;
  const basis = select(
    [
      ['all', 'Full estimate'],
      ['fuels', 'Excluding food and feed'],
      ['coal', 'Coal only'],
    ],
    params.get('basis'),
    'all',
  );
  const file =
    industry || world ? null : v.parse(EnergyMetabolismSchema, await json('energy-metabolism'));
  const energy = world ? v.parse(WorldEnergySchema, await json('world-energy')) : null;
  const people = world
    ? v.parse(WorldPopulationSchema, await json('world-energy-population'))
    : null;
  const supply = energy && people ? globalSupply(energy, people.worldPopulation) : [];
  const options: [string, string][] = Object.entries(file?.countries ?? {})
    .map(([code, r]) => [code, r.name] as [string, string])
    .sort((a, b) => a[1].localeCompare(b[1], 'en'));
  const a = select(options, params.get('a'), 'DNK');
  const b = select(options, params.get('b'), a.value === 'CHN' ? 'DNK' : 'CHN');
  const metric = select(
    [
      ['person', 'Watts per person'],
      ['power', world ? 'Total power · TW' : 'Total power · GW'],
    ],
    params.get('metric'),
    world ? 'power' : 'person',
  );
  const axis = select(
    [
      ['calendar', 'Calendar year'],
      ['peak', 'Years from peak'],
      ['formation', 'Years from formation'],
    ],
    params.get('axis'),
    'calendar',
  );
  const slider = el('input', { type: 'range', 'aria-label': 'Comparison year' });
  const date = el('output');
  const figure = el('div', { class: 'figure' });
  const cards = el('section', { class: 'pair readings', 'aria-live': 'polite' });
  const extra = el('div');
  const notes = el('div', { class: 'notes' });
  const controls = el('div', { class: 'pair' }, field('Measure', metric));
  if (file) controls.append(field('Align by', axis));
  if (industry) controls.append(field('Energy inputs', basis));
  const title = industry
    ? 'Reconstructed energy inputs for England and Wales and Sweden. The full estimate includes food and draught feed. Fuel coverage differs.'
    : world
      ? 'Commercial primary supply before conversion. Traditional biomass is excluded.'
      : 'Energy delivered to end users across the economy, including industry and transport.';
  root.replaceChildren(p(title));
  if (world && params.get('year') === '1800')
    root.append(
      p(
        '1800 is a separate estimate including traditional fuels. ',
        link('#benchmark', 'See 1800 and the population assumptions ↓'),
      ),
    );
  if (file)
    root.append(
      el('div', { class: 'pair choices' }, field('First area', a), field('Second area', b)),
    );
  const earlier = el('button', { type: 'button', 'aria-label': 'Previous year' }, '−');
  const later = el('button', { type: 'button', 'aria-label': 'Next year' }, '+');
  root.append(
    controls,
    el(
      'div',
      { class: 'panel' },
      figure,
      el('div', { class: 'scrub' }, earlier, slider, later, date),
    ),
    cards,
    extra,
    notes,
  );
  let data: Promise<Awaited<ReturnType<typeof table>>> | undefined;
  let version = 0;
  function trade(year: number) {
    const current = ++version;
    data ??= table('accounts/trade');
    void data
      .then((result) => {
        if (current === version) extra.replaceChildren(wheat(result.rows, year));
      })
      .catch(() => {
        data = undefined;
        if (current === version)
          extra.replaceChildren(
            p('Wheat data unavailable. ', link('../accounts/#trade', 'Open the trade account')),
          );
      });
  }
  function draw(initial = false, reset = false) {
    const m: Metric = metric.value === 'power' ? 'power' : 'person';
    const codes = industry ? ['EW', 'SE'] : world ? ['WORLD'] : [a.value, b.value];
    const series = codes.map((code) =>
      historyRows
        ? industrial(historyRows, code, basis.value).filter((p) => p.year <= 1914)
        : file
          ? national(file, code)
          : supply,
    );
    const anchors = codes.map((code) => formations.get(code)?.year);
    const peaks = series.map((points) => peak(points, m)?.year);
    const disabledPeak = peaks.some((y) => y === undefined);
    const disabledFormation = anchors.some((y) => y === undefined);
    elementAt(Array.from(axis.options), 1).disabled = disabledPeak;
    elementAt(Array.from(axis.options), 2).disabled = disabledFormation;
    if (
      world ||
      industry ||
      (axis.value === 'peak' && disabledPeak) ||
      (axis.value === 'formation' && disabledFormation)
    )
      axis.value = 'calendar';
    const tracks = series.map((points, i) => {
      const origin =
        (axis.value === 'peak' ? peaks[i] : axis.value === 'formation' ? anchors[i] : 0) ?? 0;
      const name = industry
        ? i === 0
          ? 'England and Wales'
          : 'Sweden'
        : (file?.countries[elementAt(codes, i)]?.name ?? 'World');
      return {
        origin,
        name,
        points: axis.value === 'formation' ? points.filter((r) => r.year >= origin) : points,
      };
    });
    const years = tracks.flatMap((t) => t.points.map((r) => r.year - t.origin));
    const first = Math.min(...years),
      last = Math.max(...years);
    const requested = initial ? Number(params.get('year') ?? NaN) : Number(slider.value);
    const preferred = axis.value === 'calendar' ? last : axis.value === 'formation' ? 1 : 0;
    const cursor =
      reset || !Number.isInteger(requested) || requested < first || requested > last
        ? preferred
        : requested;
    slider.min = String(first);
    slider.max = String(last);
    slider.value = String(cursor);
    earlier.disabled = cursor === first;
    later.disabled = cursor === last;
    date.textContent = (cursor > 0 && axis.value !== 'calendar' ? '+' : '') + String(cursor);
    const unit = m === 'person' ? 'W/person' : world ? 'TW' : 'GW';
    const display =
      world && m === 'power'
        ? tracks.map((t) => ({
            ...t,
            points: t.points.map((r) => ({ ...r, power: (r.power ?? 0) / 1000 })),
          }))
        : tracks;
    const label =
      axis.value === 'calendar'
        ? String(first) + '–' + String(last)
        : axis.value === 'peak'
          ? 'Years from observed peak'
          : 'Years from formation';
    const dates = tracks.map((t) => t.name + ' · ' + String(cursor + t.origin)).join(', ');
    slider.setAttribute(
      'aria-valuetext',
      axis.value === 'calendar' ? String(cursor) : label + ' · ' + String(cursor) + ' · ' + dates,
    );
    figure.replaceChildren(
      el(
        'div',
        { class: 'caption' },
        unit +
          ' · ' +
          label +
          (axis.value === 'calendar' ? '' : ' · Each series has its own calendar date.'),
      ),
      el(
        'div',
        { class: 'values' },
        ...display.map((track) => {
          const year = cursor + track.origin;
          const row = track.points.find((r) => r.year === year);
          return el(
            'span',
            {},
            track.name + ' · ' + String(year) + ' ',
            el('b', {}, number(row?.[m] ?? null, unit)),
          );
        }),
      ),
      plot(display, m, first, last, cursor, unit),
    );
    cards.replaceChildren(
      ...tracks.map((track, i) => {
        const code = elementAt(codes, i);
        const href = mapLink(
          track.origin + cursor,
          code,
          code === a.value ? b.value : a.value,
          m,
          basis.value,
        );
        if (track === tracks[0]) globeYear(href);
        const card = summary(track, cursor, m, code, axis.value, href.href);
        const country = file?.countries[code];
        const year = track.origin + cursor;
        const final = country ? country.tj[year - file.first] : null;
        if (country && typeof final === 'number') addTrade(card, country.area, year, final);
        return card;
      }),
    );
    extra.replaceChildren();
    if (industry) {
      notes.replaceChildren(industryNotes());
    } else if (energy) {
      const i = cursor - energy.first;
      const mix = el('article', {}, el('h2', {}, 'World mix · ' + String(cursor)));
      for (const [fuel, values] of Object.entries(energy.fuels).sort(
        ([, x], [, y]) => elementAt(y, i) - elementAt(x, i),
      )) {
        const share = (100 * elementAt(values, i)) / elementAt(energy.supply, i);
        mix.append(
          el(
            'div',
            { class: 'fuel' },
            fuel,
            el('meter', { min: '0', max: '100', value: String(share), 'aria-label': fuel }),
            fmt(share, 1) + '%',
          ),
        );
      }
      cards.append(mix);
      extra.append(
        el(
          'article',
          {},
          el('h2', { id: 'benchmark' }, '1800 · Separate estimate'),
          p(
            'About 20 EJ in a year, or 0.63 TW including traditional fuels. Population assumptions alone give roughly 560–780 W per person. The annual series starts in 1965.',
          ),
          population1800(energy.benchmark.approximateEJ),
        ),
      );
      notes.replaceChildren(
        p(
          'Fuel shares use the published total and may differ slightly from 100%. ',
          link('../accounts/#primary', 'Compare national shares, 2015–2025'),
          ' · ',
          link('../data/#world-energy', 'Energy Institute and population sources'),
        ),
      );
    } else if (file) {
      const window = String(file.first) + '–' + String(file.last);
      version++;
      const us = tracks.find((_, i) => codes[i] === 'USA');
      if (us) trade(us.origin + cursor);
      notes.replaceChildren(
        p(
          'Lines stop at missing years and reporting changes. A decade compares the selected rate with the same measure ten years earlier. A zero base gives no percentage.',
        ),
        p(
          'Peak uses the earliest maximum in ' +
            window +
            ' for this measure.' +
            (disabledPeak
              ? ' Unavailable with gaps, changes of scope or no positive values.'
              : '') +
            ' Formation uses calendar years from documented state succession. South Sudan formed in July 2011 and its data start in 2012. ',
          link('?a=CZE&b=SSD&axis=formation&year=1', 'Try Czechia and South Sudan'),
          ' or ',
          link('?a=SVK&b=CZE&axis=formation&year=0', 'Slovakia and Czechia'),
          '. Other dates remain unverified here.',
        ),
        p(
          'Reporting areas can differ from the globe’s 2024 outlines. No rate is assigned to a historical empire. ',
          link('../data/#energy-metabolism', 'UNdata and World Bank sources'),
          ' · ',
          link('?a=USA&b=SWE&year=2024', 'US wheat and energy'),
        ),
      );
    }
    if (initial && Number.isFinite(requested) && requested !== cursor)
      notes.prepend(p('Requested date outside this series. Showing ' + String(cursor) + '.'));
    save({
      view: industry ? 'industry' : world ? 'world' : 'final',
      metric: m,
      year: String(cursor),
      ...(industry
        ? { basis: basis.value }
        : world
          ? {}
          : { a: a.value, b: b.value, axis: axis.value }),
    });
  }
  draw(true);
  for (const control of [a, b, axis, metric, basis])
    control.onchange = () => {
      draw(false, control === axis || axis.value !== 'calendar');
    };
  slider.oninput = () => {
    draw();
  };
  earlier.onclick = () => {
    slider.stepDown();
    draw();
  };
  later.onclick = () => {
    slider.stepUp();
    draw();
  };
  window.addEventListener('resize', () => {
    draw();
  });
}

void (view === 'history' ? cases(content) : annual(content)).catch(() => {
  content.replaceChildren(
    p(
      'Unable to read the observations. ',
      link(location.href, 'Try again'),
      ' or ',
      link('../accounts/', 'open the source tables'),
      '.',
    ),
  );
});
