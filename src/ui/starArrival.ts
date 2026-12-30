import type { Quaternion } from 'three';
export interface NeighbourPose {
  readonly rotation: Quaternion;
  readonly lightYears: number;
  readonly scale: number;
  readonly x: number;
  readonly y: number;
}

/** The globe and system viewer render in separate WebGL contexts. Keep the last
 * approach pose until the new scene covers it. Only a visit from a star has one. */
export interface StarTrack {
  /** Move the original 3D camera instead of replaying a flight from the Sun. */
  readonly draw: (fraction: number, radius: number, tint?: string) => void;
  readonly returnToFigure: (pose?: NeighbourPose) => void;
}

export interface StarArrival {
  readonly track?: StarTrack;

  readonly x: number;
  readonly y: number;
  readonly release: () => void;
}

const pending = new WeakMap<Document, StarArrival>();

export function holdStar(page: Document, arrival: StarArrival): void {
  pending.get(page)?.release();
  pending.set(page, arrival);
}

export function takeStar(page: Document): StarArrival | undefined {
  const star = pending.get(page);
  pending.delete(page);
  return star;
}
