import { layer } from './layer';

/** Archaeological radiocarbon dates (p3k14c), calibrated, by cell and 250 years. */
export const dates = layer({
  id: 'dates',
  label: 'Radiocarbon dates',
  summary: 'Where archaeologists have dated remains by carbon-14.',
  about:
    'Where archaeologists have dated remains by carbon-14 (p3k14c), calibrated and counted by square and 250 years: where dates were measured, not how many people lived. Pick a place to see how one was dated.',
  spans: ['years'],
  scales: ['surface'],
  reach: 'From 10,550 BCE (12,500 years before 1950) to 1950.',
  covers: { years: [-10549, 1950] },
  // An hourglass: a date measured by what has run out.
  icon: [
    'M6.5 3h11M6.5 21h11 M8 3c0 5.5 8 5.5 8 9s-8 3.5-8 9 M16 3c0 5.5-8 5.5-8 9s8 3.5 8 9',
    'M10 18.5h4',
  ],
  why: 'dates',
});
