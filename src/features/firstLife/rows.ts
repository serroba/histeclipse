/**
 * The rows of First life's figure (#1765), top to bottom: Earth's dated events, the impacts as
 * argued, LUCA by the clocks; then a row for each kind of evidence, where the finds are; then
 * cyanobacteria by the clocks. The Great Oxidation is a band across them all. Context rows hold
 * no finds: what they draw is `context.ts`'s.
 *
 * Pure.
 */

import { EVIDENCE } from './evidence';
import type { Evidence } from './finds';

export type ContextRow = 'earth' | 'impacts' | 'luca' | 'cyanobacteria';
export type RowId = ContextRow | Evidence;

export interface Row {
  readonly id: RowId;
  readonly name: string;
  /** Context, drawn from `context.ts`, or a kind of evidence, holding its finds. */
  readonly context?: true;
}

const CONTEXT_ROWS: Readonly<Record<ContextRow, string>> = {
  earth: 'Earth',
  impacts: 'Impacts, three readings',
  luca: 'LUCA, by the clocks',
  cyanobacteria: 'Cyanobacteria, by a clock',
};

const context = (id: ContextRow): Row => ({ id, name: CONTEXT_ROWS[id], context: true });

export const ROWS: readonly Row[] = [
  context('earth'),
  context('impacts'),
  context('luca'),
  ...EVIDENCE.map((kind) => ({ id: kind.id, name: kind.name })),
  context('cyanobacteria'),
];

/** A row's name, as the figure names it. */
export function rowName(row: RowId): string {
  return ROWS.find((each) => each.id === row)?.name ?? row;
}
