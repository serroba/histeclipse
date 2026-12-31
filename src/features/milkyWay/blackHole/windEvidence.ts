import type { Part } from '../../../closeUp/contract';

export const WIND_PARTS: Part[] = [
  {
    part: 'activity',
    of: 'the stellar wind',
    grade: 'seen',
    note: 'Gas flowing off the star leaves its mark in ultraviolet light. In visible light, a second source of glowing hydrogen and helium may be a denser wind aimed at the black hole. The ultraviolet study found no sign of that extra flow.',
    sources: ['brigitte2025CygX1', 'ramachandran2025CygX1'],
  },
  {
    part: 'activity',
    of: 'the plasma jets',
    grade: 'seen',
    note: 'Radio telescopes tracked two jets pointing away from the disc. Both bend away from the blue supergiant as it orbits. The jet coming towards us looks brighter.',
    sources: ['prabu2026CygX1'],
  },
  {
    part: 'motion',
    of: 'the plasma jets',
    grade: 'modelled',
    note: 'The star’s wind pushes the plasma sideways. Most of the bend should happen within about the distance between the star and the black hole. We draw the jets starting outside the horizon, at right angles to the disc.',
    error:
      'We exaggerate the bend and width to make them visible. The colours and moving streaks show the direction of flow. Their speed is illustrative.',
    sources: ['prabu2026CygX1'],
  },
  {
    part: 'motion',
    of: 'the gas',
    grade: 'modelled',
    note: 'Starlight drives the wind. We start gas at 20 km/s and let it accelerate towards 1,200 km/s, a speed inferred from ultraviolet light. The black hole’s pull and the orbit bend the paths. We leave out collisions and changes in the gas caused by X-rays. We stop following each path near the disc or as it fades from view. The disc size is a guess.',
    sources: ['ramachandran2025CygX1', 'eggleton1983Roche'],
  },
  {
    part: 'surface',
    of: 'the wind and disc',
    grade: 'imagined',
    note: 'The blue streaks trace the wind from the whole star. “Focus the wind” adds amber streaks on the side facing the black hole. Their spread and brightness are guesses. The glow of the disc stands in for X-rays. Gas closer in orbits faster. Zoom in and the clock slows so you can follow it.',
    sources: [],
  },
];
