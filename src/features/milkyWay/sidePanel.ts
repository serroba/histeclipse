/**
 * The Galaxy's side panel, beside the globe on a wide screen: what a phone's drawer is there
 * (`galaxyTopics.ts`, #2333, #2343). While the Galaxy is seen whole it stands as its row of
 * buttons alone, as the drawer's row does. A button opens "Where am I?", the Galaxy face on with
 * the Sun's place in words, or a topic: its key, what its pattern means, its list and whom to
 * credit. That kind then stands out in the Galaxy (`topicLight.ts`); the same button shuts it.
 * A click on the Galaxy lists what is there under "Here" (`galaxyHere.ts`). Picking moves neither
 * the camera nor the time. Among today’s stars a shorter row explains the marks there.
 */

import type { LayerFactory } from '../../globe/layerHost';
import type { GalaxyTopic } from '../../state/slices/galaxy';
import { withLayer, type ViewState } from '../../state/viewState';
import { formatMa } from '../../time/format';
import { element } from '../../ui/dom';
import { joinGlobePanels } from '../../ui/globePanels';
import type { FeatureContext } from '../feature';
import { drawerBody } from './drawerBody';
import { DRAWER_TOPICS } from './drawerTopics';
import type { GalaxyView } from './galaxyPanel';
import { insideGalaxy, type DrawerShown } from './galaxyTopics';
import { markNearby, nearbyTopic } from './topicRow';
import { topicAt, WHOLE_FROM, type TopicShown } from './topicLight';
import './galaxyTopics.css';

/**
 * What the panel shows: the map's `view` (null with the layer off), the topic open, and what the
 * Galaxy seen whole has in force (`topicLight.ts`); null where it is not seen whole.
 */
export interface PanelShown extends Pick<
  DrawerShown,
  'holes' | 'load' | 'want' | 'colourBy' | 'here' | 'stars' | 'lit'
> {
  readonly view: GalaxyView | null;
  readonly topic: GalaxyTopic | null;
  readonly whole: TopicShown | null;
  /** Today’s neighbourhood is available when the camera comes in past the whole Galaxy. */
  readonly inside?: boolean;
}

/** What the panel has open: a topic, the map, what a click found, or its row alone (`rest`). */
export type PanelOpen = GalaxyTopic | 'where' | 'here' | 'rest';

/**
 * What is open at this distance from Earth. The row follows the camera in among today’s stars.
 */
export function panelOpen(next: PanelShown | null, distance: number): PanelOpen | null {
  if (next === null) return null;
  const whole = topicAt(next.whole, distance);
  if (next.inside === true && distance <= WHOLE_FROM) {
    if (nearbyTopic(next.topic)) return next.topic;
    return next.view === null ? 'rest' : 'where';
  }
  if (whole === null && next.view === null) return null;
  if (whole === 'rest' && (next.here ?? null) !== null) return 'here';
  if (next.topic !== null) return next.topic;
  return next.view === null ? 'rest' : 'where';
}

/** What the panel's buttons do. */
interface PanelDoes {
  /** Open a topic, or shut the one open with null. */
  readonly choose: (topic: GalaxyTopic | null) => void;
  /** Open or shut the map. */
  readonly where: (open: boolean) => void;
  readonly pickHole: (key: string) => void;
  readonly pickArm: (arm: string | null) => void;
  readonly beyond: () => void;
}

function pick(id: string, label: string, open: () => void): HTMLButtonElement {
  const button = element(
    'button',
    { type: 'button', 'data-topic': id, 'aria-pressed': 'false', 'aria-expanded': 'false' },
    label,
  );
  button.addEventListener('click', open);
  return button;
}

/** The panel's parts: its row of buttons, the words under it, and the way beyond. */
function parts(does: PanelDoes, open: () => PanelOpen | null, shut: () => void) {
  const buttons = [
    pick('where', 'Where am I?', () => {
      const was = open();
      // What a click found gives way to the map, as it does to a topic.
      if (was === 'here') shut();
      does.where(was !== 'where');
    }),
    ...DRAWER_TOPICS.map(({ id, label }) =>
      pick(id, label, () => {
        does.choose(open() === id ? null : id);
      }),
    ),
  ];
  const body = drawerBody({
    close: shut,
    // The panel is as tall as what it holds: there is nothing to expand.
    resize: () => undefined,
    pickHole: does.pickHole,
    pickArm: does.pickArm,
    choose: does.choose,
  });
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
  return { root, buttons, body };
}

/** Whether the panel is there to read, told by the panel once it is made. */
export interface PanelStands {
  seen: () => boolean;
}

/** The panel; null takes it away. */
export function galaxyPanel(
  does: PanelDoes,
  stands: PanelStands = { seen: () => false },
): LayerFactory<PanelShown | null> {
  return (host) => {
    let input: PanelShown | null = null;
    let at: PanelOpen | null = null;
    let nearby = false;
    const shut = (): void => {
      if (at === 'here') input?.here?.close();
      else if (at === 'where') does.where(false);
      else does.choose(null);
    };
    const { root, buttons, body } = parts(does, () => at, shut);
    joinGlobePanels(host.container, root, 6);
    host.pickable(root);
    // Folded to its name, or the whole column to its grip, it has nothing to read.
    stands.seen = () => at !== null && root.closest('.is-folded') === null;

    /** The open one's words, under the row with its button pressed. */
    function fill(next: PanelShown, open: PanelOpen): void {
      root.dataset['open'] = open;
      body.root.hidden = open === 'rest';
      for (const button of buttons) {
        markNearby(button, nearby);
        const pressed = String(button.dataset['topic'] === open);
        button.setAttribute('aria-pressed', pressed);
        button.setAttribute('aria-expanded', pressed);
      }
      const topic = DRAWER_TOPICS.find(({ id }) => id === open);
      const found = next.here?.found;
      if (open === 'here' && found !== undefined) body.here(found);
      else if (open === 'where' && next.view !== null) body.where(next.view);
      else if (topic !== undefined) body.fill(topic, { ...next, topic: topic.id }, nearby);
    }
    /** Laid out again when what is shown changes, or with `fresh` words for the same. */
    function place(fresh: boolean): void {
      const distance = host.camera.position.length();
      const open = panelOpen(input, distance);
      const among = input?.inside === true && distance <= WHOLE_FROM;
      if (!fresh && open === at && nearby === among) return;
      nearby = among;
      at = open;
      root.hidden = open === null;
      host.container.toggleAttribute('data-galaxy-panel', open !== null);
      if (input !== null && open !== null) fill(input, open);
    }
    // The camera comes out to the whole Galaxy, or goes in among its stars.
    host.afterRender(() => {
      place(false);
    });
    return {
      update(next) {
        input = next;
        place(true);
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

/** The Galaxy's panel beside the globe, as the Milky Way's feature has it (`index.ts`). */
export interface PanelBeside {
  /** The map's view of `state`, which a phone's drawer shows in the panel's place. */
  readonly view: (state: ViewState) => GalaxyView | null;
  /** Show `state`, with what the Galaxy seen `whole` has in force; null where it is not. */
  readonly show: (state: ViewState, whole: TopicShown | null) => void;
  /** The same again, with what has changed beside the state: a file come, a click's finds. */
  readonly again: () => void;
  /** Open the black holes' whole list in the panel: false where there is no panel to open. */
  readonly browse: () => boolean;
}

export function panelBeside(
  context: FeatureContext,
  does: Pick<PanelDoes, 'pickArm' | 'beyond'> & {
    /** What goes to a black hole picked: made after the panel, so asked for when needed. */
    readonly travel: () => { pick(key: string): void };
  },
  now: () => Pick<DrawerShown, 'holes' | 'load' | 'want' | 'here' | 'stars'> & {
    readonly phone: boolean;
    readonly picked: string | null;
  },
): PanelBeside {
  const stands: PanelStands = { seen: () => false };
  const panel = context.globe.addLayer(
    galaxyPanel(
      {
        pickArm: does.pickArm,
        beyond: does.beyond,
        pickHole: (key) => {
          does.travel().pick(key);
        },
        choose: (topic) => {
          context.change((state) => ({ ...state, topic }));
        },
        where: (open) => {
          context.change((state) => ({
            ...state,
            topic: open ? null : state.topic,
            layers: withLayer(state.layers, 'milkyWay', open),
          }));
        },
      },
      stands,
    ),
  );
  let last: { readonly state: ViewState; readonly whole: TopicShown | null } | null = null;
  function again(): void {
    if (last === null) return;
    const { phone, picked, ...rest } = now();
    const { topic, colourBy, lit, outflow } = last.state;
    const view = panelView(last.state, picked);
    // A wind drawn on the Galaxy has the view to itself (`windComparison.ts`).
    const shown = !phone && outflow === null && (view !== null || last.whole !== null);
    const inside = last.whole !== null && insideGalaxy(last.state);
    panel.update(shown ? { view, topic, whole: last.whole, inside, colourBy, lit, ...rest } : null);
  }
  return {
    view: (state) => panelView(state, now().picked),
    show(state, whole) {
      last = { state, whole };
      again();
    },
    again,
    browse() {
      if (!stands.seen()) return false;
      context.change((state) => ({ ...state, topic: 'black-holes' }));
      return true;
    },
  };
}
