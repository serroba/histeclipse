import type { LifeStory } from '../../state/viewState';
import type { PartContext } from '../part';
import { openAustralianMuseums } from '../../ui/australianMuseums';
import { createLifeCard, type LifeCard } from './card';
import type { LifeFiles } from './files';
import type { Mark } from './marks';
import { storyFor } from './names';

interface Hub {
  readonly preview: (name: string) => HTMLElement;
  context: PartContext;
  files: LifeFiles;
  picked: Mark | null;
  tell: (life: LifeStory) => void;
  goTo: (ma: number, where: { latitude: number; longitude: number }) => void;
  again: () => void;
}

export function collections(hub: Hub, query: string, close: () => void): void {
  const stories = hub.files.all().then((groups) => {
    const found = new Map<string, () => void>();
    const seen = new Set<string>();
    for (const data of groups) {
      for (const node of data.nodes) {
        if (node.rank !== 'genus' || !node.sites.length) continue;
        if (seen.has(node.name)) found.delete(node.name);
        else
          found.set(node.name, () => {
            close();
            hub.tell({ group: data.id, ...storyFor(data, node) });
          });
        seen.add(node.name);
      }
    }
    return found;
  });
  openAustralianMuseums(hub.context, query, stories);
}

export function cardOf(hub: Hub): LifeCard {
  return createLifeCard({
    preview: hub.preview,
    museums(name) {
      collections(hub, name, () => {
        hub.picked = null;
      });
    },
    tell(node) {
      const { life } = hub.context.store.get();
      const data = life === null ? 'loading' : hub.files.group(life.group);
      if (life !== null && typeof data !== 'string') {
        hub.tell({ group: life.group, ...storyFor(data, node) });
      }
    },
    goTo: hub.goTo,
    close() {
      hub.picked = null;
      hub.again();
    },
  });
}
