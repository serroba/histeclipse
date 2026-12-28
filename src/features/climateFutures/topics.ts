/**
 * The year's page by topic (#2404): seven of them, one shown at a time, in place of eleven rows
 * that each had to be opened to see what they held. The place comes first. Each of the others
 * answers a question, which the place asks at its foot and the topic repeats at its head.
 */

export const TOPICS = [
  { id: 'here', name: 'Here' },
  {
    id: 'heat',
    name: 'Heat',
    asks: 'How hot will days and nights get?',
    holds: 'heatwaves, hot nights, health, the world’s warming',
  },
  {
    id: 'water',
    name: 'Water',
    asks: 'More floods, or more drought?',
    holds: 'rain, drought, rivers, storms',
  },
  {
    id: 'food',
    name: 'Food',
    asks: 'What happens to harvests and fishing?',
    holds: 'crop yields, fish catches',
  },
  {
    id: 'sea',
    name: 'Sea and ice',
    asks: 'How far will the sea rise?',
    holds: 'oceans, snow and ice, sea level, floods at the coast',
  },
  {
    id: 'life',
    name: 'Living things',
    asks: 'What happens to forests, reefs and wildlife?',
    holds: 'forests, fire, frozen ground, coral reefs, habitats',
  },
  {
    id: 'stories',
    name: 'Stories',
    asks: 'What does it mean for people?',
    holds: 'heat and work, London’s plan, the cost, cooling again',
  },
] as const;

export type TopicId = (typeof TOPICS)[number]['id'];

/** A topic that answers a question: every one but the place itself. */
export type Asked = Exclude<(typeof TOPICS)[number], { readonly id: 'here' }>;

/** The topics the place leads on to, in the row's order. */
export const ASKED: readonly Asked[] = TOPICS.filter(
  (topic): topic is Asked => topic.id !== 'here',
);

/** The topics whose rows are the place's own subjects, read at the pin on the path picked. */
export type PlaceTopic = Exclude<TopicId, 'here' | 'stories'>;

/** The topic a page opens on. */
export const FIRST_TOPIC: TopicId = 'here';
