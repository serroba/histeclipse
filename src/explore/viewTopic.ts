import { activeLayers } from '../state/activeLayers';
import { LAYER_GROUPS } from '../state/layerCatalog';
import { atPlanetScale, type Layer, type ViewState } from '../state/viewState';
import { destinationById, type Destination, type Topic } from './destinations';
import { groupTopic } from './subjects';

interface Suggestion {
  topic: Topic;
  /** An existing view whose question fits this particular subject. */
  first?: string | undefined;
}

const QUESTION_FOR: Partial<Record<Layer, string>> = {
  spacecraft: 'space-age',
  telescopes: 'great-telescopes',
  milkyWay: 'cosmic-web',
  empires: 'states-and-empires',
  genomes: 'ancient-dna',
  ozone: 'ozone-hole',
  temperature: 'hothouse-earth',
  boundaries: 'planetary-boundaries',
  horses: 'horse-tooth',
  grasslands: 'horse-tooth',
  dinosaurs: 'rex-family',
  snowball: 'snowball-evidence',
};

/** Only use layers drawing here. If they agree on a topic, but not a subject, keep its usual order. */
function layerSuggestion(state: ViewState): Suggestion | undefined {
  const drawing = new Set(
    activeLayers(state)
      .filter((layer) => layer.draws)
      .map((layer) => layer.layer),
  );
  const groups = LAYER_GROUPS.filter((group) => group.layers.some(({ id }) => drawing.has(id)));
  const [group, other] = groups;
  if (!group || other) return undefined;
  const topic = groupTopic(group.name);
  const [single] = drawing;
  const first = drawing.size === 1 && single ? QUESTION_FOR[single] : undefined;
  return topic && { topic, first };
}

function suggest(state: ViewState): Suggestion | undefined {
  if (state.investigation) return { topic: 'people' };
  const lunarView = ['moon-from-earth', 'earth-from-moon', 'earthrise'].includes(state.view);
  if (state.focus === 'moon' || lunarView) return { topic: 'space', first: 'moon-landings' };
  if (
    state.mode === 'sky' ||
    state.focus !== 'earth' ||
    state.view !== 'free' ||
    atPlanetScale(state)
  )
    return { topic: 'space', first: state.layers.has('milkyWay') ? 'cosmic-web' : undefined };
  if ([state.life, state.finds, state.lineages, state.comparison].some(Boolean))
    return { topic: 'life' };
  if (state.layers.size) return layerSuggestion(state);
  if (state.ma !== null) return { topic: state.deepScale === 'ice' ? 'climate' : 'earth' };
  return undefined;
}

/** Arrivals shared between topics keep the tab the reader used to get there. */
function arrival(destination: Destination, topic: Topic): Suggestion {
  return { topic: destination.topics.includes(topic) ? topic : (destination.topics[0] ?? topic) };
}

/** Consult the view on opening only. Once a reader picks a tab, keep it until the context changes. */
export function topicOnOpen(view?: () => ViewState) {
  let previous: Destination | string | undefined;
  return (topic: Topic, current: string | null): Suggestion => {
    const state = view?.();
    const id = state ? state.explore : current;
    const destination = id === null ? undefined : destinationById(id);
    const hint = state && !destination ? suggest(state) : undefined;
    const key = destination ?? hint?.first ?? hint?.topic;
    if (key === previous) return { topic, first: hint?.first };
    previous = key;
    if (destination) return arrival(destination, topic);
    return hint ?? { topic };
  };
}
