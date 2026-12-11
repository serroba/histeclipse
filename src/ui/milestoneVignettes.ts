import type { EventVignette } from './eventVignette';

export const MOON_IMPACT_VIGNETTE: EventVignette = {
  asset: 'moon',
  alt: 'Two rocky protoplanets collide, throwing incandescent material into space.',
  caption: 'A giant impact in one family of hypotheses for the Moon’s formation.',
};

export const SNOWBALL_VIGNETTES: Readonly<Partial<Record<string, EventVignette>>> = {
  'Sturtian glaciation': {
    asset: 'sturtian',
    alt: 'Sunlight falls across ridged ice stretching to the curved horizon.',
    caption: 'Extensive ice during the Sturtian, with its extent still debated.',
  },
  'Marinoan glaciation': {
    asset: 'marinoan',
    alt: 'Dark water and floating ice lie below a pale ice margin.',
    caption: 'A retreating ice margin during the Marinoan deglaciation.',
  },
};

export const GLACIAL_MAXIMUM_VIGNETTE: EventVignette = {
  asset: 'lgm',
  alt: 'Meltwater channels cross open ground below the edge of a vast ice sheet.',
  caption: 'A regional margin of the Laurentide Ice Sheet during the Last Glacial Maximum.',
};
