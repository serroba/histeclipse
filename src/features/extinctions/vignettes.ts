import { CHICXULUB_VIGNETTE, type EventVignette } from '../../ui/eventVignette';

export const EXTINCTION_VIGNETTES: Readonly<Partial<Record<string, EventVignette>>> = {
  'end-ordovician-extinction': {
    asset: 'ordovician',
    alt: 'Glaciers descend over bare Gondwanan rock toward a shallow sea.',
    caption: 'A Gondwanan coast during the glaciation associated with the first extinction pulse.',
  },
  'late-devonian-extinction': {
    asset: 'devonian',
    alt: 'Sponges and corals form a reef in a green, shallow Devonian sea.',
    caption: 'A shallow reef of the kind affected by the Late Devonian losses.',
  },
  'end-guadalupian-extinction': {
    asset: 'guadalupian',
    alt: 'Dark lava flows toward a shallow coast under a smoky sky.',
    caption: 'Emeishan flood basalts in the setting of the proposed end-Guadalupian extinction.',
  },
  'end-permian-extinction': {
    asset: 'permian',
    alt: 'Brachiopods and crinoids on the seabed beneath dim, copper-coloured water.',
    caption: 'A shallow Late Permian sea under environmental stress.',
  },
  'end-triassic-extinction': {
    asset: 'triassic',
    alt: 'A long line of lava fountains rises above dark basalt flows.',
    caption: 'Fissure eruptions in the Central Atlantic Magmatic Province.',
  },
  'k-pg-extinction': CHICXULUB_VIGNETTE,
};
