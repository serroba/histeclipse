import * as v from 'valibot';
import { CatalogError, type Fetch } from '../util/fetchJson';
import { openUniverse } from './scientificSources';

// TARGETID is wider than a JavaScript safe integer. Never convert it to a number.
const galaxy = v.strictTuple([
  v.pipe(v.string(), v.regex(/^[0-9]{17}$/)),
  v.pipe(v.number(), v.minValue(130), v.ltValue(230)),
  v.pipe(v.number(), v.minValue(-5), v.ltValue(5)),
  v.pipe(v.number(), v.minValue(0.1), v.ltValue(0.4)),
]);
export type Galaxy = v.InferOutput<typeof galaxy>;

const rows = v.pipe(
  v.array(galaxy),
  v.minLength(1),
  v.check((items) => new Set(items.map(([id]) => id)).size === items.length),
);
const header = {
  schemaVersion: v.literal(1),
  sources: v.strictTuple([v.literal('desiDR1')]),
};
const tile = v.pipe(
  v.strictObject({
    id: v.string(),
    sky: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(4)),
    depth: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(2)),
    count: v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(6000)),
  }),
  v.check(({ id, sky, depth }) => id === 'sky-' + String(sky) + '-' + String(depth)),
);
const overview = v.pipe(
  v.strictObject({
    ...header,
    total: v.number(),
    rows: v.pipe(rows, v.maxLength(4096)),
    tiles: v.pipe(v.array(tile), v.length(15)),
  }),
  v.check(({ tiles }) => new Set(tiles.map(({ id }) => id)).size === tiles.length),
  v.check(
    ({ tiles, total, rows }) =>
      total === tiles.reduce((sum, entry) => sum + entry.count, 0) && rows.length <= total,
  ),
);

type Tile = v.InferOutput<typeof tile>;
export interface Survey {
  total: number;
  rows: Galaxy[];
  tiles: Tile[];
  load: (id: string) => Promise<Galaxy[]>;
}

function detail({ id, sky, depth, count }: Tile) {
  // Half-open bins as in the provider. Divide integer boundaries to avoid
  // advancing 0.3 to 0.30000000000000004 at the seam.
  const start = 130 + 20 * sky;
  return v.strictObject({
    ...header,
    id: v.literal(id),
    rows: v.pipe(
      rows,
      v.length(count),
      v.check((items) =>
        items.every(
          ([, ra, , z]) =>
            ra >= start && ra < start + 20 && z >= (depth + 1) / 10 && z < (depth + 2) / 10,
        ),
      ),
    ),
  });
}

// Rounding the published angles and redshift can reach an upper endpoint.
function positions(min: number, max: number, limit: number) {
  return v.pipe(
    v.array(
      v.strictTuple([
        v.pipe(v.number(), v.minValue(0), v.maxValue(360)),
        v.pipe(v.number(), v.minValue(-90), v.maxValue(90)),
        v.pipe(v.number(), v.minValue(min), v.maxValue(max)),
      ]),
    ),
    v.minLength(1),
    v.maxLength(limit),
  );
}
const totalCount = v.pipe(v.number(), v.integer(), v.minValue(1));
const context = v.pipe(
  v.strictObject({
    schemaVersion: v.literal(1),
    sources: v.strictTuple([v.literal('desiDR1'), v.literal('hecateV2')]),
    total: totalCount,
    rows: positions(0.01, 0.4, 16384), // measured redshift
    local: v.strictObject({ total: totalCount, rows: positions(1, 44, 4096) }), // Mpc
  }),
  v.check(({ rows, total, local }) => rows.length <= total && local.rows.length <= local.total),
);
export type GalaxyContext = v.InferOutput<typeof context>;

/** The wider sample carries positions only. Identifiable targets live in the strip. */
export async function loadGalaxyContext(fetchJson: Fetch): Promise<GalaxyContext> {
  const read = await openUniverse(fetchJson);
  return read('context', context);
}

const deep = v.pipe(
  v.strictObject({
    ...header,
    total: totalCount,
    rows: positions(0.4, 0.8, 4096),
    quasars: v.strictObject({ total: totalCount, rows: positions(0.8, 3.5, 8192) }),
  }),
  v.check(
    ({ rows, total, quasars }) => rows.length <= total && quasars.rows.length <= quasars.total,
  ),
);
export type DeepContext = v.InferOutput<typeof deep>;

export async function loadDeepContext(fetchJson: Fetch): Promise<DeepContext> {
  const read = await openUniverse(fetchJson);
  return read('deep', deep);
}

/** Fetch a small overview, then only the requested sky and redshift window. */
export async function loadSurvey(fetchJson: Fetch): Promise<Survey> {
  const read = await openUniverse(fetchJson);
  const { total, rows, tiles } = await read('survey', overview);
  return {
    total,
    rows,
    tiles,
    async load(id) {
      const entry = tiles.find((candidate) => candidate.id === id);
      if (!entry) throw new CatalogError('Unknown survey tile ' + id);
      return (await read(id, detail(entry))).rows;
    },
  };
}
