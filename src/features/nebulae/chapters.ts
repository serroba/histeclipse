import type { Nebula } from './catalogue';
import { SOURCES } from '../../sources/registry';

export const formation = {
  pillars:
    'https://science.nasa.gov/missions/hubble/new-hubble-webb-pillars-of-creation-visualization/',
  carina:
    'https://science.nasa.gov/missions/roman-space-telescope/nasas-roman-sees-stellar-melting-pot-in-carina-nebula-complex/',
  lagoon:
    'https://science.nasa.gov/asset/hubble/lagoon-nebula-visible-light-view-vs-infrared-view/',
};

export const invitations = {
  pillars: 'Star formation',
  sn1987a: 'Supernova',
  hh47: 'Jet motion',
  carina: 'Star cluster',
  lagoon: 'Stellar winds',
};

export type Chapter = readonly [label: string, pace: string, description: string];
export const stories: Record<Nebula['id'], readonly Chapter[]> = {
  pillars: [
    [
      'Cloud',
      'Inside the middle pillar',
      'Webb sees a protostar here. This close-up imagines how a star like the Sun could form inside a cold cloud.',
    ],
    [
      'Collapse',
      'As the cloud contracts',
      'Gravity pulls gas inward. As the cloud shrinks, it spins faster and a warm protostar grows at its centre.',
    ],
    [
      'Disk',
      'While the star grows',
      'A rotating disk feeds the protostar. Some material escapes in two narrow jets above and below the disk.',
    ],
    [
      'Jets',
      'Over many thousands of years',
      'Follow the jets away from the disk. In Webb’s image, the jet by the left pillar comes from a different star.',
    ],
    [
      'Star',
      'Millions of years later',
      'Hydrogen fuses into helium in the core. A star like the Sun will eventually leave a white dwarf. Much more massive stars can explode.',
    ],
  ],
  sn1987a: [
    [
      'Ring',
      'Before the blast',
      'The star probably shed the ring gas about 20,000 years before it exploded. Watch the enlarged star open to reveal its core.',
    ],
    [
      'Core',
      'Final seconds',
      'Deep inside this massive star, the iron core loses support and collapses. Watch the centre contract.',
    ],
    [
      'Blast',
      'Light reached Earth in 1987',
      'The star explodes. Light reaches the ring first. The expanding shock takes years to catch up.',
    ],
    [
      'Shock',
      'Years after the flash',
      'The shock strikes dense clumps in the older ring. Hot spots brighten one by one around the tilted rim.',
    ],
    [
      'Debris',
      'Decades later',
      'The blue material inside the ring came from the star. Hubble recorded the ring brightening from 1994 to 2016.',
    ],
  ],
  hh47: [
    [
      'Jet',
      'A young star in dust',
      'Near the blue cavity, a hidden star sends out bursts of gas. Follow a bright knot along the jet.',
    ],
    [
      'Pulses',
      'A later burst',
      'Faster gas catches up with slower gas. Turn the jet sideways to see how far it extends towards us.',
    ],
    [
      'Impact',
      'As the flows meet',
      'The collision drives a shock that heats the gas. The glowing knot travels on along the jet.',
    ],
    [
      'Front',
      'Farther downstream',
      'The jet pushes into gas ahead of it. Look for the curved shock at the far end.',
    ],
    [
      'Bow',
      'Over many years',
      'Gas lights up along the bow. Hubble caught changes in the jet over years. The trip shown here compresses a longer journey.',
    ],
  ],
  carina: [
    [
      'Cloud',
      'Inside Gum 31',
      'Dense pockets of gas collapse under gravity. Each bright point here represents a growing star in a young cluster.',
    ],
    [
      'Cluster',
      'As stars grow',
      'The hot young stars of NGC 3324 flood the surrounding gas with ultraviolet light.',
    ],
    [
      'Glow',
      'As light spreads',
      'Ultraviolet light strips electrons from hydrogen. The gas glows as electrons rejoin the atoms.',
    ],
    [
      'Cavity',
      'As the bubble expands',
      'Hot gas expands and stellar winds push material outwards. A shell builds up around the clearing.',
    ],
    [
      'Shell',
      'Gum 31 today',
      'Radio telescopes trace an expanding shell of neutral hydrogen about 10 parsecs in radius. The stars and shell history here are schematic.',
    ],
  ],
  lagoon: [
    [
      'Cloud',
      'The Hourglass region',
      'A young star, Herschel 36, shines through the cloud it formed in.',
    ],
    [
      'Light',
      'As the star emerges',
      'Ultraviolet light from Herschel 36 ionises the nearby gas. The gas begins to glow.',
    ],
    [
      'Wind',
      'As the cavity grows',
      'Fast winds from the star help sweep gas and dust out of the centre.',
    ],
    [
      'Ridges',
      'As gas collects',
      'Dense ridges trace the edges of the cavity. Turn the view to see fragments on both sides of the star.',
    ],
    [
      'Gaps',
      'The Lagoon today',
      'Holes open in the shell. Look beyond it for the molecular cloud behind Herschel 36 in this interpretation.',
    ],
  ],
};

export function evidence(item: Nebula, index: number): string {
  if (item.id === 'pillars' && index === 2) return SOURCES.nasaWebbL1527.url;
  if (item.id === 'pillars' && (index === 3 || index === 0)) return formation.pillars;
  if (item.id === 'sn1987a' && index !== 1) return SOURCES.nasaHubbleSn1987a.url;
  if (item.id === 'pillars' || item.id === 'sn1987a' || (item.id === 'carina' && index === 0))
    return SOURCES.nasaStars.url;
  if (item.id === 'lagoon') return index >= 3 ? item.study.href : item.page;
  return item.study.href;
}
