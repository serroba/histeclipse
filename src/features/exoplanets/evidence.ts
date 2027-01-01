import { estimatedStars } from '../../data/starVisits';
import { planetReports } from '../../data/planetReports';
import { hostProfile, planetProfile, type HipRow } from './profile';
import { besideTheSun, type StarSize } from './starSizes';
import { element } from '../../ui/dom';
import { axis, label, references, type Focus, type System, type Planet } from './catalogue';

function link(text: string, url: string) {
  return element('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, text);
}
function paper(role: string, index: number | null) {
  const ref = index === null ? undefined : references[index];
  return ref ? element('p', {}, role + ' · ', link(...ref)) : element('span');
}

function notes(p: Planet) {
  const parts = [];
  if (p.disputed) parts.push('NASA flags this entry as controversial.');
  if (p.name === 'HIP 66074 b')
    parts.push('Gaia DR4 flags the earlier astrometric signal as spurious.');
  if ((p.mass ?? 0) >= 13) parts.push('The mass overlaps the brown dwarf range.');
  if (p.period === null) parts.push('No usable period. The marker stays fixed.');
  if (axis(p) === null) parts.push('No reliable orbital size. Its spacing is illustrative.');
  if (p.ecc === null) parts.push('Unknown eccentricity. Shown circular.');
  if (p.epoch === null) parts.push('Starting phase is illustrative.');
  if (p.binary) parts.push('The central light represents a stellar pair.');
  else if (p.stars > 1) parts.push('Additional stars are omitted.');
  return parts.join(' ');
}

function publication(p: Planet) {
  return element(
    'div',
    {},
    paper('Orbit and planet', p.solution),
    paper('Discovery', p.discovery),
    paper('Star', p.stellar),
    link(
      'NASA record for ' + p.name,
      'https://exoplanetarchive.ipac.caltech.edu/overview/' + encodeURIComponent(p.name),
    ),
  );
}

function bodyKind(system: System, p: Planet | null) {
  return p
    ? p.disputed
      ? 'Disputed companion'
      : 'Companion'
    : system.planets.some((body) => body.binary)
      ? 'Host star · circumbinary system'
      : 'Host star';
}

/** Keep the reader's choice through a visit, including a move from one orbit to another. */
export function detailsToggle(expanded = true): HTMLButtonElement {
  const toggle = element(
    'button',
    { type: 'button', class: 'exo-fold', 'aria-expanded': String(expanded) },
    expanded ? 'Hide details' : 'Show details',
  );
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? 'Hide details' : 'Show details';
  });
  return toggle;
}

function companionSummary(list: readonly Planet[]): string {
  const text = list.length === 1 ? '1 companion' : String(list.length) + ' companions';
  const { status } = planetReports(list);
  return status ? text + ' · ' + status : text;
}

function hostLabel(system: System, showName: boolean) {
  return showName ? label(system) : label(system).slice(system.name.length + 3);
}

/** Which of two stars in one point of light is drawn: nothing for a star by itself. */
function whichOfTwo([first, second]: readonly StarSize[]) {
  if (!first || !second) return '';
  return `Two stars in one point of light: ${first.name} and ${second.name}. This is ${first.name}, the brighter. `;
}

function starFacts(
  system: System,
  row: HipRow,
  toggle: HTMLButtonElement,
  sizes: readonly StarSize[],
) {
  return element(
    'section',
    { class: 'exo-info' },
    element(
      'div',
      {},
      element('div', { class: 'exo-kind' }, 'Star · HIP ' + String(system.hip)),
      element('h2', {}, system.name),
    ),
    toggle,
    element(
      'div',
      { class: 'exo-evidence' },
      element(
        'p',
        {},
        (estimatedStars.has(system.hip) ? 'Rough Hipparcos estimate · ' : '') +
          String(Number((3261.563777 / system.parallax).toPrecision(3))) +
          ' light-years from the Sun',
      ),
      element(
        'p',
        {},
        whichOfTwo(sizes) + 'No planetary system listed here. The surface is illustrative.',
      ),
      ...besideTheSun(sizes),
      element(
        'p',
        {},
        'Visual magnitude from Earth ' + String(row[3]) + ' · Parallax ' + String(row[2]) + ' mas',
      ),
      link('Hipparcos · J2000', 'https://heasarc.gsfc.nasa.gov/W3Browse/all/hipparcos.html'),
    ),
  );
}

function appendFlags(box: HTMLElement, list: Planet[]) {
  const flags = [...new Set(list.map(notes).filter(Boolean))];
  if (flags.length)
    box.append(
      element(
        'p',
        { class: 'exo-note' },
        flags.length === 1 && list.length === 1
          ? (flags[0] ?? '')
          : 'Some records have uncertainties or missing elements. See each companion for details.',
      ),
    );
}

export function facts(
  system: System,
  focus: Focus,
  row: HipRow,
  toggle = detailsToggle(),
  skyName?: string,
  sizes: readonly StarSize[] = [],
): HTMLElement {
  if (!system.planets.length) return starFacts(system, row, toggle, sizes);
  const p = focus === 'star' ? null : focus;
  const title = element('h2', {}, p?.name ?? skyName ?? system.name);
  const summary = element(
    'p',
    {},
    hostLabel(system, p !== null || skyName !== undefined) +
      ' · ' +
      (3261.563777 / system.parallax).toFixed(1) +
      ' ly',
  );
  const kind = element('div', { class: 'exo-kind' }, bodyKind(system, p));
  const box = element('div', { class: 'exo-evidence' }, summary);
  if (p) {
    const ref = references[p.discovery];
    if (ref) {
      const discovery = link('Discovery paper · ' + ref[0] + ' ↗', ref[1]);
      discovery.className = 'exo-discovery';
      box.append(discovery);
    }
    box.append(...planetProfile(p), element('p', { class: 'exo-note' }, notes(p)));
  } else {
    const list = system.planets;
    const { best, sky } = hostProfile(system, row);
    box.append(element('p', {}, companionSummary(list)), best.values);
    if (best.values.childElementCount) box.append(paper('Stellar data', best.p.stellar));
    box.append(element('h3', {}, 'Hipparcos · J2000'), sky);
    if (best.p.binary)
      box.append(
        element(
          'p',
          { class: 'exo-note' },
          'The central light represents a stellar pair. Stellar values refer to the catalogued host.',
        ),
      );
    appendFlags(box, list);
  }
  box.append(sources(system, p));
  return element('section', { class: 'exo-info' }, element('div', {}, kind, title), toggle, box);
}

function sources(system: System, p: Planet | null) {
  const credits = element(
    'details',
    {},
    element('summary', {}, 'Sources & modelling'),
    element(
      'p',
      {},
      'We draw all orbits in one plane and choose their orientations for illustration. We use published periods and periastron times where available. Crossing paths or overlapping planets here do not predict collisions. The model omits gravitational interactions. Sizes, colours and textures are illustrative. The star uses Hipparcos colour where available and simulated granulation.',
    ),
    element(
      'p',
      {},
      link('NASA Exoplanet Archive · Planetary Systems', 'https://doi.org/10.26133/NEA12'),
      ' · 18 December 2026. Operated by Caltech under contract with NASA for the Exoplanet Exploration Program.',
    ),
    element(
      'p',
      {},
      link(
        'Hipparcos · ESA 1997 via NASA HEASARC',
        'https://heasarc.gsfc.nasa.gov/W3Browse/all/hipparcos.html',
      ),
      ' · positions and distances.',
    ),
  );
  for (const body of p ? [p] : system.planets)
    credits.append(element('h3', {}, body.name), publication(body));
  credits.append(
    element(
      'p',
      {},
      link('Gaia Collaboration · DR4', 'https://arxiv.org/abs/2612.15775'),
      ' · Gaia aliases and candidate checks.',
    ),
  );
  credits.append(
    element(
      'p',
      {},
      link(
        'NASA field definitions',
        'https://exoplanetarchive.ipac.caltech.edu/docs/API_PS_columns.html',
      ),
      ' · Only available values from the default solutions are shown. Equilibrium temperature is a model estimate. Minimum mass depends on orbital inclination.',
    ),
  );
  return credits;
}
