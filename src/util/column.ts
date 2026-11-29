/**
 * A column of a positional row, named (#1319). Many data files keep rows as arrays for size; the
 * name rides on the column's schema into the published contract (`/schemas/`), so a reader
 * outside the app knows what each position holds. The app reads the row as it did.
 */

import * as v from 'valibot';

export function column<const T extends v.GenericSchema>(
  name: string,
  schema: T,
): v.SchemaWithPipe<readonly [T, v.TitleAction<v.InferInput<T>, string>]> {
  return v.pipe(schema, v.title(name));
}
