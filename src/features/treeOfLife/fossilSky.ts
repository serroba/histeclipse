import { isGenus, type Lineages, type Lineage } from '../../data/lineages';
import { element } from '../../ui/dom';
import { elementAt } from '../../util/arrays';
import { createDepthView, type EvidenceSources } from './depthView';
import { createSkyClock } from './skyClock';
import './fossilSky.css';

type PickFossil = (lines: Lineages, node: Lineage, ma: number) => void;

interface Moment {
  lineages: Lineages;
  picked: number;
  site: number | undefined;
  at: number;
  whole: boolean;
}

export function createFossilSky(
  pick: PickFossil,
  seek: (ma: number) => void,
  sources?: EvidenceSources,
): {
  root: HTMLElement;
  dismiss(): boolean;
  stop(): void;
  visible(raised: boolean): void;
  show(lineages: Lineages, node: Lineage, at: number, site: number | undefined): void;
} {
  let now: Moment | undefined;
  const clock = createSkyClock(seek);
  const scope = element('button', { type: 'button', class: 'sky-scope' });
  const depth = createDepthView(select, { sky: true, sources });
  depth.root.hidden = false;
  const root = element('div', { class: 'fossil-sky', hidden: '' }, depth.root, scope, clock.root);
  function select(index: number, ma?: number) {
    if (!now || root.hidden !== false) return;
    const node = elementAt(now.lineages.nodes, index);
    clock.stop();
    if (!isGenus(node)) now = { ...now, whole: false };
    pick(now.lineages, node, ma ?? now.at);
  }
  function draw() {
    if (root.hidden === false && now && root.clientWidth > 0) depth.draw(now);
  }
  new ResizeObserver(draw).observe(root);
  function render() {
    if (root.hidden !== false || !now) return;
    const { lineages, picked, at, whole } = now;
    const node = elementAt(lineages.nodes, picked);
    const crown = depth.prepare(now);
    scope.hidden = !isGenus(node) && node.index === 0;
    const label = whole ? (isGenus(node) ? 'Family' : 'Subgroup') : 'Whole group';
    if (scope.textContent !== label) scope.textContent = label;
    clock.show(crown.oldest, crown.youngest, at);
    draw();
  }
  scope.addEventListener('click', () => {
    if (!now) return;
    clock.stop();
    now = { ...now, whole: !now.whole };
    render();
  });
  return {
    root,
    dismiss: depth.dismiss,
    stop: clock.stop,
    visible(raised: boolean) {
      if (raised === (root.hidden === false)) return;
      root.hidden = !raised;
      if (raised) render();
      else {
        depth.dismiss();
        clock.stop();
      }
    },
    show(lineages: Lineages, node: Lineage, at: number, site: number | undefined) {
      const whole = now?.lineages === lineages ? now.whole : true;
      now = { lineages, picked: node.index, at, whole, site };
      render();
    },
  };
}
