import { INTERIOR_VIEWS, type InteriorView } from '../../state/slices/sheets';

/** Radii in km, Table I of Dziewonski & Anderson's PREM. The 3 km ocean caps the crust.
 * Combine the two crustal strata, and include the transition zone in the upper mantle. */
export const RADIUS = 6371;
export type Shell = Exclude<InteriorView, 'whole'>;

interface Stratum {
  readonly name: string;
  readonly top: number;
  readonly base: number;
  readonly colour: string;
  readonly closeColour: string;
  readonly heatColour: string;
  readonly temperature: string;
  readonly material: string;
  readonly appearance: string;
  readonly about: string;
}

export const SHELLS: Record<Shell, Stratum> = {
  crust: {
    name: 'Crust',
    top: 6368,
    base: 6346.6,
    colour: '#87ded9',
    closeColour: '#d5bfb2',
    heatColour: '#eec7ac',
    temperature: '≈265 °C at 9.1 km in [Germany’s KTB borehole](gfzKtbTemperature)',
    appearance:
      'In [Yosemite granite](npsGranite), one example of continental crust, pale quartz and feldspar interlock with dark flecks of biotite.',
    material: 'Solid rock',
    about:
      'The crust is generally thinner under oceans than under continents. [USGS](kiousTilling1996)',
  },
  'upper-mantle': {
    name: 'Upper mantle',
    top: 6346.6,
    base: 5701,
    colour: '#db8068',
    closeColour: '#a5b867',
    heatColour: '#e3411a',
    temperature: '≈1,570 °C at 410 km · [Mantle model](katsura2022Mantle)',
    appearance:
      'Green olivine stands out in [peridotite samples](smithsonianPeridotite) from the shallow mantle. The cutaway uses this example across the band.',
    material: 'Mostly solid rock',
    about:
      'Even solid rock can flow slowly over millions of years. This band includes the mantle transition zone. [USGS](kiousTilling1996) · [PREM](dziewonskiAnderson1981)',
  },
  'lower-mantle': {
    name: 'Lower mantle',
    top: 5701,
    base: 3480,
    colour: '#be4932',
    closeColour: '#b6866e',
    heatColour: '#ff8125',
    temperature: '≈2,310 °C at 2,800 km · [Mantle model](katsura2022Mantle)',
    appearance:
      '[High-pressure experiments](fei2023Bridgmanite) grow bridgmanite alongside ferropericlase. The contrasting shades distinguish these minerals. Their colours here are a visual choice.',
    material: 'Solid rock',
    about:
      'Earthquake shear waves travel through this rock all the way to the liquid core. [PREM, Fig. 8](dziewonskiAnderson1981)',
  },
  'outer-core': {
    name: 'Outer core',
    top: 3480,
    base: 1221.5,
    colour: '#ff9c31',
    closeColour: '#ffab71',
    heatColour: '#ffbf47',
    temperature: '≈3,600–4,300 °C at the [core–mantle boundary](fischer2016Core)',
    appearance:
      'This liquid metal [circulates](usgsCoreFlow). Smooth, streaked reflections suggest flow. The light and the pattern are imagined.',
    material: 'Liquid iron alloy',
    about:
      'The liquid blocks shear waves. Compression waves slow sharply as they enter it. [PREM, Fig. 8](dziewonskiAnderson1981) · [USGS](kiousTilling1996)',
  },
  'inner-core': {
    name: 'Inner core',
    top: 1221.5,
    base: 0,
    colour: '#ffe6a2',
    closeColour: '#cdd3de',
    heatColour: '#fff2b8',
    temperature: '≈4,900–5,900 °C at the [inner core boundary](fischer2016Core)',
    appearance:
      'Models of [iron alloy crystals](frost2021Core) help explain why seismic waves travel faster in some directions. The facets illustrate one possible grain pattern.',
    material: 'Solid iron alloy',
    about:
      'By comparing faint signals after earthquakes, researchers found evidence of shear waves passing through this solid centre. [Tkalčić & Phạm](tkalcicPham2018) · [USGS](kiousTilling1996)',
  },
};

export const ORDER = INTERIOR_VIEWS.filter((id) => id !== 'whole');

export function radius(view: InteriorView): number {
  return view === 'whole' ? RADIUS : SHELLS[view].top;
}

export function km(value: number): string {
  return value.toLocaleString('en-US', { maximumFractionDigits: 1 });
}

export function depths(id: Shell): string {
  const { top, base } = SHELLS[id];
  return `${km(RADIUS - top)}–${km(RADIUS - base)} km`;
}
