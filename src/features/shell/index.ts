/**
 * The page's shell (#451, #474): Full view, the layout that keeps the globe centred, the first
 * view, the reader's input and the notices. Outside this folder, import from
 * here only (#487).
 */

export { firstDraw } from './firstDraw';
export { openOverRegion } from './firstView';
export { followHistory } from './history';
export { foldForSky } from './hudFold';
export { listenForInput } from './input';
export { keepCentred } from './layout';
export { createNotices } from './notices';
export { createPanels } from './panels';
