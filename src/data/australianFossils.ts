import { column } from '../util/column';
import * as v from 'valibot';
import { HEADER } from './header';

export const by = 'https://creativecommons.org/licenses/by/4.0';
export const zero = 'https://creativecommons.org/publicdomain/zero/1.0';
export const mark = 'https://creativecommons.org/publicdomain/mark/1.0';
const index = v.pipe(v.number(), v.integer(), v.minValue(0));
const text = v.string();
const image = v.strictObject({
  id: index,
  alt: text,
  credit: v.pipe(text, v.minLength(1)),
  licence: v.picklist([by, zero, mark]),
  original: v.pipe(
    text,
    v.url(),
    v.startsWith('https://collections.museumsvictoria.com.au/content/media/'),
  ),
});

export const AustralianFossilsSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  descriptions: v.array(
    v.strictTuple([
      column('title', text),
      column('genus', text),
      column('locality', text),
      column('period', text),
      column('type', text),
      column('licence', v.picklist([by, zero])),
    ]),
  ),
  entries: v.array(
    v.strictTuple([
      column('id', index),
      column('registration', text),
      column('description', index),
    ]),
  ),
  media: v.record(v.string(), v.array(image)),
});

export const AustralianAtlasSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  occurrences: v.array(
    v.strictTuple([
      column('dataset', v.picklist(['dr2289', 'dr2290', 'dr2342'])),
      column('occurrence', v.pipe(text, v.uuid())),
      column('institution', text),
      column('number', text),
      column('name', text),
      column('genus', text),
      column('state', text),
    ]),
  ),
});
export type Victoria = v.InferOutput<typeof AustralianFossilsSchema>;
export type Atlas = v.InferOutput<typeof AustralianAtlasSchema>;
