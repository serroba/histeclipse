import { element } from '../../ui/dom';
import { axis, label, references, type System, type Planet } from './catalogue';

function link(text: string, url: string) {
  return element('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, text);
}
function paper(role: string, index: number | null) {
  const ref = index === null ? undefined : references[index];
  return ref ? element('p', {}, role + ' · ', link(...ref)) : element('span');
}

function record(p: Planet) {
  const values = element('dl');
  const add = (name: string, value: string) => {
    values.append(element('dt', {}, name), element('dd', {}, value));
  };
  add('Discovery', p.year + ' · ' + p.method);
  if (p.period !== null) add('Period', String(p.period) + ' days');
  if (axis(p) !== null)
    add(
      'Semimajor axis',
      String(Number(axis(p)?.toPrecision(5))) + ' AU' + (p.axis === null ? ' (calculated)' : ''),
    );
  if (p.ecc !== null) add('Eccentricity', String(p.ecc));
  if (p.mass !== null) add(p.minimum ? 'Minimum mass' : 'Mass', String(p.mass) + ' Jupiter masses');
  if (p.radius !== null) add('Radius', String(p.radius) + ' Jupiter radii');
  if (p.temp !== null) add('Equilibrium', String(p.temp) + ' K');
  if (p.stellarTemp !== null) add('Host star', String(p.stellarTemp) + ' K');
  return values;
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

export function facts(system: System, p: Planet | null): HTMLElement {
  const title = element('h2', {}, p?.name ?? system.name);
  const summary = element(
    'p',
    {},
    label(system) + ' · ' + (3261.563777 / system.parallax).toFixed(1) + ' ly',
  );
  const box = element('section', { class: 'exo-info' }, title, summary);
  if (p) {
    box.append(record(p), element('p', { class: 'exo-note' }, notes(p)));
  } else {
    const list = system.planets;
    const text = list.length === 1 ? '1 companion' : String(list.length) + ' companions';
    box.append(element('p', {}, text + ' · Select a world to visit it.'));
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
  const credits = element(
    'details',
    {},
    element('summary', {}, 'Sources & modelling'),
    element(
      'p',
      {},
      'Orbits share an illustrative plane and orientation. Positions use published periods and periastron times where available. The model omits gravitational interactions. Sizes, colours and textures are illustrative.',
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
  summary.after(credits);
  return box;
}
