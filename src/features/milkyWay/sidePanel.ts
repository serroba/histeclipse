/**
 * The Galaxy's side panel, beside the globe on a wide screen while the Milky Way layer is on.
 * It holds what a phone's drawer holds (`galaxyTopics.ts`, #2333): "Where am I?", the Galaxy face
 * on with the Sun's place in words, and each topic's key, what its pattern means, its list and
 * whom to credit. A row of buttons picks which; picking moves neither the camera nor the time.
 */

import type { LayerFactory } from '../../globe/layerHost';
import type { GalaxyTopic } from '../../state/slices/galaxy';
import type { ViewState } from '../../state/viewState';
import { formatMa } from '../../time/format';
import { element } from '../../ui/dom';
import { joinGlobePanels } from '../../ui/globePanels';
import type { FeatureContext } from '../feature';
import { drawerBody } from './drawerBody';
import { DRAWER_TOPICS } from './drawerTopics';
import type { GalaxyView } from './galaxyPanel';
import type { DrawerShown } from './galaxyTopics';
import './galaxyTopics.css';

/** What the panel shows: the map's view, the topic open (null for the map), the black holes. */
interface PanelShown
  extends GalaxyView, Pick<DrawerShown, 'holes' | 'load' | 'want' | 'colourBy' | 'stars' | 'lit'> {
  readonly topic: GalaxyTopic | null;
}

/** What the panel's buttons do. */
interface PanelDoes {
  /** Open a topic, or the map with null. */
  readonly choose: (topic: GalaxyTopic | null) => void;
  readonly pickHole: (key: string) => void;
  readonly pickArm: (arm: string | null) => void;
  readonly beyond: () => void;
}

function pick(id: string, label: string, open: () => void): HTMLButtonElement {
  const button = element(
    'button',
    { type: 'button', 'data-topic': id, 'aria-pressed': 'false' },
    label,
  );
  button.addEventListener('click', open);
  return button;
}

/** The panel; null takes it away. */
function galaxyPanel(does: PanelDoes): LayerFactory<PanelShown | null> {
  return (host) => {
    const buttons = [
      pick('where', 'Where am I?', () => {
        does.choose(null);
      }),
      ...DRAWER_TOPICS.map(({ id, label }) =>
        pick(id, label, () => {
          does.choose(id);
        }),
      ),
    ];
    const body = drawerBody({
      close: () => {
        does.choose(null);
      },
      // The panel is as tall as what it holds: there is nothing to expand.
      resize: () => undefined,
      pickHole: does.pickHole,
      pickArm: does.pickArm,
      choose: does.choose,
    });
    body.root.hidden = false;
    // The id is the drawer's, which its row names as what it opens.
    body.root.removeAttribute('id');
    // Shown where a sheet takes the zoom's place, and its way out with it (#2337).
    const beyond = element(
      'button',
      { type: 'button', class: 'galaxy-pick galaxy-beyond' },
      'Beyond the Milky Way',
    );
    beyond.addEventListener('click', does.beyond);
    const root = element(
      'section',
      { class: 'galaxy-panel', 'aria-label': 'The Milky Way', hidden: '' },
      element(
        'div',
        {
          class: 'galaxy-panel-topics',
          role: 'group',
          'aria-label': 'What to read about the Galaxy',
        },
        ...buttons,
      ),
      body.root,
      beyond,
    );
    joinGlobePanels(host.container, root, 6);
    host.pickable(root);
    return {
      update(next) {
        root.hidden = next === null;
        host.container.toggleAttribute('data-galaxy-panel', next !== null);
        if (next === null) return;
        const open = next.topic ?? 'where';
        for (const button of buttons)
          button.setAttribute('aria-pressed', String(button.dataset['topic'] === open));
        const topic = DRAWER_TOPICS.find(({ id }) => id === next.topic);
        if (topic === undefined) body.where(next);
        else body.fill(topic, { ...next, topic: next.topic });
      },
    };
  };
}

/** What the map shows of `state`; null with the layer off, or on the flat map. */
function panelView(state: ViewState, picked: string | null): GalaxyView | null {
  if (!state.layers.has('milkyWay') || state.mode !== 'globe') return null;
  const { ma } = state;
  return {
    picked,
    visiting: state.galactic ?? state.centre ?? state.focus,
    past: ma === null || ma === 0 ? null : { ma, when: formatMa(ma) },
  };
}

/**
 * The panel beside the globe: the returned function shows `state` in it,
 * and gives back the map's view, which a phone's drawer shows in the panel's place.
 */
export function panelBeside(
  context: FeatureContext,
  does: Pick<PanelDoes, 'pickArm' | 'beyond'> & {
    /** What goes to a black hole picked: made after the panel, so asked for when needed. */
    readonly travel: () => { pick(key: string): void };
  },
  now: () => Pick<DrawerShown, 'holes' | 'load' | 'want' | 'stars'> & {
    readonly phone: boolean;
    readonly picked: string | null;
  },
): (state: ViewState) => GalaxyView | null {
  const panel = context.globe.addLayer(
    galaxyPanel({
      pickArm: does.pickArm,
      beyond: does.beyond,
      pickHole: (key) => {
        does.travel().pick(key);
      },
      choose: (topic) => {
        context.change((state) => ({ ...state, topic }));
      },
    }),
  );
  return (state) => {
    const { phone, picked, ...holes } = now();
    const map = panelView(state, picked);
    const { topic, colourBy, lit } = state;
    panel.update(map === null || phone ? null : { ...map, topic, colourBy, lit, ...holes });
    return map;
  };
}
