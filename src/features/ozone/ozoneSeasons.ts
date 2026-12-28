/**
 * The pictures of the ozone surface (#804), two a season, each fetched from Histeclipse Earth the
 * first time one of its days is shown and kept: some 730 KB each, its 92 days one under the
 * other. Only the one shown and the one each side are kept, each 2.7 megabytes once read.
 */

import {
  openShellPictures,
  pictureDay,
  pictureFirsts,
  shellDayOf,
  shellField,
  type OzoneShell,
  type ShellDayOf,
  type ShellField,
  type ShellPictures,
} from '../../data/ozoneShell';
import type { Fetch } from '../../util/fetchJson';

/** A day's surface, and which day it is. */
export interface ShellDay {
  readonly of: ShellDayOf;
  readonly field: ShellField;
}

/** Read an image's pixels (RGBA bytes); null where the page cannot. */
export function imagePixels(image: HTMLImageElement): Uint8ClampedArray | null {
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (context === null) return null;
  context.drawImage(image, 0, 0);
  return context.getImageData(0, 0, canvas.width, canvas.height).data;
}

/** The most pictures kept read: the one shown and the one each side of it. */
const KEPT = 3;

/** Run `run` when the page has nothing better to do (a picture's decoding is a pause). */
export function whenIdle(run: () => void): void {
  if (typeof requestIdleCallback === 'function') requestIdleCallback(run, { timeout: 2000 });
  else setTimeout(run, 300);
}

type Pixels = Uint8ClampedArray;
type Read = (first: string) => Promise<Pixels | null>;

/** Read pictures from Histeclipse Earth: its list is asked for once, again only if it failed. */
export function earthPictures(fetchJson: Fetch): Read {
  let open: Promise<ShellPictures> | null = null;
  return async (first) => {
    open ??= openShellPictures(fetchJson);
    const picture = await open.catch((error: unknown) => {
      open = null;
      throw error;
    });
    return imagePixels(await picture(first));
  };
}

export interface OzoneSeasons {
  /**
   * The surface on a date once its picture has come, `'coming'` until then, `'failed'` if it
   * cannot be fetched (it is not asked for again until `retry`); null outside every season.
   */
  readonly day: (
    shell: OzoneShell,
    date: { readonly year: number; readonly month: number; readonly day: number },
  ) => ShellDay | 'coming' | 'failed' | null;
  /** Forget what failed, so it is asked for again when next shown. */
  readonly retry: () => void;
}

/**
 * Keeps the pictures. `arrived` hears when one comes, or cannot: the year's map is shown instead.
 *
 * Playing through a season, the next picture is asked for ahead, and the one before for playing
 * back, once the one shown is read and the page is idle (#819): so the fetch and the decoding do
 * not come as a stall at the turn of a picture. Should a day's picture still be coming, the
 * neighbouring one's last day shown stays, rather than the surface blinking out.
 */
export function ozoneSeasons(
  arrived: () => void,
  read: Read,
  later: (run: () => void) => void = whenIdle,
): OzoneSeasons {
  // By first day: there, still coming (null), or failed (false).
  const pictures = new Map<string, Pixels | null | false>();
  let firsts: readonly string[] = [];
  let focus = 0;
  let last: { readonly key: string; readonly at: number; readonly day: ShellDay } | null = null;

  /** The read pictures furthest from the one shown are let go. */
  function evict(): void {
    const away = (first: string): number => Math.abs(firsts.indexOf(first) - focus);
    const held = [...pictures].filter(([, each]) => each !== null && each !== false);
    held.sort(([a], [b]) => away(b) - away(a));
    for (const [first] of held.slice(0, Math.max(0, held.length - KEPT))) pictures.delete(first);
  }

  function ask(at: number): void {
    const first = firsts[at];
    if (first === undefined || pictures.has(first)) return;
    pictures.set(first, null);
    read(first).then(
      (pixels) => {
        pictures.set(first, pixels ?? false);
        evict();
        arrived();
        if (pixels === null || at !== focus) return;
        later(() => {
          ask(focus + 1);
          ask(focus - 1);
        });
      },
      () => {
        pictures.set(first, false);
        arrived();
      },
    );
  }

  return {
    day(shell, date) {
      const of = shellDayOf(shell, date);
      if (of === null) return null;
      if (firsts.length === 0) firsts = pictureFirsts(shell);
      const { first, day } = pictureDay(shell, of);
      focus = firsts.indexOf(first);
      ask(focus);
      const known = pictures.get(first);
      if (known === null || known === undefined)
        return last !== null && Math.abs(last.at - focus) === 1 ? last.day : 'coming';
      if (known === false) return 'failed';
      const key = `${first}:${String(day)}`;
      if (last?.key !== key)
        last = { key, at: focus, day: { of, field: shellField(shell, known, day) } };
      return last.day;
    },
    retry() {
      for (const [first, each] of pictures) if (each === false) pictures.delete(first);
    },
  };
}
