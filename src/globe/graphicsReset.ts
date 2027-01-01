/**
 * The browser can drop a page's graphics at any time: the computer slept, the graphics card was
 * short of memory, or its driver started again. It then gives them back empty. three.js sends its
 * maps and shapes again by itself, but not a picture drawn into a texture and kept there: whoever
 * keeps one has to draw it again.
 */

/** Runs `redo` each time the canvas in `container` has its graphics back; the answer stops that. */
export function afterGraphicsReset(container: HTMLElement, redo: () => void): () => void {
  const canvas = container.querySelector('canvas');
  canvas?.addEventListener('webglcontextrestored', redo);
  return () => canvas?.removeEventListener('webglcontextrestored', redo);
}
