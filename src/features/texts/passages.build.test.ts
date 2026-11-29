/**
 * Writes `public/data/passages.json` from the texts it is built of, and checks the file kept in
 * the repository is what they make: after they change, rewrite it with
 * `pnpm vitest run src/features/texts/passages.build.test.ts -u`.
 */

import { describe, expect, it } from 'vitest';

import telescopes from '../../../public/data/telescopes.json';
import { loadTelescopes } from '../../data/telescopes';
import { telescopePassages } from '../../text/telescopePassages';

import extinctionSites from '../../../public/data/extinctions.json';
import { loadExtinctionSites } from '../../data/extinctions';
// From its own module: re-exported from the feature's front, it would load with the site (#220).
import { extinctionPassages } from '../extinctions/passages';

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

describe('the passages file', () => {
  it('Given the whys, the moons, the famous eclipses, the missions, the stories, the telescopes and the extinctions, Then the file kept is what they make', async () => {
    const famous = await loadFamousEclipses('famous-eclipses.json', serve(eclipses));
    const record = await loadSpacecraft('spacecraft.json', serve(spacecraft));
    const built: Passages = {
      schemaVersion: 3,
      // The header (#1318): the site's own texts, each passage with the sources it rests on.
      sources: ['sitePassages'],
      credit: 'histeclipse: the site’s own texts, each passage with the sources it rests on',
      licence: 'Non-commercial use with credit',
      accessed: '2026-11-29',
      changes:
        'Written for this site from its whys, moons, famous eclipses, missions, stories, telescopes and extinctions, and rewritten whenever they change; the day given as accessed is the day this header was added',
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
      ],
    };
    const text = `${JSON.stringify(built)}\n`;
    await expect(text).toMatchFileSnapshot('../../../public/data/passages.json');
    // And it reads back through its schema.
    await expect(loadPassages('passages.json', serve(built))).resolves.toEqual(built);
  });
});
