import { type EarlyStageId, earlyGlow } from '../../deepTime/beforeLight';
import { element } from '../../ui/dom';

/**
 * Before the oldest light no light travelled far (#1954): the view is filled, everywhere, with
 * the glow of the stage picked, its colour and brightness from the model. Labelled as modelled.
 */
export function glowLayer(root: HTMLElement): (id: EarlyStageId | null) => void {
  const glow = element(
    'div',
    { class: 'before-light', hidden: '' },
    element('span', { class: 'before-light-label' }, 'Modelled: no light from here reaches us'),
  );
  root.append(glow);
  let shown: EarlyStageId | null = null;
  return (id: EarlyStageId | null) => {
    if (id === shown) return;
    shown = id;
    glow.hidden = id === null;
    if (id === null) return;
    const { colour, alpha } = earlyGlow(id);
    const [r, g, b] = colour.map((channel) => Math.round(channel * 255));
    // By style object, as the CSP asks.
    glow.style.backgroundColor = `rgb(${String(r)} ${String(g)} ${String(b)} / ${String(alpha)})`;
  };
}
