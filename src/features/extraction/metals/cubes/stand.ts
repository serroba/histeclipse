/**
 * Where the camera stands before a cube (#2075): far enough back that the whole cube fits the room
 * the panels leave, and which way to shift the picture so the cube is in the middle of that room.
 */

/** The view and what the panels cover of it at each side, pixels. */
export interface Room {
  readonly width: number;
  readonly height: number;
  readonly top: number;
  readonly bottom: number;
  readonly left: number;
  /** The panels themselves, left, top, right and bottom: no name goes under one. */
  readonly panels: readonly (readonly number[])[];
}

export interface Stand {
  /** How far back from the cube's middle, in its sides. */
  readonly back: number;
  /** How far the picture moves right and down, pixels. */
  readonly right: number;
  readonly down: number;
}

/** The camera's angle of view, top to bottom, degrees. */
export const VIEW_ANGLE = 42;
/** What has to fit, in the cube's sides: two faces seen from a corner, and names over them. */
const WIDE = 1.75;
const HIGH = 1.7;
/** The least share of the view taken as free, however much the panels cover. */
const LEAST = 0.25;

export function standFor({ width, height, top, bottom, left }: Omit<Room, 'panels'>): Stand {
  const freeHeight = Math.max(height - top - bottom, height * LEAST);
  const freeWidth = Math.max(width - left, width * LEAST);
  // Pixels a side takes from one side away.
  const perSide = height / (2 * Math.tan((VIEW_ANGLE * Math.PI) / 360));
  return {
    back: perSide * Math.max(HIGH / freeHeight, WIDE / freeWidth),
    right: (width - freeWidth) / 2,
    down: top + freeHeight / 2 - height / 2,
  };
}
