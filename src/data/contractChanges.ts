/**
 * How a data file's contract changed (#1367): whether a reader written for the old shape can still
 * read every file the new shape allows. The rule is `docs/data-contracts.md`'s; this compares two
 * published JSON Schemas (#1320) and names each change such a reader would trip on. Used by
 * `dataContracts.test.ts`; nothing in the app calls it.
 *
 * A reader is taken to ignore fields it does not know, so a new field, required or not, breaks
 * nothing. What breaks: a field removed or newly optional, a value newly allowed (a wider type, a
 * looser bound, a new choice, null), a fixed value or pattern changed, a row's columns fewer.
 */

type Json = Readonly<Record<string, unknown>>;

function isRecord(value: unknown): value is Json {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function same(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** The words a reader needs no more than the shape: prose and the version, which is kept apart. */
const PROSE = new Set(['$schema', 'title', 'description']);

/**
 * A published contract's shape: the schema without its prose, and without the top's
 * `schemaVersion`, which is the version and recorded beside the shape.
 */
export function shapeOf(schema: unknown, top = true): unknown {
  if (Array.isArray(schema)) return schema.map((item: unknown) => shapeOf(item, false));
  if (!isRecord(schema)) return schema;
  const kept: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(schema)) {
    if (PROSE.has(key)) continue;
    if (top && key === 'properties' && isRecord(value)) {
      const rest = Object.entries(value).filter(([name]) => name !== 'schemaVersion');
      kept[key] = shapeOf(Object.fromEntries(rest), false);
    } else {
      kept[key] = shapeOf(value, false);
    }
  }
  return kept;
}

/** The version a published contract states: its top's `schemaVersion`, where it fixes one. */
export function versionOf(schema: unknown): number | undefined {
  if (!isRecord(schema) || !isRecord(schema['properties'])) return undefined;
  const field = schema['properties']['schemaVersion'];
  return isRecord(field) && typeof field['const'] === 'number' ? field['const'] : undefined;
}

function types(schema: Json): readonly string[] | undefined {
  const type = schema['type'];
  if (typeof type === 'string') return [type];
  return Array.isArray(type) ? type.filter((each) => typeof each === 'string') : undefined;
}

function covered(type: string, by: readonly string[]): boolean {
  return by.includes(type) || (type === 'integer' && by.includes('number'));
}

function at(path: string, key: string | number): string {
  return path === '' ? String(key) : `${path}/${String(key)}`;
}

function named(path: string): string {
  return path === '' ? '(top)' : path;
}

/** A bound as a value and whether it is exclusive; undefined where there is none. */
interface Bound {
  readonly value: number;
  readonly exclusive: boolean;
}

function bound(schema: Json, plain: string, exclusive: string): Bound | undefined {
  const open = schema[exclusive];
  if (typeof open === 'number') return { value: open, exclusive: true };
  const closed = schema[plain];
  return typeof closed === 'number' ? { value: closed, exclusive: false } : undefined;
}

/** Whether `next`'s lower bound is at least `last`'s: nothing below the old one is let in. */
function lowerHolds(last: Bound | undefined, next: Bound | undefined): boolean {
  if (last === undefined) return true;
  if (next === undefined) return false;
  if (next.value !== last.value) return next.value > last.value;
  return next.exclusive || !last.exclusive;
}

function upperHolds(last: Bound | undefined, next: Bound | undefined): boolean {
  if (last === undefined) return true;
  if (next === undefined) return false;
  if (next.value !== last.value) return next.value < last.value;
  return next.exclusive || !last.exclusive;
}

const NOT_BELOW = ['minLength', 'minItems'] as const;
const NOT_ABOVE = ['maxLength', 'maxItems'] as const;
const KEPT_AS_IS = ['pattern', 'format', 'const'] as const;

/** The type of value each length keyword applies to. */
const LENGTH_OF: Readonly<Record<(typeof NOT_BELOW | typeof NOT_ABOVE)[number], string>> = {
  minLength: 'string',
  maxLength: 'string',
  minItems: 'array',
  maxItems: 'array',
};

/** Whether a value `next` describes may be of `type`, so that `type`'s keywords apply to it. */
function mayBe(next: Json, type: string): boolean {
  const nextTypes = types(next);
  return nextTypes === undefined || nextTypes.some((each) => covered(each, [type]));
}

/** A wider type, a fixed value or pattern changed, a new choice. */
function kindBreaks(last: Json, next: Json, path: string): string[] {
  const found: string[] = [];
  const lastTypes = types(last);
  const nextTypes = types(next);
  if (lastTypes !== undefined) {
    const wider =
      nextTypes === undefined
        ? ['anything']
        : nextTypes.filter((type) => !lastTypes.some((old) => covered(type, [old])));
    if (wider.length > 0) found.push(`${named(path)}: may now be ${wider.join(' or ')}`);
  }
  for (const key of KEPT_AS_IS) {
    if (last[key] !== undefined && !same(last[key], next[key])) {
      found.push(`${named(path)}: its ${key} changed`);
    }
  }
  if (Array.isArray(last['enum'])) {
    const allowed: readonly unknown[] = last['enum'];
    const choices: readonly unknown[] = Array.isArray(next['enum'])
      ? next['enum']
      : next['const'] === undefined
        ? ['anything']
        : [next['const']];
    const added = choices.filter((choice) => !allowed.some((old) => same(old, choice)));
    if (added.length > 0) found.push(`${named(path)}: may now be ${JSON.stringify(added)}`);
  }
  return found;
}

/** A looser length or a looser bound, for the types of value they apply to. */
function rangeBreaks(last: Json, next: Json, path: string): string[] {
  const found: string[] = [];
  for (const key of NOT_BELOW) {
    const old = last[key];
    const now = next[key];
    if (!mayBe(next, LENGTH_OF[key])) continue;
    if (typeof old === 'number' && !(typeof now === 'number' && now >= old)) {
      found.push(`${named(path)}: its ${key} fell`);
    }
  }
  for (const key of NOT_ABOVE) {
    const old = last[key];
    const now = next[key];
    if (!mayBe(next, LENGTH_OF[key])) continue;
    if (typeof old === 'number' && !(typeof now === 'number' && now <= old)) {
      found.push(`${named(path)}: its ${key} rose`);
    }
  }
  if (!mayBe(next, 'number')) return found;
  if (
    !lowerHolds(
      bound(last, 'minimum', 'exclusiveMinimum'),
      bound(next, 'minimum', 'exclusiveMinimum'),
    )
  ) {
    found.push(`${named(path)}: its lower bound fell`);
  }
  if (
    !upperHolds(
      bound(last, 'maximum', 'exclusiveMaximum'),
      bound(next, 'maximum', 'exclusiveMaximum'),
    )
  ) {
    found.push(`${named(path)}: its upper bound rose`);
  }
  return found;
}

function objectBreaks(last: Json, next: Json, path: string): string[] {
  const found: string[] = [];
  const lastFields = isRecord(last['properties']) ? last['properties'] : {};
  const nextFields = isRecord(next['properties']) ? next['properties'] : {};
  const lastRequired = Array.isArray(last['required']) ? last['required'] : [];
  const nextRequired = Array.isArray(next['required']) ? next['required'] : [];
  for (const [name, field] of Object.entries(lastFields)) {
    const where = at(path, name);
    if (!(name in nextFields)) {
      found.push(`${where}: removed`);
      continue;
    }
    if (lastRequired.includes(name) && !nextRequired.includes(name)) {
      found.push(`${where}: may now be missing`);
    }
    found.push(...breaks(field, nextFields[name], where));
  }
  const lastOthers = last['additionalProperties'];
  const nextOthers = next['additionalProperties'];
  if (isRecord(lastOthers) && nextOthers !== false) {
    found.push(...breaks(lastOthers, isRecord(nextOthers) ? nextOthers : {}, at(path, '*')));
  }
  if (last['propertyNames'] !== undefined) {
    found.push(...breaks(last['propertyNames'], next['propertyNames'] ?? {}, at(path, '(names)')));
  }
  return found;
}

function arrayBreaks(last: Json, next: Json, path: string): string[] {
  const lastItems = last['items'];
  const nextItems = next['items'];
  if (Array.isArray(lastItems)) {
    if (!Array.isArray(nextItems)) return [`${named(path)}: no longer a row of fixed columns`];
    if (nextItems.length < lastItems.length) return [`${named(path)}: has fewer columns`];
    return lastItems.flatMap((item: unknown, index) =>
      breaks(item, nextItems[index], at(path, index)),
    );
  }
  if (lastItems === undefined) return [];
  if (Array.isArray(nextItems)) return [`${named(path)}: now a row of fixed columns`];
  return breaks(lastItems, nextItems ?? {}, at(path, '[]'));
}

function branches(schema: Json): readonly unknown[] | undefined {
  const anyOf = schema['anyOf'];
  return Array.isArray(anyOf) ? anyOf : undefined;
}

/**
 * Each change from `last` to `next`, two JSON Schemas, that a reader written for `last` would
 * trip on, by where it is; none where `next` only adds or narrows.
 */
export function breaks(last: unknown, next: unknown, path = ''): string[] {
  if (same(last, next) || !isRecord(last)) return [];
  if (!isRecord(next)) return [`${named(path)}: no longer described`];
  const nextBranches = branches(next);
  if (nextBranches !== undefined) {
    return nextBranches.flatMap((branch) => breaks(last, branch, path));
  }
  const lastBranches = branches(last);
  if (lastBranches !== undefined) {
    const each = lastBranches.map((branch) => breaks(branch, next, path));
    if (each.some((found) => found.length === 0)) return [];
    return [`${named(path)}: matches none of the shapes it could take`];
  }
  return [
    ...kindBreaks(last, next, path),
    ...rangeBreaks(last, next, path),
    ...objectBreaks(last, next, path),
    ...arrayBreaks(last, next, path),
  ];
}
