/** One registry for Explore, static guides and the crawler directory. */
import topics from './topics.json' with { type: 'json' };

export type Topic = keyof typeof topics;
export const themeIds = Object.keys(topics) as Topic[];
export const TOPICS = [...themeIds].sort((a, b) => topics[a].order - topics[b].order);
export const THEMES = topics;
