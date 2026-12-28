import { diameterKm } from '../../astro/stellarSize';
import { hostSolution } from '../../data/planetarySystems';
import type { NearbyStars } from '../../data/nearbyStars';
import { element } from '../../ui/dom';
import { axis, type Planet, type System } from './catalogue';

export type HipRow = NearbyStars['stars'][number];

function table() {
  const values = element('dl');
  function add(name: string, value: string | number | null | undefined, unit = '') {
    if (value === undefined || value === null) return;
    values.append(element('dt', {}, name), element('dd', {}, String(value) + unit));
  }
  return { values, add };
}

export function planetProfile(p: Planet): HTMLElement[] {
  const { values, add } = table();
  add(p.minimum ? 'Minimum mass' : 'Mass', p.mass, ' Jupiter masses');
  add('Radius', p.radius, ' Jupiter radii');
  add('Density', p.density, ' g/cm³');
  add('Equilibrium temperature', p.temp, ' K');
  add('Starlight received', p.insolation, ' × Earth');
  add('Period', p.period, ' days');
  const size = axis(p);
  if (size !== null)
    add(
      'Semimajor axis',
      Number(size.toPrecision(5)),
      p.axis === null ? ' AU (calculated)' : ' AU',
    );
  add('Eccentricity', p.ecc);
  add('Inclination', p.inclination, '°');
  add('Periastron epoch', p.epoch, ' JD');
  add('Transit duration', p.duration, ' hours');
  add('Transit depth', p.depth, '%');
  add('Velocity semi-amplitude', p.velocity, ' m/s');
  add('Host temperature', p.stellarTemp, ' K');
  const discovery = table();
  discovery.add('Method', p.method);
  discovery.add('Facility', p.facility);
  discovery.add('Telescope', p.telescope);
  discovery.add('Instrument', p.instrument);
  return [values, element('h3', {}, 'Discovery · ' + p.year), discovery.values];
}

// Keep one stellar solution intact, even when several papers describe the host.
function stellar(p: Planet) {
  const { values, add } = table();
  add('Spectral type', p.spectral);
  add('Effective temperature', p.stellarTemp, ' K');
  add(
    'Mass',
    p.stellarMass === null
      ? 'Not listed'
      : String(p.stellarMass) + (p.stellarMass === 1 ? ' solar mass' : ' solar masses'),
  );
  add('Radius', p.stellarRadius, ' × Sun');
  add(
    'Diameter',
    p.stellarRadius === undefined ? 'Not listed' : diameterKm(p.stellarRadius) + ' km',
  );
  if (p.logLuminosity !== undefined)
    add('Luminosity', Number((10 ** p.logLuminosity).toPrecision(4)), ' × Sun');
  add('Age', p.age, ' billion years');
  add('Rotation', p.rotation, ' days');
  return { values, p };
}

export function hostProfile(
  system: System,
  row: HipRow,
): { best: ReturnType<typeof stellar>; sky: HTMLElement } {
  const best = stellar(hostSolution(system));
  const { values, add } = table();
  const [ra, dec, parallax, magnitude, colour] = row;
  add('Apparent V magnitude', magnitude);
  add('B−V colour', colour);
  add('Parallax', parallax, ' mas');
  add('Right ascension', ra.toFixed(4), '°');
  add('Declination', dec.toFixed(4), '°');
  add('Stars in system', best.p.stars);
  return { best, sky: values };
}
