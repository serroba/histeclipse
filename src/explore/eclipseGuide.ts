/** Static reading companion to the simulator. Only the build and the dev server import it. */
import { greatestEclipseUT } from '../data/catalog.ts';
import { creditHtml, escaped, link } from '../data/dataPage.ts';
import { famousDate, type FamousEclipse } from '../data/famousEclipses.ts';
import type { LunarCatalog, LunarEclipse } from '../data/lunarCatalog';
import type { SolarCatalog, SolarEclipse } from '../data/solarCatalog';
import {
  describeLunarEclipse,
  describeSolarEclipse,
  eclipseMoment,
  eclipseMomentAt,
  findSelected,
  isSolar,
} from '../eclipses/describe.ts';
import { maximumEclipseAt } from '../eclipses/solar.ts';
import { altitude, longitudeUncertainty, shiftLongitude } from '../eclipses/visibility.ts';
import sources from '../sources/sources.json' with { type: 'json' };
import citations from '../sources/citations.json' with { type: 'json' };
import rotation from '../sources/whys/delta-t.json' with { type: 'json' };
import { formatMoment } from '../time/moment.ts';
import type { DeltaT } from '../time/deltaT';
import { formatCalendar, formatDate, formatTimeOfDay } from '../time/format.ts';

export const SITE = 'https://histeclipse.limits.world/';
const INDEX = 'eclipses/';
const METHOD = 'science/delta-t/';
const route = (entry: FamousEclipse): string => INDEX + entry.id + '/';

interface RecordPage {
  entry: FamousEclipse;
  event: SolarEclipse | LunarEclipse;
  uncertainty: number;
  view: string;
}

function page(path: string, name: string, description: string, body: string): string {
  const root = '../'.repeat(path.split('/').length - 1);
  const title = escaped(name + ' | histeclipse');
  const url = SITE + path;
  const article = path !== INDEX;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${escaped(description)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="${article ? 'article' : 'website'}">
<meta property="og:site_name" content="histeclipse">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${escaped(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}earth-and-sky.png">
<meta property="og:image:alt" content="Earth and sky through time, with a solar eclipse over a dark sky">
<meta name="twitter:card" content="summary_large_image">
<link rel="describedby" href="${root}llms.txt" type="text/plain">
<link rel="icon" href="${root}favicon.svg">
<link rel="stylesheet" href="${root}explore/guide.css">
<link rel="stylesheet" href="${root}explore/eclipses.css">
</head>
<body>
<header>
<a class="brand" href="${root}"><img src="${root}favicon.svg" width="30" height="30" alt="">histeclipse</a>
<nav aria-label="Field guide">${link(root + 'explore/', 'Field guide')}${article ? link(root + INDEX, 'Eclipses') : link(root + 'data/', 'Data catalogue')}</nav>
</header>
<main>${body}</main>
<footer>${link(root + 'explore/', 'Explore Earth and sky')} · ${link(root + 'data/', 'Browse the data')}</footer>
</body>
</html>\n`;
}

const description =
  'Compare historical accounts with calculated solar and lunar eclipses. Check what was visible at each place and follow the evidence for disputed dates.';

function index(records: readonly RecordPage[]): string {
  const rows = records
    .map(
      ({ entry, event }) => `
    <li><a href="${entry.id}/">
      <span class="date">${formatDate(eclipseMoment(event))}</span>
      <span class="name">${escaped(entry.title)}</span>
      <span class="kind ${entry.kind}">${entry.kind}</span>
      <span class="confidence">${entry.confidence}</span>
      <span aria-hidden="true">→</span>
    </a></li>`,
    )
    .join('');
  return page(
    INDEX,
    'Solar and lunar eclipse records',
    description,
    `
    <div class="intro"><p class="label">Field guide &nbsp; / &nbsp; Astronomy</p>
      <h1>Eclipse records</h1><p>${description}</p>
      <div class="actions">${link('../' + METHOD, 'How Earth’s rotation shifts an eclipse path →')}</div>
    </div>
    <section aria-labelledby="chronology">
      <h2 id="chronology">From ancient accounts to predictions</h2>
      <p>Dates give the day of greatest eclipse in Universal Time. Local dates can differ by a day.
      For historical accounts, secure, probable and debated describe how closely the record matches the proposed event.</p>
      <ol class="records">${rows}</ol>
    </section>`,
  );
}

function atPlace(
  event: SolarEclipse | LunarEclipse,
  place: NonNullable<FamousEclipse['place']>,
  offset: number,
): string {
  if (isSolar(event)) {
    const peak = maximumEclipseAt(event.elements, event.deltaT + offset, place);
    if (peak === null) return 'No eclipse';
    const { phase, magnitude } = peak.circumstances;
    if (phase === 'partial') return 'Partial · ' + (magnitude * 100).toFixed(1) + '%';
    return phase === 'total' ? 'Total' : 'Annular';
  }
  const [latitude, longitude] = event.sublunar;
  const degrees = altitude(
    shiftLongitude({ latitude, longitude }, longitudeUncertainty(offset)),
    place,
  );
  return Math.abs(degrees).toFixed(1) + '° ' + (degrees > 0 ? 'above' : 'below');
}

/** Show the same three samples as the simulator, including cases where the phase changes. */
function localView({ entry, event, uncertainty }: RecordPage): string {
  const place = entry.place;
  if (!place) return '';
  const shift = String(Math.round(uncertainty)) + ' s';
  const results = [-uncertainty, 0, uncertainty]
    .map(
      (offset, i) =>
        `<div><dt>${i === 1 ? 'Model ΔT' : (i === 0 ? 'ΔT − ' : 'ΔT + ') + shift}</dt><dd>${atPlace(event, place, offset)}</dd></div>`,
    )
    .join('');
  const caption = !isSolar(event)
    ? 'The Moon’s height above or below the horizon at greatest eclipse, ignoring refraction and parallax.'
    : entry.seen === 'total'
      ? 'The Moon covers the entire Sun at this location in all three calculations.'
      : 'Percentages give the fraction of the Sun’s diameter covered at local maximum.';
  return `<section><p class="label">Local visibility</p><h2>${escaped(place.name)}</h2>
    <p>How does the view change if ΔT is one standard error lower or higher?</p>
    <dl class="samples">${results}</dl><p class="note">${caption}</p>
    </section>`;
}

function citation(id: keyof typeof citations): string {
  return `<li itemprop="citation">${link(sources[id].url, citations[id])}</li>`;
}

function neighbour(entry: FamousEclipse | undefined, direction: string): string {
  if (!entry) return '';
  return `<a href="../${entry.id}/"><span class="label">${direction}</span>${escaped(entry.title)}</a>`;
}

function article(record: RecordPage, previous?: FamousEclipse, next?: FamousEclipse): string {
  const { entry, event, uncertainty, view } = record;
  const moment = eclipseMoment(event);
  const date = formatDate(moment);
  const words = isSolar(event) ? describeSolarEclipse(event) : describeLunarEclipse(event);
  const debate =
    entry.debateNote === undefined
      ? ''
      : `<h2>Why the date is debated</h2><p>${escaped(entry.debateNote)}</p>`;
  return page(
    route(entry),
    entry.title + ' · ' + date,
    entry.summary,
    `
    <article itemscope itemtype="https://schema.org/Article">
      <div class="intro ${entry.kind}">
        <p class="label">${words.title} &nbsp; / &nbsp; ${date}</p>
        <h1 itemprop="headline">${escaped(entry.title)}</h1>
        <p itemprop="description">${escaped(entry.summary)}</p>
        <a class="launch" href="../../?${escaped(view)}">Explore this eclipse in 3D <span aria-hidden="true">→</span></a>
      </div>
      <div class="topics">
        <section>
          <p class="label">Record &nbsp; / &nbsp; ${entry.confidence}</p>
          ${debate}
          <h2>Source</h2><p itemprop="citation">${creditHtml(entry.source, sources)}</p>
          <div class="actions">${link('../../data/#famous-eclipses', 'Eclipse records and credits')}</div>
        </section>
        <section>
          <p class="label">Global calculation</p><h2>${words.title}</h2>
          <p>${words.meaning}</p>
          <dl class="facts">
            <div><dt>Greatest eclipse</dt><dd>${formatTimeOfDay(moment)}</dd></div>
            <div><dt>${formatCalendar(moment)}</dt><dd>${date}</dd></div>
            <div><dt>Earth’s clock offset (ΔT)</dt><dd>${String(event.deltaT)} ± ${String(Math.round(uncertainty))} s</dd></div>
          </dl>
          <p class="note">Times use Universal Time. The offset and its uncertainty are estimates.</p>
        </section>
        ${localView(record)}
        <section>
          <p class="label">Methods</p><h2>How we calculated it</h2>
          <p>We used Skyfield with JPL’s DE441 model of the Sun, Earth and Moon. Earth’s rotation links the time of the eclipse to a place on the globe.</p>
          <ul class="references">${citation('de441')}${citation('skyfield')}</ul>
          <div class="actions">${link('../../' + METHOD, 'How ΔT changes the view →')}${link('../../data/#' + entry.kind, 'Eclipse catalogue')}</div>
        </section>
      </div>
    </article>
    <nav class="neighbours" aria-label="Eclipses by date">${neighbour(previous, '← Earlier')}${neighbour(next, 'Later →')}</nav>`,
  );
}

function method(records: readonly RecordPage[]): string {
  const title = 'How Earth’s rotation shifts an eclipse path';
  const summary =
    'An ancient record might describe darkness at noon. Can we tell whether the Moon’s shadow reached that city? The answer can depend on a few minutes of uncertainty in Earth’s rotation.';
  const cases = records.filter(({ entry }) => entry.kind === 'solar' && entry.seen === 'uncertain');
  const examples = cases
    .map(
      ({ entry, uncertainty }) =>
        `<li>${link('../../' + route(entry), entry.title)} · ±${longitudeUncertainty(uncertainty).toFixed(1)}°</li>`,
    )
    .join('');
  return page(
    METHOD,
    title,
    summary,
    `
    <article itemscope itemtype="https://schema.org/Article">
      <div class="intro"><p class="label">Methods &nbsp; / &nbsp; ΔT</p>
        <h1 itemprop="headline">${title}</h1><p itemprop="description">${summary}</p>
      </div>
      <div class="topics">
        <section><h2>Two ways to keep time</h2>
          <p>We calculate the positions of the Sun and Moon in Terrestrial Time, a uniform clock. Universal Time follows Earth’s rotation, which varies. The difference between these clocks is called ΔT (delta T).</p>
          <p>Earth turns about one degree every four minutes. Increase ΔT by four minutes and the same eclipse falls about one degree farther east. A town near the edge of the shadow could move into or out of totality.</p>
          <div class="actions">${link('../../?layers=lunar,solar&why=delta-t', 'See ΔT in the simulator →')}</div>
        </section>
        <section><h2>When the answer changes</h2>
          <p>For these accounts, changing ΔT by one estimated standard error changes the predicted phase at the named place. The figures show how far the path shifts in longitude.</p>
          <ul class="references">${examples}</ul>
          <p>A calculation can test whether a proposed date fits a record. It cannot establish what the author meant.</p>
        </section>
        <section><h2>How we estimate ΔT</h2>
          <p>${escaped(rotation.how)}</p>
          <div class="actions">${link('../../data/#delta-t', 'Inspect the ΔT data')}</div>
        </section>
        <section><h2>Research behind the model</h2>
          <ul class="references">${rotation.sources.map((id) => citation(id as keyof typeof citations)).join('')}</ul>
        </section>
      </div>
    </article>`,
  );
}

export async function eclipseGuide(
  entries: readonly FamousEclipse[],
  views: ReadonlyMap<string, string | undefined>,
  catalogues: { solar: SolarCatalog; lunar: LunarCatalog },
  deltaT: DeltaT,
): Promise<Map<string, string>> {
  const records = await Promise.all(
    entries.map(async (entry) => {
      const date = famousDate(entry);
      const events = await catalogues[entry.kind].eclipsesInYear(date.year);
      const event = findSelected<SolarEclipse | LunarEclipse>(events, { kind: entry.kind, date });
      const params = new URLSearchParams(views.get('eclipse:' + entry.id));
      if (!event || params.get('sel') !== entry.kind + ':' + entry.date)
        throw new Error('Missing eclipse or incorrect simulator view for ' + entry.id);
      // Passage links give the day only. Open at the same peak as the simulator's eclipse picker.
      params.set('t', formatMoment(eclipseMomentAt(event, entry.place ?? null)));
      return {
        entry,
        event,
        view: params.toString().replaceAll('%2C', ',').replaceAll('%3A', ':'),
        uncertainty: deltaT.uncertaintySeconds(greatestEclipseUT(event)),
      };
    }),
  );
  const pages = new Map([
    [INDEX, index(records)],
    [METHOD, method(records)],
  ]);
  records.forEach((record, i) => {
    pages.set(route(record.entry), article(record, entries[i - 1], entries[i + 1]));
  });
  return pages;
}
