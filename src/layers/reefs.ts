import { layer } from './layer';

/** Deep time: the reef builders, from the first Cambrian reefs to today's corals (#1770). */
export const reefs = layer({
  id: 'reefs',
  label: 'Reef builders',
  summary:
    'The animals and microbes that built reefs, from the Cambrian to today’s corals, and the crises between.',
  about:
    'The reef builders, find by find, from the archaeocyath sponges’ reefs of Siberia, about 520 million years ago, through the stromatoporoid and coral reefs of the Silurian and Devonian, the Capitan, the microbial mounds after the end-Permian extinction, the first scleractinian reefs, the rudists’ banks and the coral reefs of the last ice ages, to the fourth global bleaching. Each find is marked where the plates had it when it grew, coloured by its builders: microbes, sponges, the Palaeozoic corals, the scleractinian corals, or rudists and others, its outline dashed where who built it is argued. The figure draws the builders as rows through time, with five reef crises as bands. Tap a find for what its paper says, and what is argued.',
  spans: ['all'],
  scales: ['surface'],
  // The Capitan reef, about 262 million years ago.
  arrive: { ma: 262.07, label: 'The Capitan reef' },
  reach: 'Finds from 520 million years ago to today.',
  // A branching coral on its reef.
  icon: ['M4 20h16', 'M12 20v-9', 'M12 11 8 6', 'M12 11l4-5', 'M8 6V3', 'M16 6V3', 'M12 15l-4-2'],
  story: true,
  why: 'reefs',
});
