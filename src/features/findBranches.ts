import type { LineageGroup } from '../data/lineages';
import type { Layer } from '../layers/layers';
import type { RelatedStep } from '../ui/markerCard';

interface BranchLink {
  layer: Layer;
  pick: string;
  group: LineageGroup;
  genus: string;
  pbdb: number;
  match: 'genus' | 'disputed' | 'synonym proposed';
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
    match: 'genus',
    evidence:
      'The story places the find at 49 Ma. The database gives a younger first appearance for the genus (48.07 Ma). The map groups records in five-million-year intervals.',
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

export function branchQuestion(
  layer: Layer,
  id: string,
  go: (pick: string, group: LineageGroup, pbdb: number) => void,
): RelatedStep[] {
  const link = branchLinks.find((each) => each.layer === layer && each.pick.split(':')[1] === id);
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
