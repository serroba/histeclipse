# Checking a genome story

Run one story after an edit, all stories after changing shared card logic, or the whole feature file.

```sh
pnpm exec vitest run --maxWorkers=1 src/features/genomes/index.dom.test.ts -t 'from Explore to hazleton-north,'
pnpm exec vitest run --maxWorkers=1 src/features/genomes/index.dom.test.ts -t 2473
pnpm exec vitest run --maxWorkers=1 src/features/genomes/index.dom.test.ts
```

The table in [the feature test](index.dom.test.ts) names the expected questions, stories,
dates, studies, steps and people independently of the two registries. When adding a story,
add a row in reading order. The last story should lead back to the first. Check the names
and counts against the local AADR records when those records change.

## Which checks need a browser?

The test opens the real Explore entry, parses its requested view and passes its marker to
the mounted feature. It clicks through the cards and reads the local files for each
destination. It checks the study labels, step numbers, place headings, people lists,
return to the last step and onward link. It also distinguishes two periods at one lake
from separate places in the same region. [Explore’s search tests](../explore/exploreSearch.dom.test.ts)
separately check that the questions can be found and replace a previous view.

These four repeated desktop journeys in [genomes.spec.ts](../../../e2e/genomes.spec.ts)
are candidates for the [selection trial](https://github.com/serroba/histeclipse/issues/2477).
Use each ID in the first command above.

| Browser story          | Focused case     | Distinguishing checks                                   |
| ---------------------- | ---------------- | ------------------------------------------------------- |
| Hazleton North         | `hazleton-north` | 3650 BCE, Fowler and Cveček, 33 people in the tomb      |
| Mtwapa                 | `mtwapa`         | 1500 CE, Brielle and Kusimba, 38 people in Kenya        |
| Çatalhöyük             | `catalhoyuk`     | 6550 BCE, four sources, 107 people in Turkey            |
| Cousins across the sea | `la-caleta`      | 1100 CE, Fernandes, 50 people in the Dominican Republic |

Keep browser checks for opening Explore from the rendered globe, finding questions by
accessible name, changing the address and camera, visible links and people, real requests
and page errors. Keep Gurgy for the complete return journey and Winterborne for visiting
another story. Keep both Vienna sites, both Nile cemeteries, both caves and both dates
at Roopkund. The competing accounts at Frälsegården and the warning at Koszyce have
their own presentation checks. All Playwright cases still run as before.

## Checking that a bad edit fails

In the Hazleton North case, changing Explore’s astronomical year from −3649 to −3648
failed the year assertion. Changing only the destination name to Gurgy Les Noisats
opened the region list and failed the place heading assertion. Both changes were reverted.

In one local run with one worker, the restored Hazleton case took 1.9 seconds elapsed
and 1.8 CPU seconds. The file’s 36 tests took 5.3 seconds elapsed and 3.4 CPU seconds.
These are single observations including startup, measured with `/usr/bin/time -p` around
the first and third commands above. Use the same machine to compare future edits.
