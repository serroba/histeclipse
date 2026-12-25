import { layer } from './layer';

/** Deep time: Back to the water, four-limbed animals that returned to the sea (#1753). */
export const seaReturns = layer({
  id: 'seaReturns',
  label: 'Back to the water',
  summary:
    'Four-limbed animals that returned to the sea, find by find, from ichthyosaurs to whales.',
  about:
    'Reptiles, mammals and birds that went back to the sea, each return its own: ichthyosaurs, sauropterygians, mosasaurs, sea crocodiles and sea turtles, whales, sea cows, seals, desmostylians and a sloth, penguins and toothed diving birds. Each find is marked where the plates had it when it lived, and coloured by how far back to the sea it went. Tap one for what its paper says, and what is argued.',
  spans: ['all'],
  scales: ['surface'],
  // Maiacetus, the mother whale and her foetus, about 47.5 million years ago.
  arrive: { ma: 47.5, label: 'Maiacetus' },
  reach: 'Finds from 250 to 7 million years ago.',
  // A wave, and a tail fluke rising from it.
  icon: ['M3 15c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0', 'M12 12V7M12 7l-4-3M12 7l4-3'],
  story: true,
  why: 'seaReturns',
});
