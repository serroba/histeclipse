/**
 * A stand-in for an index's `raster` field (#1319), for unit tests whose made-up indexes must keep
 * the shape the app reads. It describes one tiny image; nothing in the app reads it. Imported by
 * tests only, never by the app.
 */

const PIECE: { bytes: [number, number]; from: number; to: number } = {
  bytes: [0, 255],
  from: -1,
  to: 1,
};

export const SOME_RASTER = {
  images: [
    {
      files: 'YYYY-MM.png',
      grid: { kind: 'nodes' as const, rows: 2, columns: 3, north: 90, west: -180, step: 90 },
      channels: [{ channel: 'R' as const, holds: 'a value', pieces: [PIECE] }],
    },
  ],
};
