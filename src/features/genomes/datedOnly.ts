/**
 * Ancient genomes with one dating method picked (#1485): only the people the AADR's words say it
 * dated, counted by region as ever, and a line saying how many it dated in all. Pure.
 */

import type { AncientGenomes, KeepDating } from '../../data/ancientGenomes';
import { methodsOfGenomeDating, type MethodId } from '../../sources/datingMethods';
import { datedByText } from '../datedOnly';

/** Which of the file's datings `method` dated; with no method, all. */
export function keepDated(data: AncientGenomes, method: MethodId | null): KeepDating {
  if (method === null) return () => true;
  const dated = data.datings.map((words) => methodsOfGenomeDating(words).includes(method));
  return (dating) => dated[dating] === true;
}

/** The line said while one method's genomes alone show: how many it dated in all. */
export function onlyGenomesText(data: AncientGenomes, method: MethodId): string {
  const keep = keepDated(data, method);
  const all = data.genomes.filter(([, , , , dating]) => keep(dating)).length;
  return `Only the genomes ${datedByText(method)}: ${all === 1 ? 'one' : all.toLocaleString('en')} in all.`;
}
