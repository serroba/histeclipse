/**
 * The story of trees (#1602): fossil forests, trunks and woods, and living trees of old branches,
 * told by the main branches of the tree family. The tree form arose many times, in branches that
 * are not each other's nearest kin, so each find is marked on its branch. As the feathered
 * animals' and the flowers' finds are, each is read in its paper's full text and checked against it
 * a second time, its words its paper's, what is argued shown both ways. Where each was found, and
 * where the plates had it, is the pipeline's (`public/data/trees.json`), under the same ids.
 *
 * Pure.
 */

import type { SourceId } from '../../sources/registry';
import { PALAEOZOIC_FINDS, PBDB } from './palaeozoicFinds';

export interface Claim {
  readonly text: string;
  readonly sources: readonly SourceId[];
}

/** What a find keeps of its trees. */
export type TreeKind = 'forest' | 'trunk' | 'wood' | 'roots' | 'leaves' | 'pollen' | 'living';

/** The branch of the tree family a find belongs to, as its paper places it. */
export type TreeBranch =
  | 'cladoxylopsids'
  | 'lycopsids'
  | 'progymnosperms'
  | 'seed-ferns'
  | 'glossopterids'
  | 'conifers'
  | 'ginkgos'
  | 'flowering'
  | 'many';

export interface TreeFind {
  /** As `trees.json` names its place. */
  readonly id: string;
  readonly name: string;
  readonly kind: TreeKind;
  readonly branch: TreeBranch;
  /** Its trees, by branch, as its paper names them. */
  readonly trees: string;
  readonly when: Claim;
  /** What it keeps, in its paper's words. */
  readonly what: Claim;
  /** How big its trees were, as said. */
  readonly size?: Claim;
  readonly argued?: Claim;
  /** Where its place comes from when not its paper. */
  readonly where?: Claim;
}

export const KINDS: Readonly<Record<TreeKind, string>> = {
  forest: 'A forest in place',
  trunk: 'Trunks and stumps',
  wood: 'Wood',
  roots: 'Roots',
  leaves: 'Leaves',
  pollen: 'Pollen',
  living: 'Living trees',
};

// The Palaeozoic's finds are in `palaeozoicFinds.ts`, for length; the Triassic's and after follow.
/** The finds as written, their ids kept literal for `TreeId`. */
const FINDS = [
  ...PALAEOZOIC_FINDS,
  {
    id: 'fremouw',
    name: 'Triassic polar trees of the Fremouw Formation',
    kind: 'wood',
    branch: 'seed-ferns',
    trees: 'Corystosperms (the Dicroidium plant)',
    when: {
      text: 'Early Middle Triassic, Fremouw Peak, Antarctica, at about 75°S then.',
      sources: ['rybergTaylor2007'],
    },
    what: {
      text: 'Silicified wood and peat of polar forests; the rings of their wood tell that “light availability was the most likely factor controlling tree ring structure”, in a polar night.',
      sources: ['rybergTaylor2007'],
    },
    size: { text: 'Up to 136 rings in the corystosperm wood.', sources: ['rybergTaylor2007'] },
    argued: {
      text: 'Trunks nearby were first compared with the podocarps, then, with Dicroidium leaves beside them, assigned to the corystosperms (as [Decombeix et al. 2010](decombeix2010) tell it).',
      sources: ['decombeix2010'],
    },
  },
  {
    id: 'la-elcha',
    name: 'The La Elcha forest',
    kind: 'forest',
    branch: 'seed-ferns',
    trees: 'Corystosperms',
    when: {
      text: 'Latest Triassic, Río Blanco Formation, Mendoza, Argentina.',
      sources: ['artabe2007'],
    },
    what: {
      text: '“150 silicified stumps” of seed-fern trees still standing where they grew.',
      sources: ['artabe2007'],
    },
    size: {
      text: '“a canopy height of c. 13–21 m”, between “727 and 1504 trees/ha”.',
      sources: ['artabe2007'],
    },
  },
  {
    id: 'petrified-forest',
    name: 'The Petrified Forest of Arizona',
    kind: 'trunk',
    branch: 'conifers',
    trees: 'Conifers, long called Araucarioxylon arizonicum',
    when: {
      text: 'Late Triassic, Late Carnian into Norian, Chinle Formation.',
      sources: ['savidge2007'],
    },
    what: {
      text: 'Fallen logs turned to stone, with their root collars.',
      sources: ['savidge2007'],
    },
    size: {
      text: 'One log’s “overall estimated length from the swollen root collar … of 20 m”.',
      sources: ['savidge2007'],
    },
    argued: {
      text: 'One species, “the dominant species in this widespread Triassic forest”, as Daugherty (1941) put it, or several: [Savidge (2007)](savidge2007) splits the old name among new genera, “an old scientific controversy … ‘lumping’ versus ‘splitting’”.',
      sources: ['savidge2007'],
    },
    where: PBDB,
  },
  {
    id: 'la-matilde',
    name: 'Araucarias of the La Matilde Formation',
    kind: 'forest',
    branch: 'conifers',
    trees: 'Araucaria cf. A. mirabilis, the monkey-puzzle family',
    when: {
      text: 'Middle Jurassic: “ages between 157 and 162 ± 5–10 M.y., that is in the Bathonian–Callovian interval”.',
      sources: ['falaschi2011'],
    },
    what: {
      text: 'Stumps in place, fallen trunks and cones in Patagonia, where the cones of Araucaria mirabilis keep their seeds and embryos ([Stockey 1975](stockey1975)).',
      sources: ['falaschi2011', 'stockey1975'],
    },
    size: {
      text: 'At the upper level, mean diameter 0.93 m, “estimated heights ranging from 8.4 to 50.8 m”: estimates, not measurements.',
      sources: ['falaschi2011'],
    },
    where: PBDB,
  },
  {
    id: 'ginkgo-wood',
    name: 'Ginkgoxylon liaoningense',
    kind: 'wood',
    branch: 'ginkgos',
    trees: 'The ginkgo order',
    when: {
      text: 'Jurassic, Tiaojishan Formation, “approximately 153 Ma to 165 Ma”.',
      sources: ['jiang2016'],
    },
    what: {
      text: 'Wood that “very probably represents the oldest bona fide fossil Ginkgo wood”, from Beipiao, Liaoning, China.',
      sources: ['jiang2016'],
    },
    argued: {
      text: '“the fossil wood record of Ginkgoales will probably remain a matter of discussion for a long time”; which leaves grew with this wood “cannot safely be hypothesized”.',
      sources: ['jiang2016'],
    },
  },
  {
    id: 'ferron-log',
    name: 'A giant flowering tree in Utah',
    kind: 'trunk',
    branch: 'flowering',
    trees: 'Paraphyllanthoxylon, a flowering plant, perhaps of the laurel family',
    when: {
      text: 'Turonian, Late Cretaceous, “between 90.64 ± 0.25 Ma and 90.69 ± 0.34 Ma”.',
      sources: ['jud2018'],
    },
    what: {
      text: '“the earliest documented occurrence of an angiosperm tree more than 1.0 m in diameter”: such trees in forest canopies by about 92 million years ago, “nearly 15 million years earlier than previously thought”.',
      sources: ['jud2018'],
    },
    size: {
      text: 'A log “~11 m in preserved length with a maximum diameter estimate of 1.8 m”, the tree perhaps 50 m tall; the diameter is beyond the models’ data, and the log, found in a tidal deposit, was carried some way.',
      sources: ['jud2018'],
    },
  },
  {
    id: 'dilwynites',
    name: 'Wollemi-pine pollen in Patagonia',
    kind: 'pollen',
    branch: 'conifers',
    trees: 'The Wollemi pine’s or the kauri’s kin',
    when: {
      text: 'Late Paleocene to early middle Eocene, Ligorio Márquez Formation.',
      sources: ['macphail2013'],
    },
    what: {
      text: 'Pollen of the kind that “can be traced back as far as the Turonian Age (89.8 to 93.9 Ma)”, found for the first time in South America.',
      sources: ['macphail2013'],
    },
    argued: {
      text: 'Its makers’ nearest living relatives “are best regarded as both Wollemia and Agathis”; no fossil leaves have been “convincingly demonstrated to belong to Wollemia”.',
      sources: ['macphail2013'],
    },
    where: PBDB,
  },
  {
    id: 'axel-heiberg',
    name: 'The fossil forests of Axel Heiberg Island',
    kind: 'forest',
    branch: 'conifers',
    trees: 'Deciduous conifers (mostly Metasequoia) with broad-leaved flowering trees',
    when: {
      text: 'Middle Eocene by most, though its age “has been the subject of some dispute” (it could be as young as the Early Oligocene), and “no absolute ages are available”.',
      sources: ['basinger1991'],
    },
    what: {
      text: 'Mummified, not petrified: “Several hundred tree stumps are exposed in over 30 forest layers”, near 80°N in the Canadian Arctic.',
      sources: ['francis1991'],
    },
    size: {
      text: 'Stumps “up to 0.9 m in height and 3.75 m in diameter”; “average height of the trees is estimated to have been about 20 to 30 m”.',
      sources: ['francis1991'],
    },
  },
  {
    id: 'wollemi',
    name: 'The Wollemi pine',
    kind: 'living',
    branch: 'conifers',
    trees: 'Wollemia nobilis, of the monkey-puzzle family',
    when: { text: 'Living; collected in 1994, described in 1995.', sources: ['jones1995'] },
    what: {
      text: '“Known from a single population of about 20 mature trees and a similar number of juvenile plants”, near Sydney; the closest kin of the kauris, Agathis ([Gilmore & Hill 1997](gilmoreHill1997)).',
      sources: ['jones1995', 'gilmoreHill1997'],
    },
    size: { text: '“Trees to 40 m tall … trunks to 1.2 m diam.”', sources: ['jones1995'] },
    where: {
      text: '“The precise locality has been withheld for conservation reasons”: marked at Sydney, within 200 km of it.',
      sources: ['jones1995', 'sydneyWikidata'],
    },
  },
] as const satisfies readonly TreeFind[];

/** Each find's id: a story's pictures name every one (#1689). */
export type TreeId = (typeof FINDS)[number]['id'];

export const TREE_FINDS: readonly TreeFind[] = FINDS;
