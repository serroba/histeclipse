/**
 * The flowering-plant fossil field beside the named finds (#2797): Paleobiology Database cells
 * for this 5-million-year slice, from the first step wholly in the Cretaceous. Jurassic rows
 * classed as flowering plants stay off; the story’s Jurassic claims remain as argued marks.
 *
 * Pure.
 */

import type { RecordPin } from '../../atlas/world';
import { fossilsAt, type FossilCell, type Fossils, type FossilsAt } from '../../data/fossils';

/**
 * The Cretaceous begins at 143.1 Ma (ICS). Counts are by 5 million years, so the 145–140 Ma step
 * still holds Jurassic rows: the field starts at the next step, 140–135 Ma.
 */
export const FIELD_BEFORE_MA = 140;

/** Whether this moment’s 5-million-year step is wholly in the Cretaceous field. */
export function fieldAge(ma: number): boolean {
  return ma < FIELD_BEFORE_MA;
}

/** A cell’s pick, after `flower:`: `field:<latitude>:<longitude>`. */
export function fieldKey(cell: FossilCell): string {
  return `field:${String(cell.latitude)}:${String(cell.longitude)}`;
}

/** The flowering-plant cells of the step holding `ma`, or null before the Cretaceous field. */
export function floweringField(data: Fossils, ma: number): FossilsAt | null {
  if (!fieldAge(ma)) return null;
  const at = fossilsAt(data, ma);
  const cells = at.cells.filter((cell) => cell.group === 'flowering-plants');
  const totals = at.totals.filter((total) => total.id === 'flowering-plants');
  return { from: at.from, to: at.to, cells, totals };
}

/** How many flowering-plant fossils the field records in this step. */
export function fieldCount(at: FossilsAt): number {
  return at.totals.find((total) => total.id === 'flowering-plants')?.count ?? 0;
}

/**
 * The sentence that follows the clock: the field’s count, then the named finds near this moment.
 * Counts show where fossils have been found and recorded, not how many lived.
 */
export function fieldSaid(
  finds: string,
  field: { readonly status: 'loading' | 'failed' | 'ready'; readonly at: FossilsAt | null },
): string {
  if (field.status === 'loading') return `${finds} Loading the flowering-plant fossil field…`;
  if (field.status === 'failed') return `${finds} Could not load the flowering-plant fossil field.`;
  if (field.at === null) return finds;
  const count = fieldCount(field.at);
  const step = `${String(field.at.from)}–${String(field.at.to)} million years ago`;
  const recorded =
    count === 0
      ? `No flowering-plant fossils recorded, ${step}`
      : `${count.toLocaleString('en')} flowering-plant fossils recorded, ${step}`;
  return `${recorded}; ${finds}. Counts show where fossils have been found and recorded, not how many lived.`;
}

/** The field’s cells as records the Finds explorer can open. */
export function fieldRecords(
  cells: readonly FossilCell[],
  open: (cell: FossilCell) => void,
): RecordPin[] {
  return cells.map((cell) => ({
    id: fieldKey(cell),
    name: cell.genera[0]?.[0] ?? 'Flowering plants',
    point: cell,
    detail: `${String(cell.count)} records · ${String(cell.latitude)}°, ${String(cell.longitude)}° reconstructed`,
    inspect() {
      open(cell);
    },
  }));
}
