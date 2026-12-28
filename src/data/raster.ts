/**
 * How a data file's images hold their numbers (#1319): the `raster` field of an index. Most of
 * the site's data are PNG or lossless WebP images with values packed into their channels; this
 * says, for each kind of image an index lists, where each pixel is and what each channel's bytes stand for, in
 * one wording, so one decoder reads them all. The pipeline writes it
 * (`data-pipeline/src/histeclipse_pipeline/raster.py`), whose tests read every kind of image
 * back by it alone.
 */

import * as v from 'valibot';
import { column } from '../util/column';

const text = v.pipe(v.string(), v.minLength(1));
const finite = v.pipe(v.number(), v.finite());
const count = v.pipe(v.number(), v.integer(), v.minValue(1));
const byte = v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(255));
const step = v.pipe(finite, v.gtValue(0));

const NODES = v.strictObject({
  /** Values at the grid's nodes, both edges included: the last column may repeat the first. */
  kind: v.literal('nodes'),
  rows: count,
  columns: count,
  /** The latitude of the first row; each row is `step` degrees further south. */
  north: v.pipe(finite, v.minValue(-90), v.maxValue(90)),
  /** The longitude of the first column; each column is `step` degrees further east. */
  west: v.pipe(finite, v.minValue(-180), v.maxValue(360)),
  /** Degrees between rows and between columns. */
  step,
});

const SECTION = v.strictObject({
  /** A vertical slice: a row for each depth, a column for each cell of longitude. */
  kind: v.literal('section'),
  /** Where in the index the rows' depths are listed, in metres, surface first. */
  levels: text,
  columns: count,
  /** The western edge of the first column and the eastern edge of the last, degrees east. */
  west: finite,
  east: finite,
  /** Degrees each column spans; a value sits at its column's centre. */
  step,
});

const NO_DATA = v.strictObject({
  channel: v.picklist(['R', 'G', 'B', 'A', 'L']),
  bytes: v.array(byte),
});

/**
 * A number, or the name of one: on the image's entry, else on what holds the entry along `of`
 * (innermost first), else on the index; `-` negates it.
 */
const BOUND = v.union([finite, v.pipe(v.string(), v.regex(/^-?[A-Za-z]\w*$/))]);

const CHANNEL = v.strictObject({
  /** R, G, B, A, or L for the one channel of a greyscale image. */
  channel: v.picklist(['R', 'G', 'B', 'A', 'L']),
  /** What the channel holds, in words. */
  holds: text,
  /** What its numbers are in, where every image of the kind shares them. */
  units: v.optional(text),
  /**
   * Its bytes as numbers: a byte `b` in a piece's `bytes` [first, last] stands for
   * `from + (to - from) * (b - first) / (last - first)`.
   */
  pieces: v.optional(
    v.array(
      v.strictObject({
        bytes: v.tuple([column('first', byte), column('last', byte)]),
        from: BOUND,
        to: BOUND,
      }),
    ),
  ),
  /** What each byte means, where the channel holds categories, not numbers. */
  categories: v.optional(v.record(v.pipe(v.string(), v.regex(/^\d{1,3}$/)), text)),
  /** The byte every pixel has: nothing to read. */
  constant: v.optional(byte),
  /** The channel, and its bytes, that mean this one holds no value at a pixel. */
  noData: v.optional(NO_DATA),
});

const IMAGE = v.strictObject({
  /**
   * How the files are named, from the index's folder: YYYY and MM a year and a month, a name in
   * angle brackets a field of the image's entry (`<file>` its whole name, `<id>` a part of it).
   */
  files: text,
  /** Where in the index the images' entries are: a list, or one object; `a[].b` is each `a`'s `b`. */
  of: v.optional(text),
  grid: v.variant('kind', [NODES, SECTION]),
  /** Each channel the images have, and what it holds. */
  channels: v.pipe(v.array(CHANNEL), v.minLength(1)),
  /** The channel, and its bytes, that mean a pixel holds no value in any channel. */
  noData: v.optional(NO_DATA),
  /**
   * Where one image holds several grids one under the other, the field of its entry that says
   * how many; the first is at the top.
   */
  stack: v.optional(text),
});

/** The `raster` field of an index whose files are images. */
export const RASTER = v.strictObject({
  /** Each kind of image the index lists. */
  images: v.pipe(v.array(IMAGE), v.minLength(1)),
});
