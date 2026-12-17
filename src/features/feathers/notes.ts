/**
 * What the feathered animals' story explains beside its finds (#1575): why the finds cluster
 * where they do, what feathers were for before flight, and how a fossil's colour is read. Each
 * note's words checked against its papers.
 *
 * Pure.
 */

import type { Claim } from './finds';

export interface StoryNote {
  readonly id: 'where' | 'polar-australia' | 'sydney' | 'before-flight' | 'colour' | 'unread';
  readonly title: string;
  readonly claims: readonly Claim[];
}

export const STORY_NOTES: readonly StoryNote[] = [
  {
    id: 'where',
    title: 'Why most finds are from north-east China',
    claims: [
      {
        text: 'Feathers keep best where a body was buried fast and fine: “Filaments/feathers are more frequently preserved in lacustrine/lagoonal settings than would be expected by chance”. Most finds here are from the Jurassic and Cretaceous lake beds of Liaoning, Hebei and Inner Mongolia.',
        sources: ['barrett2015'],
      },
      {
        text: 'None of the Gobi’s finds here keeps its feathers: the evidence is indirect, a fused tail bone that carried a fan of feathers, a fibre, an oviraptorid on its nest.',
        sources: ['persons2014', 'saitta2018', 'clark1999'],
      },
      {
        text: 'Older feathers may simply not have kept: “No dinosaur skin impressions (except footprints) are known from the Late Triassic and they are rare from the Early–Middle Jurassic”, when such lake beds are scarce. So the finds begin at 168 million years ago, though feathers may be far older.',
        sources: ['barrett2015'],
      },
    ],
  },
  {
    id: 'polar-australia',
    title: 'Feathers in polar Australia',
    claims: [
      {
        text: 'Koonwarra’s ancient lakes preserved a range of feathers beyond the southern polar circle. Explore P 250624 on the tree for a photograph and its Museums Victoria collection record; an isolated feather does not identify the species that carried it.',
        sources: ['mvKoonwarra', 'mvKoonwarraSpecimen'],
      },
      {
        text: 'Read the research behind the assemblage, and the Australian Museum’s introduction to bird-like dinosaurs. The Koonwarra paper’s full text was not available here; the account above follows Museums Victoria, supported by the paper’s accessible abstract and the researchers’ announcement.',
        sources: ['kundrat2020', 'amBirdLikeDinosaurs', 'uuPolarFeathers'],
      },
    ],
  },
  {
    id: 'sydney',
    title: 'A rainforest feather in Sydney’s collection',
    claims: [
      {
        text: 'The Australian Museum holds AM F.145096 from McGraths Flat, NSW. Its symmetrical vanes and fine branches suggest a contour feather from a small bird. Find it near the recent end of the tree, about 11–16 million years ago; its photograph is Fig. 4A of the open research paper, not a reconstruction.',
        sources: ['mccurry2022', 'amMcGrathsFlat'],
      },
    ],
  },
  {
    id: 'before-flight',
    title: 'Feathers before flight',
    claims: [
      {
        text: 'Feathers “could not have had an aerodynamic function until after bipinnate, closed pennaceous feathers (stage IV) had evolved”: filaments and tufts came first.',
        sources: ['prum1999'],
      },
      {
        text: 'Beipiaosaurus’s long broad filaments “might have been used in display”; Anchiornis’s arm feathers were “probably lacking aerodynamic functions”; Caihong’s were iridescent.',
        sources: ['xuZhengYou2009', 'pei2017', 'hu2018'],
      },
      {
        text: 'Many oviraptorosaurs probably had fans of tail feathers, and their flexible tails “would have permitted these fans to be flaunted in dynamic displays”; one died on its nest, “its arms spread out around the nest perimeter” like a brooding bird.',
        sources: ['persons2014', 'clark1999'],
      },
    ],
  },
  {
    id: 'colour',
    title: 'How a fossil’s colour is read',
    claims: [
      {
        text: 'Melanosomes, tiny bodies that hold the pigment melanin, keep their shape in some fossil feathers: elongate ones held eumelanin, “responsible for black-grey colours”, ovoid ones the reddish-brown phaeomelanin ([Zhang et al. 2010](zhang2010)); flat platelets make iridescence in living birds ([Hu et al. 2018](hu2018)). Sinosauropteryx’s suggest a reddish-brown striped tail, the isolated Archaeopteryx feather black.',
        sources: ['zhang2010', 'carney2012', 'hu2018'],
      },
      {
        text: 'Argued: such bodies may more parsimoniously be microbes ([Moyer et al. 2014](moyer2014)), and colour should not rest on their shape alone ([Lindgren et al. 2015](lindgren2015)); later work on Eoconfuciusornis found feather protein with them and concluded they are melanosomes ([Pan et al. 2016](pan2016)).',
        sources: ['moyer2014', 'lindgren2015', 'pan2016'],
      },
    ],
  },
  {
    id: 'unread',
    title: 'What could not be checked',
    claims: [
      {
        text: 'Some often-cited finds are not on the globe because their papers could not be read in full here: Velociraptor’s quill knobs ([Turner et al. 2007](doi:10.1126/science.1145076)), Yutyrannus ([Xu et al. 2012](doi:10.1038/nature10906)), Sinosauropteryx’s first description ([Chen et al. 1998](doi:10.1038/34356)), Caudipteryx ([Ji et al. 1998](doi:10.1038/31635)), Tianyulong ([Zheng et al. 2009](doi:10.1038/nature07856)), and [Unwin & Martill’s](doi:10.1038/s41559-020-01308-9) case against pterosaur feathers (2020).',
        sources: [],
      },
    ],
  },
];
