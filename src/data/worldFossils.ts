import * as v from 'valibot';
import { HEADER } from './header';
import { column } from '../util/column';

const text = v.string();
export const WorldFossilsSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  /** Museum, GBIF occurrence, catalogue, display name, genus, reported area, geology, museum object UUID and image metadata. */
  records: v.array(
    v.strictTuple([
      column('dataset', v.picklist(['NHMUK', 'AMNH-FI', 'AMNH-WIS'])),
      column('occurrence', v.pipe(v.number(), v.integer(), v.minValue(1))),
      column('catalogue', text),
      column('name', text),
      column('genus', text),
      column('area', text),
      column('geology', text),
      column('object', v.union([v.literal(''), v.pipe(text, v.uuid())])),
      column(
        'images',
        v.array(
          v.strictTuple([
            column('hash', v.pipe(text, v.regex(/^[a-f0-9]{32}$/))),
            column('creator', text),
            column('licence', v.picklist(['by', 'by-nc-sa'])),
          ]),
        ),
      ),
    ]),
  ),
});
export type WorldFossils = v.InferOutput<typeof WorldFossilsSchema>;
