import { describe, expect, it } from 'vitest';

import { describeFields, fieldNotes } from './contractNotes';

const SOURCE = `
/** The file's contract. */
export const Schema = v.strictObject({
  /** The year of the first value. */
  first: integer,
  plain: v.string(),
  /**
   * Spread over
   * two lines.
   */
  long: v.number(),
  inner: v.strictObject({
    /** Metres above the sea. */
    height: finite,
    /** One meaning here. */
    twice: finite,
  }),
});
const other = {
  /** Another meaning there. */
  twice: finite,
  /** Metres above the sea. */
  height: finite,
};
`;

describe('the notes a module gives its fields', () => {
  const notes = fieldNotes(SOURCE);

  it('reads each field’s doc comment, on one line or several', () => {
    expect(notes.get('first')).toBe('The year of the first value.');
    expect(notes.get('long')).toBe('Spread over two lines.');
  });

  it('keeps a name noted twice in the same words, and drops one noted differently', () => {
    expect(notes.get('height')).toBe('Metres above the sea.');
    expect(notes.has('twice')).toBe(false);
  });

  it('takes no note for a field without one, nor a comment on a declaration', () => {
    expect(notes.has('plain')).toBe(false);
    expect([...notes.keys()].sort()).toEqual(['first', 'height', 'long']);
  });
});

describe('a JSON Schema given its fields’ notes', () => {
  const notes = new Map([
    ['first', 'The year of the first value.'],
    ['height', 'Metres above the sea.'],
    ['kept', 'A note that must not win.'],
  ]);

  it('describes properties at any depth, through lists and alternatives', () => {
    const schema = describeFields(
      {
        type: 'object',
        properties: {
          first: { type: 'integer' },
          rows: { type: 'array', items: { type: 'object', properties: { height: {} } } },
          either: { anyOf: [{ type: 'object', properties: { height: { type: 'number' } } }, 7] },
        },
        required: ['first'],
      },
      notes,
    );
    expect(schema.properties.first).toEqual({
      description: 'The year of the first value.',
      type: 'integer',
    });
    expect(schema.properties.rows.items.properties.height).toEqual({
      description: 'Metres above the sea.',
    });
    expect(schema.properties.either.anyOf[0]).toEqual({
      type: 'object',
      properties: { height: { description: 'Metres above the sea.', type: 'number' } },
    });
  });

  it('describes the top alone when asked', () => {
    const schema = describeFields(
      { properties: { height: {}, inner: { properties: { height: {} } } } },
      notes,
      false,
    );
    expect(schema.properties).toEqual({
      height: { description: 'Metres above the sea.' },
      inner: { properties: { height: {} } },
    });
  });

  it('leaves a description already there, and fields without a note', () => {
    const schema = describeFields(
      { properties: { kept: { description: 'Its own.' }, plain: { type: 'string' }, odd: 3 } },
      notes,
    );
    expect(schema.properties).toEqual({
      kept: { description: 'Its own.' },
      plain: { type: 'string' },
      odd: 3,
    });
  });
});
