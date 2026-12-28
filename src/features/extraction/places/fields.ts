/**
 * Extraction's lights as today's oil and gas fields and coal mines (#2077), in place of whole
 * countries: the file, fetched the first time the reader asks for them, the lights, the names of
 * the largest, and what is said of them. What they show is worked out in `fieldsOpened.ts`.
 */

import { FuelFieldsSchema } from '../../../data/fuelFields';
import { loadOnce } from '../../../state/loadOnce';
import { getJson } from '../../../util/fetchJson';
import type { FeatureContext } from '../../feature';
import type { Side } from '../ground';
import { kept } from '../kept';
import { producerLights } from '../producerLights';
import {
  FIELD_TINT,
  fieldsBrief,
  fieldsKey,
  fieldsNote,
  fieldsSaid,
  fieldsYear,
  grouped,
  GROUPS,
  hearted,
  mostGiven,
  namedIn,
  openIn,
  placesLight,
  type Grouped,
} from './fieldsOpened';
import { placesLayer } from './placesLayer';

/** The lights of each group in a year; those of no known year only at the lists' end. */
const litIn = (groups: Grouped, year: number, most: number, last: number) =>
  GROUPS.map((group) => {
    if (group === 'undated' && year < last) return null;
    const tint = FIELD_TINT[group];
    return {
      at: groups[group],
      light: placesLight(
        groups[group],
        most,
        (place) => group === 'undated' || openIn(place, year),
      ),
      tint,
      heart: hearted(tint),
      adds: false,
    };
  });

export function fields(context: FeatureContext): Side {
  const load = loadOnce({
    fetch: () =>
      getJson(
        context.fetchJson,
        `${context.base}data/extraction/fuel-fields.json`,
        FuelFieldsSchema,
      ),
    what: 'the oil and gas fields and coal mines',
    context,
  });
  // One layer a colour, in the groups' order: those of no known year under the rest.
  const layers = GROUPS.map(() => context.globe.addLayer(placesLayer));
  const names = context.globe.addLayer(producerLights);
  const scale = kept(mostGiven);
  const groups = kept(grouped);
  // The same until the year changes, so each is made once.
  const lit = kept(litIn);
  const named = kept(namedIn);
  const note = kept(fieldsNote);
  const said = kept(fieldsSaid);
  const brief = kept(fieldsBrief);

  return {
    load,
    update(shown) {
      const listed = load.value();
      const year = shown === null || listed === null ? null : fieldsYear(listed, shown.year);
      if (listed === null || year === null) {
        for (const layer of layers) layer.update(null);
        names.update(null);
        return;
      }
      const lights = lit(groups(listed), year, scale(listed), listed.last);
      layers.forEach((layer, i) => {
        layer.update(lights[i] ?? null);
      });
      names.update({ glows: [], glints: [], producers: named(listed, year) });
    },
    told(year) {
      const listed = load.value();
      if (listed === null) return null;
      const held = fieldsYear(listed, year);
      return {
        evidence:
          held === null
            ? `fields and mines from ${String(listed.first)}`
            : held < listed.last
              ? `today’s fields and mines open in ${String(held)}`
              : `fields and mines ${String(held)} + undated`,
        note: note(listed, year),
        key: fieldsKey(listed, year),
        said: said(listed, year),
        brief: brief(listed, year),
      };
    },
  };
}
