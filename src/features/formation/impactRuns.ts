/**
 * The giant impacts simulated for the formation clock, each fetched once, when its clock opens.
 * A scenario without one, or whose file fails to load, plays as the illustration
 * (`impactModel.ts`).
 */

import type { TheiaModel } from '../../deepTime/theia';
import { readImpactRun, type ImpactRun } from './impactRun';

const RUNS: Partial<Record<TheiaModel, string>> = { canonical: 'data/impact/canonical.bin' };

/** Whether `theia` plays as simulated, once its run has loaded. */
export function isSimulated(theia: TheiaModel): boolean {
  return RUNS[theia] !== undefined;
}

const loads = new Map<TheiaModel, Promise<ImpactRun | null>>();

async function fetchRun(path: string): Promise<ImpactRun> {
  const response = await fetch(`${import.meta.env.BASE_URL}${path}`);
  if (!response.ok || !response.body) throw new Error('The simulated impact is unavailable');
  const bytes = response.body.pipeThrough(new DecompressionStream('deflate'));
  return readImpactRun(await new Response(bytes).arrayBuffer());
}

/** The simulated impact of `theia`; null if there is none, or it could not be loaded. */
export function impactRunOf(theia: TheiaModel): Promise<ImpactRun | null> {
  const path = RUNS[theia];
  if (path === undefined) return Promise.resolve(null);
  let load = loads.get(theia);
  if (load === undefined) {
    // Asked for again next time the clock opens, if it failed: the illustration plays meanwhile.
    load = fetchRun(path).catch(() => {
      loads.delete(theia);
      return null;
    });
    loads.set(theia, load);
  }
  return load;
}
