/**
 * The files an animal's story is told from, each asked for once: a group's genera and their
 * sites when its first story is asked for, and with the first of them the animals' pictures and
 * the continents' doors and what DNA says of the lineages' spread. A story is told without
 * these until they come.
 */

import { loadLife, LIFE_GROUPS, type LifeData, type LifeGroup } from '../../data/lifeStories';
import { errorMessage } from '../../util/errors';
import type { Fetch } from '../../util/fetchJson';
import { DATED_GROUPS, loadLifeDated, type LifeDated } from './lifeDated';
import { loadLifeDoors, type LifeDoors } from './lifeDoors';
import { LIVING_GROUPS, loadLifeLiving, type LifeLiving } from './lifeLiving';
import { loadLifePictures, type LifePictures } from './lifePictures';
import { loadLifeSpread, type LifeSpread } from './lifeSpread';

export interface LifeFiles {
  /** A group's file: loaded, on its way (asked for now if it was not), or failed. */
  readonly group: (id: LifeGroup) => LifeData | 'loading' | 'failed';
  /** A group's file, as a promise. */
  readonly load: (id: LifeGroup) => Promise<LifeData>;
  /** Every group's file that loads, for finding an animal in any; a failed one is told of. */
  readonly all: () => Promise<readonly LifeData[]>;
  readonly pictures: () => LifePictures | null;
  readonly doors: () => LifeDoors | null;
  /** What DNA says of the lineages' spread, once loaded. */
  readonly spread: () => LifeSpread | null;
  /**
   * Where a group's living kinds are recorded today: asked for when first wanted, null until
   * it comes, and for a group that has no such file.
   */
  readonly living: (id: LifeGroup) => LifeLiving | null;
  /**
   * When DNA dates a group's lineages: asked for when first wanted, null until it comes, and for
   * a group that has no such file.
   */
  readonly dated: (id: LifeGroup) => LifeDated | null;
}

/** Keeps a file when it comes, and tells the reader if it does not; either way shown again. */
function keeper(context: {
  readonly notify: (message: string) => void;
  readonly arrived: () => void;
}): <T>(file: Promise<T>, what: string, take: (value: T) => void) => void {
  return (file, what, take) => {
    file
      .then(take, (error: unknown) => {
        context.notify(`Could not load ${what}: ${errorMessage(error)}`);
      })
      .finally(context.arrived);
  };
}

/** Where each group's living kinds are recorded: asked for when first wanted, null until it comes. */
function livingOf(
  folder: string,
  fetchJson: Fetch,
  keep: ReturnType<typeof keeper>,
): (id: LifeGroup) => LifeLiving | null {
  const living = new Map<LifeGroup, LifeLiving | null>();
  return (id) => {
    if (!LIVING_GROUPS.includes(id)) return null;
    if (!living.has(id)) {
      living.set(id, null);
      keep(
        loadLifeLiving(`${folder}living-${id}.json`, fetchJson),
        'where its living kinds are recorded',
        (found) => {
          living.set(id, found);
        },
      );
    }
    return living.get(id) ?? null;
  };
}

/** When DNA dates each group's lineages: asked for when first wanted, null until it comes. */
function datedOf(
  folder: string,
  fetchJson: Fetch,
  keep: ReturnType<typeof keeper>,
): (id: LifeGroup) => LifeDated | null {
  const dated = new Map<LifeGroup, LifeDated | null>();
  return (id) => {
    if (!DATED_GROUPS.includes(id)) return null;
    if (!dated.has(id)) {
      dated.set(id, null);
      keep(
        loadLifeDated(`${folder}dated-${id}.json`, fetchJson),
        'when DNA dates them',
        (found) => {
          dated.set(id, found);
        },
      );
    }
    return dated.get(id) ?? null;
  };
}

export function createLifeFiles(context: {
  readonly base: string;
  readonly fetchJson: Fetch;
  readonly notify: (message: string) => void;
  /** A file has arrived, or failed: what is shown should be shown again. */
  readonly arrived: () => void;
}): LifeFiles {
  const folder = `${context.base}data/life-stories/`;
  const asked = new Map<LifeGroup, Promise<LifeData>>();
  const loaded = new Map<LifeGroup, LifeData>();
  const failed = new Set<LifeGroup>();
  let pictures: LifePictures | null = null;
  let doors: LifeDoors | null = null;
  let spread: LifeSpread | null = null;
  let extrasAsked = false;

  const keep = keeper(context);

  function wantExtras(): void {
    if (extrasAsked) return;
    extrasAsked = true;
    keep(
      loadLifeDoors(`${folder}doors.json`, context.fetchJson),
      'the continents’ doors',
      (found) => {
        doors = found;
      },
    );
    keep(
      loadLifeSpread(`${folder}spread.json`, context.fetchJson),
      'what DNA says of the lineages’ spread',
      (found) => {
        spread = found;
      },
    );
    keep(
      loadLifePictures(`${folder}pictures.json`, context.fetchJson),
      'the animals’ pictures',
      (found) => {
        pictures = found;
      },
    );
  }

  function load(id: LifeGroup): Promise<LifeData> {
    wantExtras();
    const before = asked.get(id);
    if (before !== undefined) return before;
    const file = loadLife(`${folder}${id}.json`, context.fetchJson);
    asked.set(id, file);
    file.then(
      (data) => {
        loaded.set(id, data);
        context.arrived();
      },
      (error: unknown) => {
        failed.add(id);
        context.notify(`Could not load the animals’ stories: ${errorMessage(error)}`);
        context.arrived();
      },
    );
    return file;
  }

  return {
    group(id) {
      const data = loaded.get(id);
      if (data !== undefined) return data;
      if (failed.has(id)) return 'failed';
      load(id).catch(() => undefined);
      return 'loading';
    },
    load,
    all: async () => {
      const settled = await Promise.allSettled(LIFE_GROUPS.map(load));
      return settled.flatMap((each) => (each.status === 'fulfilled' ? [each.value] : []));
    },
    pictures: () => pictures,
    doors: () => doors,
    spread: () => spread,
    living: livingOf(folder, context.fetchJson, keep),
    dated: datedOf(folder, context.fetchJson, keep),
  };
}
