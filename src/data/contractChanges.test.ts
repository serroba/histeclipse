import { describe, expect, it } from 'vitest';

import { breaks, shapeOf, versionOf } from './contractChanges';

const BASE = {
  type: 'object',
  properties: {
    schemaVersion: { const: 1 },
    year: { type: 'integer', minimum: 0 },
    name: { type: 'string', minLength: 1, pattern: '^[a-z]+$' },
    kind: { enum: ['a', 'b'] },
    note: { type: 'string' },
    rows: { type: 'array', items: [{ type: 'number' }, { type: 'number' }], minItems: 2 },
    list: { type: 'array', items: { type: 'number', exclusiveMinimum: 0 }, maxItems: 9 },
    places: { type: 'object', additionalProperties: { type: 'number' } },
  },
  required: ['schemaVersion', 'year', 'name', 'kind', 'rows', 'list', 'places'],
  additionalProperties: false,
};

/** BASE with one field's schema replaced, or removed where `field` is undefined. */
function withField(name: string, field?: object, required?: readonly string[]) {
  const others = Object.entries(BASE.properties).filter(([key]) => key !== name);
  const properties = Object.fromEntries(field === undefined ? others : [...others, [name, field]]);
  return { ...BASE, properties, required: required ?? BASE.required };
}

describe('the shape and version of a published contract', () => {
  it('leaves out prose and the top’s version, and keeps the rest', () => {
    const shape = shapeOf({
      $schema: 'x',
      title: 'T',
      description: 'D',
      ...BASE,
      properties: {
        ...BASE.properties,
        inner: { description: 'n', properties: { schemaVersion: {} } },
      },
    });
    expect(shape).toEqual({
      ...BASE,
      properties: {
        ...Object.fromEntries(
          Object.entries(BASE.properties).filter(([key]) => key !== 'schemaVersion'),
        ),
        inner: { properties: { schemaVersion: {} } },
      },
    });
  });

  it('reads the version the top fixes, and none where it fixes none', () => {
    expect(versionOf(BASE)).toBe(1);
    expect(versionOf({ type: 'array' })).toBeUndefined();
    expect(versionOf({ properties: { schemaVersion: { type: 'integer' } } })).toBeUndefined();
  });
});

describe('what breaks a reader written for the old shape', () => {
  it('finds nothing when nothing changed, or when fields are only added or narrowed', () => {
    expect(breaks(BASE, BASE)).toEqual([]);
    const added = {
      ...BASE,
      properties: { ...BASE.properties, extra: { type: 'string' } },
      required: [...BASE.required, 'extra'],
    };
    expect(breaks(BASE, added)).toEqual([]);
    expect(breaks(BASE, withField('year', { type: 'integer', minimum: 5, maximum: 9 }))).toEqual(
      [],
    );
    expect(breaks(BASE, withField('kind', { const: 'a' }))).toEqual([]);
    expect(breaks(BASE, withField('note', { type: 'string', minLength: 3 }))).toEqual([]);
  });

  it('names a field removed, or one that may now be missing', () => {
    expect(breaks(BASE, withField('note'))).toEqual(['note: removed']);
    const optional = BASE.required.filter((name) => name !== 'year');
    expect(breaks(BASE, withField('year', BASE.properties.year, optional))).toEqual([
      'year: may now be missing',
    ]);
  });

  it('names a wider type, a looser bound, a new choice and a changed pattern', () => {
    expect(breaks(BASE, withField('year', { type: 'number', minimum: 0 }))).toEqual([
      'year: may now be number',
    ]);
    expect(breaks(BASE, withField('year', { type: 'integer' }))).toEqual([
      'year: its lower bound fell',
    ]);
    expect(breaks(BASE, withField('kind', { enum: ['a', 'b', 'c'] }))).toEqual([
      'kind: may now be ["c"]',
    ]);
    expect(
      breaks(BASE, withField('name', { type: 'string', minLength: 1, pattern: '^[a-z0-9]+$' })),
    ).toEqual(['name: its pattern changed']);
    expect(breaks(BASE, withField('name', { type: 'string', pattern: '^[a-z]+$' }))).toEqual([
      'name: its minLength fell',
    ]);
  });

  it('names a value that may now be null, through the alternatives', () => {
    const nullable = { anyOf: [{ type: 'integer', minimum: 0 }, { type: 'null' }] };
    expect(breaks(BASE, withField('year', nullable))).toEqual(['year: may now be null']);
    expect(breaks(nullable, { type: 'integer', minimum: 1 })).toEqual([]);
    expect(breaks(nullable, nullable)).toEqual([]);
    expect(breaks(nullable, { type: 'string' })).toEqual([
      '(top): matches none of the shapes it could take',
    ]);
  });

  it('compares rows column by column, and lists item by item', () => {
    const wider = {
      type: 'array',
      items: [{ type: 'number' }, { type: 'number' }, {}],
      minItems: 3,
    };
    expect(breaks(BASE, withField('rows', wider))).toEqual([]);
    expect(
      breaks(BASE, withField('rows', { type: 'array', items: [{ type: 'number' }], minItems: 1 })),
    ).toEqual(['rows: its minItems fell', 'rows: has fewer columns']);
    expect(breaks(BASE, withField('rows', { type: 'array', items: { type: 'number' } }))).toEqual([
      'rows: its minItems fell',
      'rows: no longer a row of fixed columns',
    ]);
    expect(
      breaks(
        BASE,
        withField('list', { type: 'array', items: { type: 'number', minimum: 0 }, maxItems: 9 }),
      ),
    ).toEqual(['list/[]: its lower bound fell']);
    expect(breaks(BASE, withField('list', { type: 'array', items: [{}] }))).toEqual([
      'list: its maxItems rose',
      'list: now a row of fixed columns',
    ]);
  });

  it('compares a record’s values, and what may name them', () => {
    const strings = { type: 'object', additionalProperties: { type: 'string' } };
    expect(breaks(BASE, withField('places', strings))).toEqual(['places/*: may now be string']);
    const named = {
      type: 'object',
      propertyNames: { type: 'string', pattern: '^[A-Z]+$' },
      additionalProperties: { type: 'number' },
    };
    expect(breaks(named, { ...named, propertyNames: { type: 'string' } })).toEqual([
      '(names): its pattern changed',
    ]);
    expect(breaks(named, { ...named, additionalProperties: false })).toEqual([]);
  });

  it('names a schema that no longer describes a value, and a type it no longer fixes', () => {
    expect(breaks({ type: 'string' }, true)).toEqual(['(top): no longer described']);
    expect(breaks({ type: 'string' }, {})).toEqual(['(top): may now be anything']);
    expect(breaks({}, { type: 'string' })).toEqual([]);
    expect(breaks(true, { type: 'string' })).toEqual([]);
  });

  it('holds an exclusive bound to an exclusive one', () => {
    expect(breaks({ exclusiveMinimum: 0 }, { minimum: 0 })).toEqual([
      '(top): its lower bound fell',
    ]);
    expect(breaks({ minimum: 0 }, { exclusiveMinimum: 0 })).toEqual([]);
    expect(breaks({ maximum: 5 }, { exclusiveMaximum: 5 })).toEqual([]);
    expect(breaks({ exclusiveMaximum: 5 }, { maximum: 4 })).toEqual([]);
    expect(breaks({ maximum: 5 }, {})).toEqual(['(top): its upper bound rose']);
  });
});
