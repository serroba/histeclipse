/** Where the tour's bubble goes beside the control it rings (#1556, #1593). */

const MARGIN = 12;
const GAP = 12;

/**
 * Where the bubble goes beside `target`: under it when there is room, else above it; a control
 * too tall for either (the rail at the screen's side, #1593) has it beside, on the side with
 * room. Kept inside the window, and when nothing fits, under or over it as before.
 */
export function placeBubble(
  target: { top: number; bottom: number; left: number; width: number },
  bubble: { width: number; height: number },
  view: { width: number; height: number },
): { left: number; top: number } {
  const below = target.bottom + GAP;
  const above = target.top - GAP - bubble.height;
  const fitsBelow = below + bubble.height <= view.height - MARGIN;
  const fitsAbove = above >= MARGIN;
  if (!fitsBelow && !fitsAbove) {
    const beside = besideOf(target, bubble, view);
    if (beside !== null) return beside;
  }
  const top =
    fitsBelow || !fitsAbove ? Math.min(below, view.height - MARGIN - bubble.height) : above;
  const centred = target.left + target.width / 2 - bubble.width / 2;
  const left = Math.min(Math.max(centred, MARGIN), view.width - MARGIN - bubble.width);
  return { left: Math.max(left, MARGIN), top: Math.max(top, MARGIN) };
}

/** The bubble to the left or right of `target`, level with its middle, if one side has room. */
function besideOf(
  target: { top: number; bottom: number; left: number; width: number },
  bubble: { width: number; height: number },
  view: { width: number; height: number },
): { left: number; top: number } | null {
  const right = target.left + target.width;
  const roomLeft = target.left - GAP - MARGIN;
  const roomRight = view.width - right - GAP - MARGIN;
  if (Math.max(roomLeft, roomRight) < bubble.width) return null;
  const middle = (target.top + target.bottom) / 2 - bubble.height / 2;
  const top = Math.max(MARGIN, Math.min(middle, view.height - MARGIN - bubble.height));
  return {
    left: roomLeft >= roomRight ? target.left - GAP - bubble.width : right + GAP,
    top,
  };
}
