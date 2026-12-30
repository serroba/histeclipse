import type { FigureDepths } from './figureDepths';
import type { NearbyStars } from './nearbyStars';
import type { NamedStar } from './starNames';
import { systems } from './planetarySystems';

// Three familiar Orion landmarks below the nearby sample's five-sigma cut.
// B−V from sky.json by HR, verified against the shipped files. Position and
// parallax come from the same rows as the constellation, never from a fit.
export const estimatedStars = new Map([
  [27989, { name: 'Betelgeuse', bayer: 'α Ori', bv: 1.85 }],
  [25930, { name: 'Mintaka', bayer: 'δ Ori', bv: -0.22 }],
  [26311, { name: 'Alnilam', bayer: 'ε Ori', bv: -0.19 }],
]);

/** Visitors arrive at the system if one is listed. Otherwise face the star itself. Look around is a separate choice. */
export function destinationFor(hip: number): string {
  return String(hip) + (systems.some((s) => s.hip === hip) ? '' : '~star');
}

/** Extend only the visitor's draw buffer. Keep every existing index and
 * validate the names against the original nearby file before appending. */
export function visitField(
  nearby: NearbyStars,
  named: readonly NamedStar[],
  depths: FigureDepths | null,
): {
  field: Pick<NearbyStars, 'stars'>;
  names: readonly NamedStar[];
} {
  if (!depths) return { field: nearby, names: named };
  const stars = nearby.stars.slice();
  const names = named.slice();
  for (const [hip, entry] of estimatedStars) {
    const row = depths.stars.find((r) => r[0] === hip);
    if (
      !row ||
      row[5] === null ||
      row[6] === null ||
      row[5] < 2 * row[6] ||
      named.some((n) => n.hip === hip)
    )
      continue;
    const { name, bayer, bv } = entry;
    names.push({ hip, name, bayer, shown: name, index: stars.length });
    stars.push([row[2], row[3], row[5], row[4], bv]);
  }
  return { field: { stars }, names };
}
