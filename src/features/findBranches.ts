import type { LineageGroup } from '../data/lineages';
import { pointThen } from '../data/placesThen';
import { siteOf, type StoryFinds } from '../data/storyFinds';
import type { Capabilities } from './feature';
import type { Layer } from '../layers/layers';
import type { RelatedStep } from '../ui/markerCard';

interface BranchLink {
  layer: Layer;
  pick: string;
  group: LineageGroup;
  genus: string;
  pbdb: number;
  match: 'genus' | 'disputed' | 'synonym proposed';
  /** Reviewed PBDB interval with placed finds close to the story age. */
  binMa?: number;
  evidence: string;
}

// Explicit comparisons only. A PBDB identifier names the comparison branch, never a specimen.
export const branchLinks: readonly BranchLink[] = [
  {
    layer: 'feathers',
    pick: 'feather:archaeopteryx-berlin',
    group: 'dinosaurs',
    genus: 'Archaeopteryx',
    pbdb: 39240,
    match: 'genus',
    binMa: 145,
    evidence:
      'The Berlin original (MB.Av.101) and its Dundee cast (DUNUC 2704) represent one specimen. The branch groups records of the genus.',
  },
  {
    layer: 'flight',
    pick: 'flight:archaeopteryx-flight',
    group: 'dinosaurs',
    genus: 'Archaeopteryx',
    pbdb: 39240,
    match: 'genus',
    binMa: 145,
    evidence:
      'The wing study examined three other specimens of the same genus as the Berlin fossil.',
  },
  {
    layer: 'feathers',
    pick: 'feather:archaeopteryx-feather',
    group: 'dinosaurs',
    genus: 'Archaeopteryx',
    pbdb: 39240,
    match: 'disputed',
    evidence: 'The isolated feather’s owner is disputed. The branch is a comparison only.',
  },
  {
    layer: 'seaReturns',
    pick: 'seareturn:ambulocetus',
    group: 'mammals',
    genus: 'Ambulocetus',
    pbdb: 36660,
    binMa: 45,
    match: 'genus',
    evidence:
      'The story places the find at 49 Ma. The database gives a younger first appearance for the genus (48.07 Ma). The map groups records in five-million-year intervals.',
  },
  {
    layer: 'dinosaurs',
    pick: 'dinosaur:tyrannosaurus-hell-creek-juveniles',
    group: 'dinosaurs',
    genus: 'Tyrannosaurus',
    pbdb: 38613,
    match: 'genus',
    binMa: 70,
    evidence:
      'This follows the identification in [Woodward et al. (2020)](woodward2020). The juveniles’ identity remains debated. The map uses Carter County as an approximate location.',
  },
  {
    layer: 'dinosaurs',
    pick: 'dinosaur:triceratops-hell-creek',
    group: 'dinosaurs',
    genus: 'Triceratops',
    pbdb: 38862,
    match: 'genus',
    binMa: 70,
    evidence:
      'The map uses a Triceratops collection at Trumbo Ranch to represent Hell Creek. The study gives no coordinates for the skulls.',
  },
  {
    layer: 'dinosaurs',
    pick: 'dinosaur:carnotaurus-skin',
    group: 'dinosaurs',
    genus: 'Carnotaurus',
    pbdb: 54533,
    match: 'genus',
    binMa: 70,
    evidence:
      'The story follows the holotype of Carnotaurus sastrei. The map uses Paleobiology Database collection 25534 in Chubut.',
  },
  {
    layer: 'horses',
    pick: 'horse:sifrhippus-sandrae-petm',
    group: 'mammals',
    genus: 'Sifrhippus',
    pbdb: 223567,
    match: 'synonym proposed',
    evidence:
      'The database keeps Sifrhippus. [Tissier and Smith (2026)](tissierSmith2026) place it under Pliolophus and dispute its placement among horses.',
  },
];

function linkOf(layer: Layer, id: string): BranchLink | undefined {
  return branchLinks.find((each) => each.layer === layer && each.pick.split(':')[1] === id);
}

/** Enter at the story's reconstructed locality. A PBDB group of finds may lie elsewhere. */
export function unfoldQuestion(
  layer: Layer,
  id: string,
  ma: number,
  data: StoryFinds,
  unfold: NonNullable<Capabilities['cards']['unfold']>,
): RelatedStep[] {
  const link = linkOf(layer, id);
  if (link?.match !== 'genus' || Math.round(ma / data.stepMa) * data.stepMa !== link.binMa)
    return [];
  const site = siteOf(data, id, ma);
  if (!site) return [];
  const where = pointThen(site.then, data, site.ma);
  if (!where) return [];
  return [
    {
      label: `Enter the tree through ${link.genus}`,
      explain: `Stay on the globe and follow the branches to other finds in the ${String(link.binMa)} Ma interval.`,
      run: () => {
        unfold(link.group, link.genus, where);
      },
    },
  ];
}

export function branchQuestion(
  layer: Layer,
  id: string,
  go: (pick: string, group: LineageGroup, pbdb: number) => void,
): RelatedStep[] {
  const link = linkOf(layer, id);
  if (!link) return [];
  return [
    {
      label: `${link.match === 'genus' ? 'Explore' : 'Compare'} ${link.genus} on the time tree`,
      explain: link.evidence,
      run: () => {
        go(link.pick, link.group, link.pbdb);
      },
    },
  ];
}
