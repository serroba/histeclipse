/**
 * The row over the time bar that says what is in the Galaxy, on a phone (#2322): black holes,
 * nebulae, arms and planets. A tap on one opens it: that kind stands out in the Galaxy
 * (`topicLight.ts`) and its names line up over the row, where "Beyond the Milky Way" was. Another
 * tap closes it. Opening one moves neither the camera nor the time; a tap on a name goes there.
 *
 * A name is a pick, as its label in the Galaxy is (`galaxy:perseus`), but a nebula's, which
 * `nebulaMarkers.ts` opens from the Galaxy it holds.
 */

import { BLACK_HOLE_COUNT } from '../../astro/blackHoleNames';
import { ARMS } from '../../astro/milkyWay';
import type { LayerFactory } from '../../globe/layerHost';
import type { GalaxyTopic } from '../../state/slices/galaxy';
import type { ViewState } from '../../state/viewState';
import { element } from '../../ui/dom';
import type { FeatureContext } from '../feature';
import { nebulae } from '../nebulae';
import type { GalaxyInput } from './galaxyLayer';
import { topicAt, type TopicShown } from './topicLight';
import './galaxyTopics.css';

/** Where the names of every kind at once do not fit: phones held upright. */
const PHONE = '(max-width: 600px)';

interface Name {
  readonly text: string;
  /** Its whole name, where the row's is shorter. */
  readonly whole?: string;
  readonly to: Readonly<Record<'data-pick', string>> | Readonly<Record<'data-nebula', string>>;
}

interface Topic {
  readonly id: GalaxyTopic;
  readonly label: string;
  readonly count?: number;
  readonly names: readonly Name[];
}

const pick = (text: string, id: string, whole?: string): Name => ({
  text,
  to: { 'data-pick': `galaxy:${id}` },
  ...(whole !== undefined && { whole }),
});

/** With Sagittarius A*, the one no star left. */
const HOLES = BLACK_HOLE_COUNT + 1;

/** Systems with planets the reader may have heard of, by Hipparcos number, the nearest first. */
export const KNOWN_SYSTEMS = [
  { hip: 70890, name: 'Proxima Centauri' },
  { hip: 8102, name: 'Tau Ceti' },
  { hip: 113357, name: '51 Pegasi' },
  { hip: 114189, name: 'HR 8799' },
] as const;

/** The Galaxy's nebulae, the best known first. */
const NEBULAE = ['pillars', 'lagoon', 'carina', 'hh47'].flatMap(
  (id) => nebulae.find((nebula) => nebula.id === id) ?? [],
);

const TOPICS: readonly Topic[] = [
  {
    id: 'black-holes',
    label: 'Black holes',
    count: HOLES,
    names: [
      pick('Sagittarius A*', 'centre'),
      pick('Gaia BH1', 'gaia-bh1'),
      pick('Cygnus X-1', 'cygnus-x1'),
      pick(`All ${String(HOLES)} ›`, 'black-holes'),
    ],
  },
  {
    id: 'nebulae',
    label: 'Nebulae',
    count: NEBULAE.length,
    names: NEBULAE.map(({ id, name }) => ({
      text: name.replace(/ Nebula$/, ''),
      whole: name,
      to: { 'data-nebula': id },
    })),
  },
  {
    id: 'arms',
    label: 'Arms',
    count: ARMS.length,
    names: ARMS.map(({ id, name }) => pick(name.replace(/ arm$/, ''), id, name)),
  },
  {
    id: 'planets',
    label: 'Planets',
    names: [
      pick('Nearby systems ›', 'nearby'),
      ...KNOWN_SYSTEMS.map(({ hip, name }) => pick(name, `system-${String(hip)}`)),
    ],
  },
];

function nameButton({ text, whole, to }: Name): HTMLButtonElement {
  return element(
    'button',
    { type: 'button', ...to, ...(whole !== undefined && { 'aria-label': whole }) },
    text,
  );
}

/** The row and, with a topic open, its names; null takes both away. */
export function galaxyTopics(
  choose: (topic: GalaxyTopic | null) => void,
): LayerFactory<TopicShown | null> {
  return (host) => {
    let topic: TopicShown | null = null;
    let shown: TopicShown | null = null;
    const buttons = TOPICS.map(({ id, label, count }) => {
      const button = element(
        'button',
        { type: 'button', 'data-topic': id, 'aria-pressed': 'false' },
        label,
        ...(count === undefined ? [] : [' ', element('b', {}, String(count))]),
      );
      button.addEventListener('click', () => {
        choose(topic === id ? null : id);
      });
      return button;
    });
    const names = element('div', { class: 'galaxy-topic-names', role: 'group', hidden: '' });
    const root = element(
      'div',
      { class: 'galaxy-topics', hidden: '' },
      element(
        'div',
        { class: 'galaxy-topic-row', role: 'group', 'aria-label': 'What to see in the Galaxy' },
        ...buttons,
      ),
      names,
    );
    host.container.append(root);
    host.pickable(names);

    /** Shown while the Galaxy is seen as a whole: laid out again only when the topic changes. */
    function place(): void {
      const now = topicAt(topic, host.camera.position.length());
      if (now === shown) return;
      shown = now;
      root.hidden = now === null;
      // What else stands there makes room by it: the way beyond, and the zoom rail.
      if (now === null) delete host.container.dataset['topics'];
      else host.container.dataset['topics'] = now;
      const open = TOPICS.find(({ id }) => id === now);
      for (const button of buttons)
        button.setAttribute('aria-pressed', String(button.dataset['topic'] === now));
      names.hidden = open === undefined;
      names.replaceChildren(...(open?.names ?? []).map(nameButton));
      names.setAttribute('aria-label', open?.label ?? '');
      names.scrollLeft = 0;
    }
    host.afterRender(place);
    return {
      update(next) {
        topic = next;
        place();
        host.requestRender();
      },
    };
  };
}

/**
 * The row, on phones alone: what the Galaxy shows, with the topic open added to it. There is none
 * on a visit to one of its parts, in deep time, or before the Galaxy had formed.
 */
export function topicsOnPhones(
  context: FeatureContext<'cards'>,
): <Space extends GalaxyInput>(
  state: ViewState,
  space: Space | null,
) => (Space & { readonly topic: TopicShown | null }) | null {
  const phone = window.matchMedia(PHONE);
  phone.addEventListener('change', () => {
    context.refresh();
  });
  const row = context.globe.addLayer(
    galaxyTopics((topic) => {
      context.change((state) => ({ ...state, topic }));
    }),
  );
  return (state, space) => {
    const whole = space?.nebulae === true && state.close === null && (space.formed ?? 1) >= 0.9;
    const topic = phone.matches && whole ? (state.topic ?? 'rest') : null;
    row.update(topic);
    return space && { ...space, topic };
  };
}
