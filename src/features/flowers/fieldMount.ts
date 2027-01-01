/**
 * The flowering-plant fossil field as the Flowers body mounts it (#2797): load the database’s
 * counts, draw the Cretaceous cells unless Fossils is already drawing them, and open a cell’s card.
 */

import type { RecordPin } from '../../atlas/world';
import {
  fossilCard,
  loadFossils,
  type FossilCell,
  type Fossils,
  type FossilsAt,
} from '../../data/fossils';
import type { LayerLoad } from '../../state/activeLayers';
import { loadOnce } from '../../state/loadOnce';
import type { ViewState } from '../../state/viewState';
import type { FeatureContext } from '../feature';
import { fieldAge, fieldKey, fieldRecords, fieldSaid, floweringField } from './field';
import { flowerFieldLayer } from './fieldLayer';
import { flowersOn } from './view';
import type { FlowersNeeds } from './needs';

type FieldStatus = 'off' | 'hidden' | 'loading' | 'failed' | 'ready';

export interface FlowerField {
  show(state: ViewState): void;
  pick(id: string): boolean;
  said(finds: string | null): string | null;
  load(): LayerLoad | null;
  records(): RecordPin[];
}

export function mountFlowerField(context: FeatureContext<FlowersNeeds>): FlowerField {
  const onGlobe = context.globe.addLayer(flowerFieldLayer);
  const load = loadOnce<Fossils>({
    fetch: () => loadFossils(`${context.base}data/fossils.json`, context.fetchJson),
    what: 'the flowering-plant fossil field',
    context,
  });
  let loadOn = false;
  let status: FieldStatus = 'off';
  let at: FossilsAt | null = null;
  let cells: readonly FossilCell[] = [];

  function clear(): void {
    at = null;
    cells = [];
    onGlobe.update(null);
  }

  function open(cell: FossilCell): void {
    const fossils = load.value();
    if (fossils === null || at === null) return;
    context.cards.atlas?.select(fieldKey(cell));
    context.cards.show({
      ...fossilCard(fossils, cell, at, null),
      fossilAge: `${String(at.from)}–${String(at.to)} Ma`,
    });
  }

  return {
    show(state: ViewState): void {
      const on = flowersOn(state);
      const fossilsOn = state.layers.has('fossils');
      loadOn = on && !fossilsOn && state.ma !== null && fieldAge(state.ma);
      if (!on || state.ma === null) {
        status = 'off';
        loadOn = false;
        clear();
        return;
      }
      if (fossilsOn || !fieldAge(state.ma)) {
        status = 'hidden';
        clear();
        return;
      }
      const fossils = load.value();
      if (fossils === null) {
        load.want();
        status = load.status() === 'failed' ? 'failed' : 'loading';
        clear();
        return;
      }
      const field = floweringField(fossils, state.ma);
      if (field === null) {
        status = 'hidden';
        clear();
        return;
      }
      status = 'ready';
      at = field;
      cells = field.cells;
      onGlobe.update(cells);
    },
    pick(id: string): boolean {
      if (!id.startsWith('field:') || at === null) return false;
      const cell = cells.find((each) => fieldKey(each) === id);
      if (cell === undefined) return false;
      open(cell);
      return true;
    },
    said(finds: string | null): string | null {
      if (finds === null || status === 'off' || status === 'hidden') return finds;
      return fieldSaid(finds, { status, at });
    },
    load: () => load.report(loadOn),
    records: () => fieldRecords(cells, open),
  };
}
