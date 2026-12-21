// The journey and the map cards use the same crops and unabridged credits.
export const FIELD_PICTURES = {
  'hubble-ultra-deep-field': {
    page: 'https://esahubble.org/images/heic0406a/',
    credit: 'NASA, ESA, and S. Beckwith (STScI) and the HUDF Team',
    alt: 'Hubble: thousands of galaxies of every shape and colour in one tiny, dark patch of sky.',
    whole: true,
  },
  'stephans-quintet': {
    page: 'https://esawebb.org/images/weic2208a/',
    credit: 'NASA, ESA, CSA, and STScI',
    alt: 'Webb: the five galaxies of Stephan’s Quintet, four of them tangled together, with glowing shocked gas between them.',
    whole: true,
  },
} as const;

export type Field = keyof typeof FIELD_PICTURES;
export type SurveyTarget = Field | 'sloan-great-wall' | 'bootes-void';

// A visit explicitly asks the map to centre the object, even when starting
// from an outer camera. Ordinary famous-object URLs retain their own camera.
export function surveyVisit(key: string | null): SurveyTarget | undefined {
  const targets: SurveyTarget[] = [
    'hubble-ultra-deep-field',
    'stephans-quintet',
    'sloan-great-wall',
    'bootes-void',
  ];
  return targets.find((id) => key === 'visit-' + id);
}
