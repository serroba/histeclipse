/** Fetch only the requested reporting area. Keep the verified release index for this visit. */
import * as v from 'valibot';
import type { Fetch } from '../util/fetchJson';
import { openRelease } from './releaseFile';
import providers from './scientificProviders.json' with { type: 'json' };

// The comparison checks the full balance, including area and year, against the overview.
const attributed = v.looseObject({ sources: v.array(v.string()) });

export function countryBalances(request: Fetch): (area: string) => Promise<unknown> {
  let index: ReturnType<typeof openRelease> | undefined;
  return async (area) => {
    index ??= openRelease(request, 'energy', providers.energy).catch((error: unknown) => {
      index = undefined;
      throw error;
    });
    const read = await index;
    return read(area, attributed);
  };
}
