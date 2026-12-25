import { layer } from './layer';

/** Deep time: Flight, four times, insects, pterosaurs, birds and bats taking to the air (#1763). */
export const flight = layer({
  id: 'flight',
  label: 'Flight, four times',
  summary:
    'Insects, pterosaurs, birds and bats took to the air, find by find, each with a wing of its own.',
  about:
    'Animals flew under their own power four times: the insects, their wings outgrowths of the body; the pterosaurs, on skin hung from one long finger; the birds, on feathers; and the bats, on skin across the hand. Beside them, gliders that never flapped and Yi, a dinosaur that tried a skin wing on a rod of bone, a dead end. Each find is marked where the plates had it when it lived, and coloured by what its wing is made of. Tap one for what its paper says, and what is argued.',
  spans: ['all'],
  scales: ['surface'],
  // Archaeopteryx and Rhamphorhynchus at Solnhofen, about 150 million years ago.
  arrive: { ma: 150, label: 'Archaeopteryx' },
  reach: 'Finds from 408 to 48 million years ago.',
  // Two wings, a bird's and a bat's, spread from one body.
  icon: ['M12 9v8', 'M12 11C9 7 5 6 2 7c2 2 5 4 10 4', 'M12 11c3-4 7-5 10-4l-2 3-2-1-2 2-2-1-2 1'],
  story: true,
  why: 'flight',
});
