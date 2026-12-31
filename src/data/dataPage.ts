/**
 * The data page (#1368): `/data/`, one row a dataset, written by the build from the catalogue
 * (`servedCatalog.ts`) and the registry of sources, so it is never kept by hand. Plain HTML with
 * its own stylesheet and no script: someone new to the project, or a search engine, reads what
 * the site holds, on what terms, and where its files are. Nothing in the app imports it.
 */

import providers from './scientificProviders.json' with { type: 'json' };
import {
  US_ENERGY,
  SWEDEN,
  ENERGY_RATES,
  PRODUCTION,
  WOOD,
  NATIONAL_BIOMASS,
  FOOD,
  LABOUR,
  SOCIETY,
} from './energyDownloads.ts';
import { citeParts } from '../util/citeMarkup.ts';
import type { Catalogue, Reuse } from './servedCatalog';

/** A source as the page names it: from the registry, by its id. */
export interface PageSource {
  readonly name: string;
  readonly url: string;
}

const REPOSITORY = 'https://github.com/serroba/histeclipse/blob/main/';

const REUSE_WORDS: Readonly<Record<Reuse, string>> = {
  open: 'Open',
  source: 'Get it from the source',
  unstated: 'Not stated yet',
};

export function escaped(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function link(href: string, text: string): string {
  return `<a href="${escaped(href)}">${escaped(text)}</a>`;
}

/**
 * A credit as the page shows it: its words, and each study it names as the site's prose does,
 * `[Jakobsson et al. 2017](jakobsson2017)`, a link to the source, or to the DOI it gives (#1646).
 */
export function creditHtml(text: string, sources: Readonly<Record<string, PageSource>>): string {
  return citeParts(text)
    .map((part) => {
      if (typeof part === 'string') return escaped(part);
      if (part.id.startsWith('doi:'))
        return link(`https://doi.org/${part.id.slice(4)}`, part.label);
      const source = sources[part.id];
      return source === undefined ? escaped(part.label) : link(source.url, part.label);
    })
    .join('');
}

/** A size in the unit that reads best: kB under a megabyte, MB above. */
export function size(bytes: number): string {
  if (bytes < 1_000_000) return `${String(Math.max(1, Math.round(bytes / 1000)))} kB`;
  const megabytes = bytes / 1_000_000;
  return `${megabytes < 10 ? megabytes.toFixed(1) : String(Math.round(megabytes))} MB`;
}

/** A path from the site's root, as a link from the page at `/data/`. */
function fromPage(path: string): string {
  return `../${path}`;
}

function societyDownloads() {
  return [
    `<li id="energy-society"><a href="../?layers=empires,energy&amp;energyView=societies&amp;t=1850-06-01T12:00Z&amp;cam=54,10,1.94&amp;yw=1800,1914">Compare on the 3D globe</a> · <a href="../compare/">Compare societies</a> · <a href="../compare/?view=industry">England and Wales and Sweden, 1800–1914</a> from <a href="https://doi.org/10.17632/dx7fwfj28g.2">the 2019 dataset by Rubio-Varas and Muñoz-Delgado</a>, CC BY 4.0 · ${link('../' + SOCIETY.accounts, 'Explore societal accounts')} · ${link('../' + SOCIETY.accountsZip, 'Tables and profiles (ZIP)')} · ${link('../' + SOCIETY.accountsNotes, 'Sources, checks and limitations')}. Explore ${link('../' + SOCIETY.accounts + '#primary', 'world energy shares')} and ${link('../' + SOCIETY.accounts + '#borders', 'changing borders')}. Follow US energy, wheat and timber, British coal, world food requirements and material stocks. The five society profiles distinguish matched observations from estimates, scenarios and limited evidence. Western and Eastern Han have separate records. ${link('../' + SOCIETY.accounts + '#records', 'Compare eight topics from energy to outcomes')} with source notes for each case. ${link('../' + SOCIETY.accounts + '#evidence', 'Check missing measurements')} in the wheat, water and grain records.</li>`,
    `<li>${link('../' + SOCIETY.bundle, 'Energy and society · Eight tables (ZIP)')} · ${link('../' + SOCIETY.notes, 'Sources, methods and reuse terms')}. Each comparison has its own place, period and units. The CC BY 4.0 adaptations and US federal figures are credited by file.</li>`,
    `<li>${link('../?layers=energy&energyView=world&t=2021-06-01T12:00Z', 'Explore energy conversion and returns')} · EU27, 2000–2021 (CSV) · ${link('../' + SOCIETY.uses, '24 end uses')} · ${link('../' + SOCIETY.totals, 'Four group totals')}. JRC models useful output. Cooling measures heat removed and can exceed its energy input.</li>`,
    `<li>World fossil energy, 1971–2020 (CSV) · ${link('../' + SOCIETY.returns, 'Final energy returns')} · ${link('../' + SOCIETY.stages, 'Alternative boundaries')}. Aramendia and colleagues exclude capital costs. The weighted return cannot establish a world surplus.</li>`,
    `<li>${link('../?layers=energy&energyView=food&t=2024-06-01T12:00Z', 'Compare food supply and needs')} (CSV) · ${link('../' + SOCIETY.dietary, 'FAO world requirements and supply, 2000–2024')} · ${link('../' + SOCIETY.us, 'USDA period averages, 1909–1999')} · ${link('../' + SOCIETY.overlap, 'Compare US estimates, 1970–1999')}. Separate releases and populations. These figures cannot measure individual intake.</li>`,
    `<li>${link('../?layers=energy&energyView=biomass&t=0100-06-01T12:00Z', 'Fuel in the Roman period')} · ${link('../' + SOCIETY.roman, 'Dry fuel scenarios for 100 CE (CSV)')}. Gilgen and colleagues model a region extending beyond the empire. No measured consumption is implied.</li>`,
    `<li>${link('../' + SOCIETY.indicators, 'Spending, productivity and living standards · Six tables (ZIP)')} · ${link('../' + SOCIETY.methods, 'Coverage, checks and credits')}. US highways (1945–2024) include traffic services in maintenance. The European accounts (1995–2025, uneven coverage) exclude 154 incomplete rows and three that failed to reconcile. Expenditure cannot tell us how much fuel or labour was used.</li>`,
    `<li>The download compares world and US energy supply with GDP through 2025. Recovery dates depend on the benchmark. Seven countries have separate life expectancy, consumption and governance estimates for 2000–2024. Governance scores have uncertainty intervals and a gap in 2001. The sample cannot establish global trends or predict collapse.</li>`,
  ];
}

function row(
  dataset: Catalogue['datasets'][number],
  sources: Readonly<Record<string, PageSource>>,
): string {
  const titled = dataset.parts.filter((part) => part.title !== undefined);
  const what =
    titled.length === 0
      ? '<p>No contract names this set yet.</p>'
      : titled
          .map(
            (part) =>
              `<p><strong>${escaped(part.title ?? '')}</strong> ${escaped(part.description ?? '')}</p>`,
          )
          .join('');
  const spans = [...new Set(dataset.parts.flatMap((part) => part.coverage ?? []))];
  const coverage = spans.length === 0 ? '' : `<p>Coverage: ${escaped(spans.join('; '))}</p>`;
  const ids = [...new Set(dataset.parts.flatMap((part) => part.sources ?? []))];
  const credited = ids
    .map((id) => {
      const source = sources[id];
      return source === undefined ? escaped(id) : link(source.url, source.name);
    })
    .join(', ');
  const credits = [...new Set(dataset.parts.flatMap((part) => part.credit ?? []))];
  const by =
    credited === '' ? credits.map((credit) => creditHtml(credit, sources)).join('; ') : credited;
  const licences = [...new Set(dataset.parts.flatMap((part) => part.licence ?? []))];
  const files = Object.values(dataset.files).reduce((sum, count) => sum + count, 0);
  // A top-level JSON file and its binary companion share a dataset path without an extension.
  const folder = dataset.path.slice(0, dataset.path.lastIndexOf('/') + 1);
  const entries = dataset.parts.map((part) => {
    const served = folder + part.file;
    const contract =
      part.contract === undefined ? '' : ` (${link(fromPage(part.contract), 'contract')})`;
    return `<li>${link(fromPage(served), part.file)}${contract}</li>`;
  });
  if (dataset.id === 'world-electricity')
    entries.push(
      `<li>${link('../?layers=energy&energyView=electricity&t=1900-06-01T12:00Z', 'Reconstructed generation')} · ${link('../?layers=energy&energyView=electricity&t=1985-06-01T12:00Z', 'Gross generation from 1985')}</li>`,
    );
  if (dataset.id === 'world-energy')
    entries.push(
      `<li>${link('../?layers=energy&energyView=world&t=1800-06-01T12:00Z', 'Open 1800')} · ${link('../?layers=energy&energyView=world&t=2025-06-01T12:00Z', 'Annual supply')} · ${link(US_ENERGY.licence, 'CC BY 4.0')}</li>`,
      ...societyDownloads(),
      `<li id="labour">${link('../?layers=energy&energyView=labour&t=2024-06-01T12:00Z', 'Human and animal labour')} · ${link('../' + LABOUR.csv, 'World weekly hours, 2005–2024 (CSV)')} · ${link('../' + LABOUR.notes, 'Sources, methods and terms')}. ILO modelled estimates for employment, November 2025, CC BY 4.0. Hours alone cannot measure mechanical work.</li>`,
      `<li>Independent timelines (CSV) · ${link('../' + LABOUR.examples.farm, 'World farm work shares, 1925–2012')} · ${link('../' + LABOUR.examples.sample, 'Annual hours in 24 economies, 1950–2023')}. Steenwyk and colleagues and Penn World Table 11.0, CC BY 4.0. The model estimates mechanical output. The hours sample excludes economies with gaps.</li>`,
      `<li>Early labour records (CSV) · ${link('../' + LABOUR.examples.washington, 'White House construction payroll, February 1795')} (summary of credited days, including enslaved workers) · ${link('../' + LABOUR.examples.earlyWeeks, 'Factory weeks, four dates from 1840 to 1860')} (Gilmore, adapted under CC BY-SA 4.0) · ${link('../' + LABOUR.examples.traction, 'Work by a four-horse team, Vermont, 1868')} (six measured passes, US public domain).</li>`,
      `<li>Historical records (CSV) · ${link('../' + LABOUR.examples.manufacturing, 'Factory weeks, four dates from 1870 to 1950')} (Gilmore, adapted under CC BY-SA 4.0) · ${link('../' + LABOUR.examples.horses, 'Horse hours on 27 US farms')} · ${link('../' + LABOUR.examples.hay, 'Animal and team hours in haying')} · ${link('../' + LABOUR.examples.payroll, 'US manufacturing payrolls, 1939–1950')} (three US public domain tables). See the labour notes for territories, definitions and credits.</li>`,
      `<li>Separate examples (CSV) · ${link('../' + LABOUR.examples.oxen, 'US working oxen')} · ${link('../' + LABOUR.examples.care, 'US household work and care')} · ${link('../' + LABOUR.examples.malmo, 'Malmö payrolls')} · ${link('../' + LABOUR.examples.london, 'London testimony')} · ${link('../' + LABOUR.examples.cycling, 'Cycling trials')}. The US federal figures are public domain. The studies are CC BY 4.0. These records cannot fill gaps in world hours.</li>`,
      `<li id="food-supply">${link('../?layers=energy&energyView=food&t=2024-06-01T12:00Z', 'World food supply 1961–2024')} · ${link('../?layers=energy&energyView=food&t=2010-06-01T12:00Z', 'Compare FAO editions')} · ${link('../' + FOOD.csv, 'Food availability (CSV)')}. Estimates in kilocalories per person per day. The two editions use different methods and population estimates. Both appear in 2010–2013. These averages cannot tell us what people ate.</li>`,
      `<li>World agriculture (CSV) · ${FOOD.tables.map(({ label, href }) => link('../' + href, label)).join(' · ')}. Harvested area can count a field twice. Feed and food are separate uses. Livestock counts cannot tell us how much work animals did.</li>`,
      `<li>${link('../' + FOOD.bundle, 'All five food and agriculture tables (ZIP)')} · ${link('../' + FOOD.notes, 'FAO sources, units and terms')}. Adapted from FAOSTAT Food Balances and Crops and livestock products, ${link(US_ENERGY.licence, 'CC BY 4.0')}.</li>`,
      `<li id="wood-fuels">${link('../?layers=energy&energyView=biomass&t=1961-06-01T12:00Z', 'World wood fuels 1961–2025')} · ${link('../' + WOOD.csv, 'Wood and charcoal (CSV)')} · ${link('../' + WOOD.notes, 'Methods and terms')}. All figures are estimates. Wood removals already include charcoal feedstock. Industrial uses are included. Neither series measures household energy. FAO. 2026. FAOSTAT: Forestry Production and Trade. [Accessed on 30 December 2026]. ${link(WOOD.source, WOOD.source)} Licence: ${link(US_ENERGY.licence, 'CC-BY-4.0')}.</li>`,
      `<li>${link('../?layers=energy&energyView=biomass&t=1800-06-01T12:00Z', 'Firewood in northwestern and central Europe, 1500–1830')}. The regional example varies the assumed moisture content. No world quantity follows from it.</li>`,
      `<li>${link(NATIONAL_BIOMASS.csv, 'National biomass 1990–2024 (CSV, 1 MB)')} · ${link(NATIONAL_BIOMASS.notes, 'Coverage, flags and terms')}. UNdata, United Nations Statistics Division. Provisional records for six products in 212 reporting areas. Coverage varies. Household consumption is part of final use. Fuel categories cannot identify traditional use. Do not add these flows to existing balances.</li>`,
      `<li>${link('../' + PRODUCTION.csv, 'World primary production 1900–1964 (CSV)')} · ${link('../' + PRODUCTION.notes, 'Sources and limitations')}. ${link(PRODUCTION.source, '1991 tables by Etemad and Luciani')} via theshiftdataportal.org, accessed 30 December 2026. Combined exports, CC BY-SA 3.0. Seven sources only. Biomass and waste are missing.</li>`,
      `<li>${link(ENERGY_RATES.csv, 'US and Swedish watts per person (CSV)')} · ${link(ENERGY_RATES.notes, 'Population choices and credits')}. US primary consumption from 1949 and separate Swedish supply and final use from 1970. Bearbetad statistik från Energimyndighetens webbplats.</li>`,
      `<li>${link(SWEDEN.csv, 'Sweden 1970–2025 (CSV)')} · ${link(SWEDEN.notes, 'Scope and units')}. Bearbetad statistik från Energimyndighetens webbplats. Translated supply and final use with separate UNdata and UNSD figures.</li>`,
      `<li>${link(US_ENERGY.csv, 'Separate US history (CSV)')} · ${link(US_ENERGY.notes, 'Units, credits and terms')}. Wind, water and coal inputs alone cannot give a US total in 1800. Territories and fuel definitions change.</li>`,
    );
  if (dataset.detailManifest !== undefined)
    entries.push(
      `<li>${link(dataset.detailManifest, 'Country balances on Histeclipse Earth')} · Supply and conversion for 218 reporting areas from 1990 to 2024. Coverage of heat and joint generation varies.</li>`,
    );
  if (dataset.imageManifest !== undefined)
    entries.push(`<li>${link(dataset.imageManifest, 'Monthly maps on Histeclipse Earth')}</li>`);
  return [
    `<tr id="${escaped(dataset.id)}">`,
    `<th scope="row">${escaped(dataset.id)}</th>`,
    `<td class="what" data-label="What it is">${what}${coverage}</td>`,
    `<td data-label="Sources">${by}</td>`,
    `<td data-label="Licence">${escaped(licences.join('; '))}</td>`,
    `<td class="reuse ${dataset.reuse}" data-label="Reuse">${REUSE_WORDS[dataset.reuse]}</td>`,
    `<td class="size" data-label="Size">${String(files)} ${files === 1 ? 'file' : 'files'}, ${size(dataset.bytes)}</td>`,
    `<td data-label="Files"><ul class="files">${entries.join('')}</ul></td>`,
    '</tr>',
  ].join('');
}

/** The page's HTML, from the catalogue and the sources it names. */
export function dataPage(
  catalogue: Catalogue,
  sources: Readonly<Record<string, PageSource>>,
): string {
  const open = catalogue.datasets.filter((dataset) => dataset.reuse === 'open').length;
  const reuse = (Object.keys(REUSE_WORDS) as Reuse[])
    .map((kind) => `<dt>${REUSE_WORDS[kind]}</dt><dd>${escaped(catalogue.reuse[kind])}</dd>`)
    .join('');
  return [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<title>Earth and space datasets, sources and licences | histeclipse</title>',
    '<meta name="description" content="Find the research data behind histeclipse. Browse eclipse catalogues, climate records and fossil finds with their sources, licences, file formats and schemas.">',
    '<link rel="canonical" href="https://histeclipse.limits.world/data/">',
    '<meta property="og:type" content="website">',
    '<meta property="og:site_name" content="histeclipse">',
    '<meta property="og:title" content="Earth and space datasets, sources and licences | histeclipse">',
    '<meta property="og:description" content="Find the research data behind histeclipse. Browse eclipse catalogues, climate records and fossil finds with their sources, licences, file formats and schemas.">',
    '<meta property="og:url" content="https://histeclipse.limits.world/data/">',
    '<meta property="og:image" content="https://histeclipse.limits.world/earth-and-sky.png">',
    '<meta property="og:image:alt" content="Earth and sky through time, with a solar eclipse over a dark sky">',
    '<meta name="twitter:card" content="summary_large_image">',
    '<link rel="describedby" href="../llms.txt" type="text/plain">',
    '<link rel="stylesheet" href="data.css">',
    '</head>',
    '<body>',
    '<main>',
    '<nav><a href="../">histeclipse simulator</a> · <a href="../explore/">Explore Earth and sky through time</a> · <a href="../library/">Library</a> · <a href="../references/">References</a></nav>',
    '<h1>The data behind histeclipse</h1>',
    `<p>The site serves ${String(catalogue.datasets.length)} datasets, ${String(open)} of them open to reuse. Each row says what a set is, whom to credit, on what terms, and where its files and its contract are. Credit the sources, not this site.</p>`,
    '<ul>',
    `<li>For programs: ${link('catalog.json', 'catalog.json')} lists the same, and ${link(fromPage(catalogue.contracts), 'the contracts')} say what every field is. ${link(fromPage(catalogue.changes), 'The changelog')} records each change of shape.</li>`,
    `<li>How to read the files, tables and images alike: ${link(`${REPOSITORY}docs/data.md`, 'reading the data')}, with ${link(`${REPOSITORY}examples/read_data.py`, 'a short example in Python')}.</li>`,
    '</ul>',
    `<dl class="terms">${reuse}</dl>`,
    '<div class="sets">',
    '<table>',
    '<thead><tr><th scope="col">Set</th><th scope="col">What it is</th><th scope="col">Sources</th><th scope="col">Licence</th><th scope="col">Reuse</th><th scope="col">Size</th><th scope="col">Files</th></tr></thead>',
    `<tbody>${catalogue.datasets.map((dataset) => row(dataset, sources)).join('')}</tbody>`,
    '</table>',
    '</div>',
    '<h2>Independently published data</h2>',
    ...Object.entries(providers).map(
      ([name, p]) =>
        `<p>${link(p.root, name)} · ${link(p.root + 'releases/' + p.release + '/manifest.json', 'Manifest ' + p.release)} · ${p.sources
          .map((id) => sources[id])
          .filter((item) => item !== undefined)
          .map((item) => link(item.url, item.name))
          .join(', ')}</p>`,
    ),
    '</main>',
    '</body>',
    '</html>',
    '',
  ].join('\n');
}

/** The page's stylesheet: plain, readable, light and dark. */
export const DATA_PAGE_CSS = `:root { color-scheme: light dark; --ink: #1d1d1f; --paper: #fbfbf8; --line: #d8d6cf; --open: #1f6f43; --source: #8a5300; }
@media (prefers-color-scheme: dark) { :root { --ink: #e9e7e1; --paper: #15161a; --line: #3a3b40; --open: #7fd3a2; --source: #f0b765; } }
body { margin: 0; background: var(--paper); color: var(--ink); font: 16px/1.5 system-ui, sans-serif; }
nav { margin-bottom: 20px; }
main { max-width: 1360px; margin: 0 auto; padding: 24px 16px 48px; }
h1 { font-size: 1.6rem; margin: 0 0 12px; }
a { color: inherit; }
.terms { display: grid; grid-template-columns: max-content 1fr; gap: 4px 12px; margin: 16px 0 24px; }
.terms dt { font-weight: 600; }
.terms dd { margin: 0; }
.sets { overflow-x: auto; }
table { border-collapse: collapse; width: 100%; font-size: 0.9rem; }
th, td { text-align: left; vertical-align: top; padding: 8px; border-bottom: 1px solid var(--line); }
td p { margin: 0 0 6px; }
.files { list-style: none; margin: 0; padding: 0; min-width: 13em; }
.what { min-width: 16em; }
tr:target { outline: 2px solid var(--open); outline-offset: -2px; scroll-margin-top: 12px; }
th, td, td a { overflow-wrap: anywhere; }
.size { white-space: nowrap; }
.reuse.open { color: var(--open); font-weight: 600; }
.reuse.source { color: var(--source); font-weight: 600; }
@media (max-width: 700px) {
  .terms { grid-template-columns: 1fr; }
  .terms dd { margin-bottom: 8px; }
  thead { display: none; }
  table, tbody, tr, th, td { display: block; }
  tr { border-bottom: 1px solid var(--line); padding: 8px 0; }
  th, td { border: 0; padding: 4px 8px; }
  .what, .files { min-width: 0; }
  td[data-label]::before { content: attr(data-label); display: block; font-size: 0.75rem; opacity: 0.7; }
}
`;
