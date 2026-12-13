/** Labels drawn in the scene itself, as sprites: text on a transparent canvas. */

import { CanvasTexture, SRGBColorSpace } from 'three';

/** Room left of a label drawn from its left edge, for its shadow. */
const LEFT_MARGIN = 12;

/**
 * A short label on a transparent canvas, `width` wide and 128 pixels tall: centred, or from its
 * left edge (`left`), for a label that starts at a point.
 */
export function labelTexture(
  text: string,
  width = 512,
  colour = 'rgba(225, 235, 255, 0.95)',
  left = false,
): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = 128;
  const context = canvas.getContext('2d');
  if (context !== null) {
    context.font = '600 44px system-ui, sans-serif';
    context.textAlign = left ? 'left' : 'center';
    context.textBaseline = 'middle';
    context.shadowColor = 'rgba(0, 0, 0, 0.9)';
    context.shadowBlur = 8;
    context.fillStyle = colour;
    context.fillText(text, left ? LEFT_MARGIN : canvas.width / 2, canvas.height / 2);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}
