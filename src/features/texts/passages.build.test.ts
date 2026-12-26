/**
 * Writes `public/data/passages.json` from the texts it is built of, and checks the file kept in
 * the repository is what they make: after they change, rewrite it and the passages' vectors with
 * `pnpm passages`. It holds one passage a line, so that git can merge two branches that each
 * change a text (#2308).
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { LIFE_GROUPS, parseLife } from '../../data/lifeStories';
// From its own module, as the extinctions' are: the finder's names load only with the finder.
import { animalPassages } from '../life/passages';

import telescopes from '../../../public/data/telescopes.json';
import { loadTelescopes } from '../../data/telescopes';
import { telescopePassages } from '../../text/telescopePassages';

import extinctionSites from '../../../public/data/extinctions.json';
import { loadExtinctionSites } from '../../data/extinctions';
// From its own module: re-exported from the feature's front, it would load with the site (#220).
import { extinctionPassages } from '../extinctions/passages';

import featherSites from '../../../public/data/feathers.json';
import { loadStoryFinds } from '../../data/storyFinds';
// From its own module, as the extinctions' are.
import { featherPassages } from '../feathers/passages';

import flowerSites from '../../../public/data/flowers.json';
import { flowerPassages } from '../flowers/passages';

import treeSites from '../../../public/data/trees.json';
import { PalaeozoicFindsSchema } from '../../data/storyFinds';
import { treePassages } from '../trees/passages';

import tetrapodSites from '../../../public/data/tetrapods.json';
import { tetrapodPassages } from '../tetrapods/passages';

import seaSites from '../../../public/data/sea-returns.json';
import { seaPassages } from '../seaReturns/passages';

import firstAnimalSites from '../../../public/data/first-animals.json';
import { EdiacaranFindsSchema, FirstLifeFindsSchema } from '../../data/storyFinds';
import { animalPassages as firstAnimalPassages } from '../firstAnimals/passages';

import synapsidSites from '../../../public/data/synapsids.json';
import { synapsidPassages } from '../synapsids/passages';

import flightSites from '../../../public/data/flight.json';
import { flightPassages } from '../flight/passages';

import firstLifeSites from '../../../public/data/first-life.json';
import { lifePassages } from '../firstLife/passages';

import dinosaurSites from '../../../public/data/dinosaurs.json';
import { dinosaurPassages } from '../dinosaurs/passages';

import reefSites from '../../../public/data/reefs.json';
import { reefPassages } from '../reefs/passages';

import horseSites from '../../../public/data/horses.json';
import { horsePassages } from '../horses/passages';

import grassSites from '../../../public/data/grasslands.json';
import { grassPassages } from '../grasslands/passages';

import apeSites from '../../../public/data/apes.json';
import { apePassages } from '../apes/passages';

import blackHoles from '../../../public/data/black-holes.json';
import humanClaims from '../../../public/data/humans/claims.json';
import { loadBlackHoles } from '../../data/blackHoles';
import { loadHumanClaims } from '../../data/humanClaims';
import { humanPassages } from '../humans/passages';

// From its own module, as the extinctions' are.
import { blackHolePassages, famousPassages, windPassage } from '../milkyWay/passages';

import eclipses from '../../../public/data/famous-eclipses.json';
import spacecraft from '../../../public/data/spacecraft.json';
import { loadFamousEclipses } from '../../data/famousEclipses';
import { loadSpacecraft } from '../../data/spacecraft';
import { WHYS } from '../../sources/content';
import { LAYER_GROUPS } from '../../state/layerCatalog';
import { MOON_FACTS } from '../../text/moonFacts';
import { DWARF_FACTS } from '../../text/dwarfFacts';
import {
  eclipsePassages,
  missionPassages,
  storyPassages,
  loadPassages,
  moonPassages,
  dwarfPassages,
  whyPassages,
  type Passages,
} from '../../text/passages';

const serve = (body: unknown) => () => Promise.resolve(new Response(JSON.stringify(body)));
const LIFE = join(import.meta.dirname, '../../../public/data/life-stories');
const lifeGroups = LIFE_GROUPS.map((group) =>
  parseLife(JSON.parse(readFileSync(join(LIFE, `${group}.json`), 'utf8'))),
);

/** The file's text: its header on a line, then each passage on its own. */
function passagesFile({ passages, ...header }: Passages): string {
  const open = `${JSON.stringify(header).slice(0, -1)},"passages":[`;
  return `${open}\n${passages.map((passage) => JSON.stringify(passage)).join(',\n')}\n]}\n`;
}

describe('the passages file', () => {
  it('Given the whys, the moons, the famous eclipses, the missions, the stories, the telescopes, the extinctions, the animals, the feathered finds, the flowering plants’ finds, the trees’ finds, the four-limbed animals’ finds, the finds of those that went back to the sea, the first animals’ finds, the road to mammals’ finds, flight’s finds, first life’s finds, the dinosaurs’ finds, the reef builders’ finds, the horses’ finds, the grasslands’ finds, the apes before Homo’s finds, the human finds and the famous objects beyond the Galaxy, Then the file kept is what they make', async () => {
    const famous = await loadFamousEclipses('famous-eclipses.json', serve(eclipses));
    const record = await loadSpacecraft('spacecraft.json', serve(spacecraft));
    const built: Passages = {
      schemaVersion: 7,
      // The header (#1318): the site's own texts, each passage with the sources it rests on.
      sources: ['sitePassages'],
      credit: 'histeclipse: the site’s own texts, each passage with the sources it rests on',
      licence: 'Non-commercial use with credit',
      accessed: '2026-11-29',
      changes:
        'Written for this site from the texts of its layers, stories, finds and records, and rewritten whenever they change; the day given as accessed is the day this header was added',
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
        ...extinctionPassages(
          await loadExtinctionSites('extinctions.json', serve(extinctionSites)),
        ),
        ...animalPassages(lifeGroups),
        ...featherPassages(await loadStoryFinds('feathers.json', serve(featherSites))),
        ...flowerPassages(await loadStoryFinds('flowers.json', serve(flowerSites))),
        ...treePassages(
          await loadStoryFinds('trees.json', serve(treeSites), PalaeozoicFindsSchema),
        ),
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
        ...reefPassages(
          await loadStoryFinds('reefs.json', serve(reefSites), PalaeozoicFindsSchema),
        ),
        ...horsePassages(await loadStoryFinds('horses.json', serve(horseSites))),
        ...grassPassages(await loadStoryFinds('grasslands.json', serve(grassSites))),
        ...apePassages(await loadStoryFinds('apes.json', serve(apeSites))),
        ...humanPassages(await loadHumanClaims('claims.json', serve(humanClaims))),
        windPassage,
        ...famousPassages(),
        ...blackHolePassages(await loadBlackHoles('black-holes.json', serve(blackHoles))),
      ],
    };
    await expect(passagesFile(built)).toMatchFileSnapshot('../../../public/data/passages.json');
    expect(JSON.parse(passagesFile(built))).toEqual(built);
    // And it reads back through its schema.
    await expect(loadPassages('passages.json', serve(built))).resolves.toEqual(built);
  });
});
