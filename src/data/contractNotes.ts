/**
 * Field descriptions for the published contracts (#1320). A schema's fields are already
 * explained where they are declared, in doc comments; these two functions carry those words into
 * the JSON Schema, so a reader outside the app finds them beside each field. Used by
 * `dataContracts.test.ts`, which writes the contracts; nothing in the app calls them.
 */

/** A doc comment, and the name of the field declared on the line after it. */
const NOTED = /\/\*\*((?:[^*]|\*(?!\/))*)\*\/\s*\n\s*([A-Za-z_$][\w$]*)\s*:/g;

function plain(comment: string): string {
  return comment
    .split('\n')
    .map((line) => line.replace(/^\s*\*? ?/, '').trim())
    .filter((line) => line !== '')
    .join(' ');
}

/**
 * The note each field has in `source`, a module's text, by the field's name. A name noted twice
 * in different words is left out: by its name alone, which field a note belongs to is not known.
 */
export function fieldNotes(source: string): Map<string, string> {
  const found = new Map<string, string | null>();
  for (const [, comment = '', name = ''] of source.matchAll(NOTED)) {
    const note = plain(comment);
    const before = found.get(name);
    found.set(name, before === undefined || before === note ? note : null);
  }
  const notes = new Map<string, string>();
  for (const [name, note] of found) if (note !== null) notes.set(name, note);
  return notes;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * `schema`, a JSON Schema, with each property that has a note and no description given the note
 * as its description: at any depth, or at its top alone when `deep` is false (a name such as
 * `sources` means one thing at a file's top and may mean another inside it). The schema is
 * changed in place and returned.
 */
export function describeFields<T>(schema: T, notes: ReadonlyMap<string, string>, deep = true): T {
  if (Array.isArray(schema)) {
    for (const item of schema) describeFields(item, notes);
    return schema;
  }
  if (!isRecord(schema)) return schema;
  const { properties } = schema;
  if (isRecord(properties)) {
    for (const [name, property] of Object.entries(properties)) {
      const note = notes.get(name);
      if (note !== undefined && isRecord(property) && property['description'] === undefined) {
        properties[name] = { description: note, ...property };
      }
    }
  }
  if (deep) for (const value of Object.values(schema)) describeFields(value, notes);
  return schema;
}
