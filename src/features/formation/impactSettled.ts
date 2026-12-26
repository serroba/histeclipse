/**
 * What a simulated impact (`impactRun.ts`) leaves in orbit, followed on from where the run ends:
 * each piece goes on as the drawn ones do (`impactModel.ts`), falling back, spreading, or
 * gathering into the Moon.
 *
 * A simulated impact this coarse may leave a clump in orbit. What becomes of one depends on how
 * fine the simulation is; in the finest it can be the Moon, made at once (Kegerreis et al. 2022).
 * Here it goes the way the classic case has the debris go: drawn shearing out round Earth into the
 * disc, which the Moon then gathers from.
 *
 * Pure.
 */

import type { Hit } from '../../deepTime/theia';
import { hash, logShare, smooth } from './impactEasing';
import { pieceAt, ROCHE, type Piece, type PieceMoment } from './impactModel';
import type { ImpactRun } from './impactRun';

/** The first day, over which drawn debris is still being flung out; these pieces already are. */
const DAY = 86_400;
/** Orbits further in go round faster, shearing a clump out all the way round by then. */
const SHEARED = 3 * DAY;
/** Pieces nearer each other than this, Earth radii, glow as one: dimmed so as not to blind. */
const CROWD = 0.35;
/** Collisions round the orbits off and flatten the disc by then, seconds after the impact. */
const CALM = 5 * DAY;

/** A piece left in orbit: which particle it was, and how far out the run left it. */
export interface Settled extends Piece {
  readonly index: number;
  readonly from: number;
  /** How far round it shears from its place in a clump, radians. */
  readonly shear: number;
  /** How bright it starts, 0 to 1: less in a crowd. */
  readonly bright: number;
}

/** The pieces `run` leaves in orbit, an even share of them, at most `most`. */
export function settledPieces(run: ImpactRun, most: number): readonly Settled[] {
  const orbiting = Array.from(run.settles.keys()).filter((index) => (run.settles[index] ?? 0) > 0);
  const skip = Math.max(1, orbiting.length / most);
  const last = 3 * run.count * (run.times.length - 1);
  const chosen = Array.from(
    { length: Math.min(most, orbiting.length) },
    (_, k) => orbiting[Math.floor(k * skip)] ?? 0,
  );
  const places = chosen.map((index) => run.places.subarray(last + 3 * index, last + 3 * index + 3));
  return chosen.map((index, k) => {
    const [x = 0, y = 0, z = 0] = places[k] ?? [];
    const crowd = places.filter(
      ([a = 0, b = 0, c = 0]) => Math.hypot(a - x, b - y, c - z) < CROWD,
    ).length;
    const r = run.settles[index] ?? 0;
    return {
      index,
      from: Math.hypot(x, z),
      r,
      angle: Math.atan2(-z, x),
      y,
      // Inside the Roche limit, as many fall back as spread out.
      fate: r >= ROCHE ? 'moon' : hash(index, 4) < 0.5 ? 'falls' : 'spreads',
      fling: 0,
      delay: hash(index, 6),
      shear: 2 * Math.PI * (hash(index, 7) - 0.5) * Math.min(1, crowd / 20),
      bright: Math.min(1, 6 / crowd),
    };
  });
}

/** Where a piece is at `seconds`, the run having ended at `end`, `played` seconds of play ago. */
export function settledAt(
  piece: Settled,
  seconds: number,
  played: number,
  end: number,
  hit: Hit,
): PieceMoment | null {
  const calm = smooth(logShare(seconds, end, CALM));
  const r = piece.from + (piece.r - piece.from) * calm;
  const sheared = smooth(logShare(seconds, end, SHEARED));
  const flat = {
    ...piece,
    r,
    y: piece.y * (1 - 0.8 * calm),
    angle: piece.angle + piece.shear * sheared,
  };
  const at = pieceAt(flat, Math.max(seconds, DAY + 1), played, hit);
  if (at === null) return null;
  return { ...at, opacity: at.opacity * (piece.bright + (1 - piece.bright) * sheared) };
}
