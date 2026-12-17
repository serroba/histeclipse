/** Australian museum specimens: collection records, environmental context and evidence. */

import type { FeatherFind } from './finds';

export const AUSTRALIAN_FINDS = [
  {
    id: 'koonwarra',
    taxon: 'Koonwarra’s polar bird feather',
    group: 'avialan',
    branch: 'Aves, species unidentified',
    specimen: 'Museums Victoria P 250624',
    when: {
      text: 'Early Cretaceous (Aptian), about 118 million years ago, Koonwarra Fossil Bed, Victoria.',
      sources: ['mvKoonwarraSpecimen', 'uuPolarFeathers'],
    },
    stage: 'unassigned',
    feathers: {
      text: 'An isolated fossil feather, catalogued as Aves. The museum record does not assign it a species or a Prum stage; the photograph shows this specimen, not a reconstructed animal.',
      sources: ['mvKoonwarraSpecimen'],
    },
    context: {
      text: 'Feathers in polar Australia: Koonwarra’s lake beds preserve ten feathers, including tufted body feathers, contour feathers and asymmetric bird-like flight feathers. These describe the assemblage, not every feature of P 250624. Australia lay within the southern polar circle, in a warmer world that still supported abundant life.',
      sources: ['mvKoonwarra', 'kundrat2020'],
    },
    collection: {
      text: 'Museums Victoria, Melbourne. The catalogue lists P 250624 as in storage, not on display. Its modern collection is separate from the fossil’s ancient location on this globe.',
      sources: ['mvKoonwarraSpecimen'],
    },
    placed: {
      text: 'Placed near Koonwarra, approximately, rather than at an exact collecting location; its ancient position is reconstructed with PALEOMAP.',
      sources: ['mvKoonwarraSpecimen', 'gplates', 'paleodem'],
    },
  },
  {
    id: 'mcgraths-flat',
    taxon: 'McGraths Flat’s rainforest bird feather',
    group: 'avialan',
    branch: 'Aves, species unidentified',
    specimen: 'Australian Museum AM F.145096',
    when: {
      text: 'Miocene, about 11–16 million years ago. Shown at 13.5 million years, the midpoint of that range, not an exact date.',
      sources: ['mccurry2022'],
    },
    stage: 'IV',
    feathers: {
      text: 'An isolated feather with a straight shaft, symmetrical vanes, barbs and barbules; probably a contour feather from a bird about the size of a modern sparrow. Its species is unknown.',
      sources: ['mccurry2022'],
    },
    context: {
      text: 'Long after the non-avian dinosaurs: this feather fell into an ancient rainforest lake in what is now central New South Wales. It shows feathers persisting in a much younger Australian ecosystem, rather than another step toward their origin.',
      sources: ['mccurry2022', 'amMcGrathsFlat'],
    },
    collection: {
      text: 'Australian Museum, Sydney. The paper places the specimen in its palaeontology collection; this does not establish whether it is currently on public display.',
      sources: ['mccurry2022'],
    },
    placed: {
      text: 'Placed approximately near Gulgong, NSW; the private fossil site’s exact collecting coordinates are not shown. The ancient location is reconstructed with PALEOMAP.',
      sources: ['mccurry2022', 'gplates', 'paleodem'],
    },
  },
] as const satisfies readonly FeatherFind[];
