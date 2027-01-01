/// <reference types="node" />
/**
 * The site's texts gathered into one list of passages, as `public/data/passages.json` serves them:
 * the whys, the moons, the missions and each feature's own. The build and the tests write that
 * file from here (`vite.search.ts`, #2308), and git ignores it: kept in the repository, it
 * conflicted between any two pull requests that changed a text.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { LIFE_GROUPS, parseLife } from '../src/data/lifeStories';
// From its own module, as the extinctions' are: the finder's names load only with the finder.
import { animalPassages } from '../src/features/life/passages';

import telescopes from '../public/data/telescopes.json';
import { loadTelescopes } from '../src/data/telescopes';
import { telescopePassages } from '../src/text/telescopePassages';

import extinctionSites from '../public/data/extinctions.json';
import { loadExtinctionSites } from '../src/data/extinctions';
// From its own module: re-exported from the feature's front, it would load with the site (#220).
import { extinctionPassages } from '../src/features/extinctions/passages';

import featherSites from '../public/data/feathers.json';
import { loadStoryFinds } from '../src/data/storyFinds';
// From its own module, as the extinctions' are.
import { featherPassages } from '../src/features/feathers/passages';

import flowerSites from '../public/data/flowers.json';
import { flowerPassages } from '../src/features/flowers/passages';

import treeSites from '../public/data/trees.json';
import { PalaeozoicFindsSchema } from '../src/data/storyFinds';
import { treePassages } from '../src/features/trees/passages';

import tetrapodSites from '../public/data/tetrapods.json';
import { tetrapodPassages } from '../src/features/tetrapods/passages';

import seaSites from '../public/data/sea-returns.json';
import { seaPassages } from '../src/features/seaReturns/passages';

import firstAnimalSites from '../public/data/first-animals.json';
import { EdiacaranFindsSchema, FirstLifeFindsSchema } from '../src/data/storyFinds';
import { animalPassages as firstAnimalPassages } from '../src/features/firstAnimals/passages';

import synapsidSites from '../public/data/synapsids.json';
import { synapsidPassages } from '../src/features/synapsids/passages';

import flightSites from '../public/data/flight.json';
import { flightPassages } from '../src/features/flight/passages';

import firstLifeSites from '../public/data/first-life.json';
import { lifePassages } from '../src/features/firstLife/passages';

import dinosaurSites from '../public/data/dinosaurs.json';
import { dinosaurPassages } from '../src/features/dinosaurs/passages';

import reefSites from '../public/data/reefs.json';
import { reefPassages } from '../src/features/reefs/passages';

import horseSites from '../public/data/horses.json';
import { horsePassages } from '../src/features/horses/passages';

import grassSites from '../public/data/grasslands.json';
import { grassPassages } from '../src/features/grasslands/passages';

import apeSites from '../public/data/apes.json';
import { apePassages } from '../src/features/apes/passages';

import blackHoles from '../public/data/black-holes.json';
import humanClaims from '../public/data/humans/claims.json';
import { loadBlackHoles } from '../src/data/blackHoles';
import { loadHumanClaims } from '../src/data/humanClaims';
import { humanPassages } from '../src/features/humans/passages';

// From its own module, as the extinctions' are.
import {
  blackHolePassages,
  centralBlackHolePassages,
  famousPassages,
  flarePassage,
  omegaCentauriPassage,
  windPassage,
} from '../src/features/milkyWay/passages';

import eclipses from '../public/data/famous-eclipses.json';
import spacecraft from '../public/data/spacecraft.json';
import { loadFamousEclipses } from '../src/data/famousEclipses';
import { loadSpacecraft } from '../src/data/spacecraft';
import { WHYS } from '../src/sources/content';
import { LAYER_GROUPS } from '../src/state/layerCatalog';
import { MOON_FACTS } from '../src/text/moonFacts';
import { DWARF_FACTS } from '../src/text/dwarfFacts';
import {
  eclipsePassages,
  missionPassages,
  storyPassages,
  moonPassages,
  dwarfPassages,
  whyPassages,
  type Passages,
} from '../src/text/passages';

const serve = (body: unknown) => () => Promise.resolve(new Response(JSON.stringify(body)));
const LIFE = join(import.meta.dirname, '../public/data/life-stories');
const lifeGroups = LIFE_GROUPS.map((group) =>
  parseLife(JSON.parse(readFileSync(join(LIFE, `${group}.json`), 'utf8'))),
);

/** The passages file, from the texts as they are now. */
export async function sitePassages(): Promise<Passages> {
  const famous = await loadFamousEclipses('famous-eclipses.json', serve(eclipses));
  const record = await loadSpacecraft('spacecraft.json', serve(spacecraft));
  return {
    schemaVersion: 7,
    // The header (#1318): the site's own texts, each passage with the sources it rests on.
    sources: ['sitePassages'],
    credit: 'histeclipse: the site’s own texts, each passage with the sources it rests on',
    licence: 'Non-commercial use with credit',
    accessed: '2026-11-29',
    changes:
      'Written for this site from its whys, moons, famous eclipses, missions, stories, telescopes, extinctions, animals, and the feathered animals’, flowers’, trees’, four-limbed animals’, sea returns’, first animals’, the road to mammals’, flight’s, first life’s, the dinosaurs’, the reef builders’, the horses’, the grasslands’, the apes before Homo’s and the human finds, and the famous objects beyond the Galaxy, and rewritten whenever they change; the day given as accessed is the day this header was added',
    passages: [
      ...whyPassages(
        WHYS,
        LAYER_GROUPS.flatMap((group) => group.layers),
      ),
      ...moonPassages(MOON_FACTS),
      ...dwarfPassages(DWARF_FACTS),
      ...eclipsePassages(famous),
      ...missionPassages(record.craft, record.aboutEarth),
      ...storyPassages(),
      ...telescopePassages(await loadTelescopes('telescopes.json', serve(telescopes))),
      ...extinctionPassages(await loadExtinctionSites('extinctions.json', serve(extinctionSites))),
      ...animalPassages(lifeGroups),
      ...featherPassages(await loadStoryFinds('feathers.json', serve(featherSites))),
      ...flowerPassages(await loadStoryFinds('flowers.json', serve(flowerSites))),
      ...treePassages(await loadStoryFinds('trees.json', serve(treeSites), PalaeozoicFindsSchema)),
      ...tetrapodPassages(
        await loadStoryFinds('tetrapods.json', serve(tetrapodSites), PalaeozoicFindsSchema),
      ),
      ...seaPassages(await loadStoryFinds('sea-returns.json', serve(seaSites))),
      ...firstAnimalPassages(
        await loadStoryFinds('first-animals.json', serve(firstAnimalSites), EdiacaranFindsSchema),
      ),
      ...synapsidPassages(
        await loadStoryFinds('synapsids.json', serve(synapsidSites), PalaeozoicFindsSchema),
      ),
      ...flightPassages(
        await loadStoryFinds('flight.json', serve(flightSites), PalaeozoicFindsSchema),
      ),
      ...lifePassages(
        await loadStoryFinds('first-life.json', serve(firstLifeSites), FirstLifeFindsSchema),
      ),
      ...dinosaurPassages(await loadStoryFinds('dinosaurs.json', serve(dinosaurSites))),
      ...reefPassages(await loadStoryFinds('reefs.json', serve(reefSites), PalaeozoicFindsSchema)),
      ...horsePassages(await loadStoryFinds('horses.json', serve(horseSites))),
      ...grassPassages(await loadStoryFinds('grasslands.json', serve(grassSites))),
      ...apePassages(await loadStoryFinds('apes.json', serve(apeSites))),
      ...humanPassages(await loadHumanClaims('claims.json', serve(humanClaims))),
      flarePassage,
      windPassage,
      ...famousPassages(),
      ...centralBlackHolePassages(),
      omegaCentauriPassage(),
      ...blackHolePassages(await loadBlackHoles('black-holes.json', serve(blackHoles))),
    ],
  };
}
