# Stories of finds and their pictures

A story of finds (the feathered animals, the flowering plants, the trees) marks each find on the globe at its moment. A tap flies to where and when it lay, and the corner of the view tells of it. Nothing opens over the globe. Every story is built on the same kit, `src/features/findStory.ts`, and keeps the same rules for its pictures (#1689). The compiler enforces most of them, and `src/features/findFigures.rules.test.ts` checks the rest, for every story, including the ones still to come.

## Retracing a Life journey

Open **My journey** in the Life catalogue or the tree to revisit a branch, specimen or Snowball Earth excursion. The tab keeps up to 24 recent stops. Moving through time on the same branch updates its latest stop. Choose up to six stops and select **Create link** to share them in visit order. The link omits observer coordinates. **Clear journey** removes the tab’s list.

## Following a question across stories

Open **Explore → Life** and choose **What can a horse tooth tell us?** In the fossil reader, **Related** takes you to the questions. The starting point is the Sheep Creek horse in Nebraska at 17 Ma. Each choice names the age it will take you to.

- **Were grasses already growing here?** The Monroe Creek Canyon samples (23 and 24 Ma, shown at 23.5 Ma) preserve tiny silica structures from plants. They give evidence of grasses in the region before this horse lived. They cannot establish what this individual ate or why tall crowns evolved.
- **How can we tell what horses ate?** At Optima in Oklahoma (6.6 Ma), carbon measured in tooth enamel gives evidence of diet in different horses. Compare the authors’ interpretation and its limits on the card.

Both records link to the Sheep Creek horse at its displayed age. Browser Back restores the previous visit, including a cursor set away from the displayed age. The three records have separate sources. They are comparisons across time and place, with no claim of direct descent.

## Life through time review (#1799)

These are checks a reviewer can repeat on phone and desktop. The browser scenarios document supported paths. They cannot tell us what a first-time visitor understood.

| Issues       | Working path and evidence                                                                                                                                                                     | What to check before closing                                                                                                                                   |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| #1805, #1814 | In `e2e/findCrossings.spec.ts`, follow the Berlin feathers to wing bones, compare early limbs with a whale, and visit Crayssac or Blue Beach. The tests cover a missing destination and Back. | Compare whether readers notice a contemporary site versus a jump to a dated alternative. Ask what the dates imply about the animals meeting.                   |
| #1806, #1807 | `e2e/lineages.spec.ts` follows a specimen to its genus and back. `src/features/findBranches.ts` distinguishes reviewed genus matches, disputed assignments and proposed synonyms.             | Check the route for a taxon outside the four fans. Unreviewed names cannot safely identify the same specimen across collections.                               |
| #1808, #1809 | `e2e/comparison.spec.ts` shares ordered story tracks. `e2e/organismPair.spec.ts` compares a bird and bat with no shared recorded interval, then two bats, and resumes a single tree.          | Ask readers to explain a gap and the difference between a shared structure and independent flight. Check their interpretation of local versus global evidence. |
| #1810, #1811 | `e2e/depthTree.spec.ts` and `e2e/unfold.spec.ts` exercise the fan, 3D branches, the same Earth, fossil gaps, phone rotation and reduced motion.                                               | Compare the same task in both views with readers. Check graphics failure recovery and the cost of entering 3D on a real phone.                                 |
| #1812        | `e2e/lifeJourney.spec.ts` restores a specimen and opens a selected flat Earth stop in a fresh tab.                                                                                            | Repeat with a missing stop and storage disabled. Check Forward after a detour.                                                                                 |
| #1813        | Start with the bird journey in `e2e/birdJourney.spec.ts`, then let the reader choose another path without prompting.                                                                          | Record first attempts and follow-up observations separately. Ask what the reader inferred about ancestry and how they found their way back.                    |

## What a new story needs

1. **Its finds, with literal ids.** Write them `as const satisfies readonly MyFind[]` in a private array, and export the ids' type and the typed list:

   ```ts
   const FINDS = [/* … */] as const satisfies readonly MyFind[];
   export type MyId = (typeof FINDS)[number]['id'];
   export const MY_FINDS: readonly MyFind[] = FINDS;
   ```

2. **Its pictures, in `src/features/<story>/figures.ts`,** one entry per find:

   ```ts
   export const MY_FIGURES: StoryFigures<MyId> = {
     'some-find': { commons: 'File name on Commons.jpg', shows: 'What it shows, for alt text.' },
     'other-find': {
       none: 'Why it has none: its paper is CC BY-NC-ND, and Commons has nothing of it.',
     },
   };
   ```

   A find with no entry, or an entry for a find that does not exist, does not compile. A story whose ids are plain `string` is refused, because `StoryFigures<string>` is `never`.

3. **Pass them to the kit:** `mountFindStory(context, { figures: MY_FIGURES, … })`. The kit adds each find's picture to what is told of it, so the story's own code doesn't handle pictures.

## Choosing a picture

Prefer, in this order:

1. **A Wikimedia Commons file of the card's own specimen.** Read the file's description on Commons, and look at the image when the description doesn't settle it. If the file shows another specimen of the same animal or plant, `shows` must say which one. Drawings and life reconstructions are not specimens: leave them out.
2. **A panel cropped from the find's own paper,** only when the paper is CC BY, CC BY-SA, CC BY-NC (on this non-commercial site, with credit) or CC0. Check the licence printed in the PDF itself, because Crossref and Europe PMC are often wrong; for example, Nature Communications papers before about 2015 are "all rights reserved". Never crop from a no-derivatives (ND) paper: a crop is a change. The `licence` type refuses ND anyway.

   Extract with `pdfimages -j -f <page> -l <page> paper.pdf out`, crop and convert with `cwebp -q 82 -crop x y w h in.jpg -o public/pictures/finds/<story>/<id>.webp` (add `-resize 900 0` for big panels), and add a line to the folder's `README.md`: the file in backticks, the figure, the paper linked to its DOI, and the licence.

3. **A link to the figure in a closed paper** (`{ paper, figure }`), when the figure number is certain.
4. **`{ none: '…' }`,** saying why, in a sentence.

Then run `uv run histeclipse-pipeline find-figures --out ../src/features/findFigures.json` from `data-pipeline/` (on a machine where IPv6 hangs, run it with IPv4 forced). It looks up each Commons file's thumbnail, author and licence, and leaves out any file that is not free.

## What the rules test checks

- Every feature that mounts the kit has a `figures.ts`, and every `figures.ts` is checked.
- Every Commons file named has been looked up into `findFigures.json`.
- Every crop exists, and its folder's README names it with its licence and its paper's address.
- No crop is left that no find shows.
- Every `shows` and every `none` is a sentence (at least 30 characters, ending in a full stop).
- Every figure links to its paper on the web.

## Linking finds to the time tree

Each entry in `src/features/findBranches.ts` pairs a story pick with a Paleobiology Database (PBDB) genus number. Check both against the bundled snapshots. Keep the card’s original names, specimen identifiers, papers and alternative interpretations. The branch groups fossil occurrences by age and place. Its first and last appearances do not date a divergence or establish continuous occupation.

| Find                                      | What the link supports                                                                                                                                                      |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Berlin Archaeopteryx and the flight study | The Berlin fossil MB.Av.101 and cast DUNUC 2704 represent one specimen. The three wing-study specimens share its genus. See the Berlin specimen viewer and the Flight card. |
| Isolated feather                          | Attribution remains disputed. Compare the proposed genus without adding an occurrence.                                                                                      |
| Ambulocetus                               | The story uses 49 Ma and the PBDB snapshot starts at 48.07 Ma. Keep the reader’s age even when the two dates fall in the same map interval.                                 |
| Sifrhippus sandrae                        | Follow the database’s genus while reporting the proposed synonym Pliolophus. See [horse research decisions](../research/horses/decisions.md).                               |

A genus match alone cannot identify a species, a museum object or a particular collection. Leave unresolved names such as Haringtonhippus unlinked. The land-plant route opens the broader undated classification. A story diagram can also present competing hypotheses that the fossil tree does not encode.

## Comparing stories on the deep-time bar

Open Life and choose **Compare stories**. Horses and grasslands opens the last 60 million years at 18.5 Ma. Mammals and dinosaurs opens 80–55 Ma at the end-Cretaceous boundary. The shared slider and Play control drive every row. Add another story, reorder the rows with the arrows, or expand a title to reach every record, including overlapping dates and finds outside the window. Choosing a record pauses playback. Done returns to the ordinary single figure and keeps the active story layers.

The comparison uses the 540-million-year scale. The story layers supply plotted ages and the original evidence cards, which retain published ranges and disagreements. Dots are local records. The mammal row instead sums worldwide PBDB occurrences from the fossil layer in five-million-year intervals. A blank interval has no records in this snapshot. A shared date alone does not establish a causal link.

The URL keeps the active layers, the ordered `compare` tracks and optional `:story:find-id`, the shared age and the time window. For example, `?ma=18.5&dw=60,0&layers=horses,grasslands&compare=horses,grasslands:horses:parahippus-leonensis-thomas-farm` opens the horse record alongside grasses.

## Exploring the fossil tree in 3D (#1810)

Tap a branch, label, junction or bead to see its fossil evidence. You can also open **Evidence** for the current selection with the keyboard. This works both above the planet and in the tree catalogue. **How was this dated?** opens the dating method and its references. Close the evidence to keep exploring at the same age.

Photos, museum specimens, silhouettes and dating studies use the same sources and credits as the Life and fossil cards where available. A group’s oldest recorded member gives a minimum age for the branch. A site and its modelled temperature belong to a particular interval. Gaps in the record have no inferred location.

Choose **Life → 3D fossil tree** or switch from the fan with **3D tree**. Start at `?lineages=3d:dinosaurs:38613@70.5` for Tyrannosaurus or `?lineages=3d:mammals:41066@10` for Panthera. Drag to orbit, pinch or scroll to zoom, and tap a bead to visit a five-million-year interval. With the canvas focused, use the arrow keys, plus, minus and Home. The genus menu and date buttons offer another way to select finds.

Try moving Tyrannosaurus from 80 to 75 to 70 Ma. Its gold line crosses the blue plane at 75 Ma, but the snapshot has no bead for that interval. The line spans the first and last records. The gap alone cannot establish absence. Branches follow PBDB classification, and their heights reflect earliest records. They cannot establish exact evolutionary split dates.

The map covers the full group. The 3D view focuses on a family when possible and samples up to 48 genera in tree order, keeping the selected genus. Its count covers only the displayed genera. **2D fan** keeps the age and selection and shows the full group.

Keep 3D optional while evaluating it. The browser checks verify navigation and selection across both views. A reader trial still needs to establish whether people can identify the record gap and find a relative at the same age more easily in 3D. Try both tasks in each view, alternating which view comes first.

## Reading geological time in the fossil tree

The coloured bands use the main geological chart. Choose a band to move to its start within the displayed range. The period and era follow the cursor in both the fan and the 3D tree. A fossil interval rounds to the nearest five million years, so its label can differ from the cursor age.

In 3D, the rings mark period boundaries and the ends of the displayed age range. The coloured scale at the left follows the tilt and zoom of the tree. Narrow screens use geological symbols such as T, J and K for Triassic, Jurassic and Cretaceous.

Choose the period name to pause and see climate, continental and extinction records. An event appears at the current age only when a published estimate includes it. The next jump goes to the older edge of an estimate within the timeline. Open **Dating evidence** for the source, or use **Return** to retrace a series of jumps while the panel is open.

The same panel offers two trips to Snowball Earth. Both Cryogenian visits predate these fossil trees. They open the early Earth reconstruction with the Snowball Earth layer, where the ice model can be changed. The Life switch shows the fossil age you will resume.

## Unfolding Earth into a map

Start on Earth in free orbit, even with all layers off. Choose **Map** under the date or drag the handle between **Globe** and **Map**. The ground under the centre stays there as the far side opens up. Grab the handle again to reverse the motion. With the keyboard, use the arrow keys on the handle and press Enter to settle on the nearer view.

Drag the map to a new coast, then choose **Globe** to curve Earth around that coast. Pinch or scroll to zoom at a point. With the map focused, use the arrow keys to pan and plus or minus to zoom. The clock continues through the change. Shared links remember the map with `projection=map`.

Try `?ma=150&scale=all&layers=&cam=42,13,4.5` for a Jurassic Earth. Terrain, painted layers and surface markers follow the fold. Objects in space and separate 3D effects return on the globe. Opening a fossil into the tree brings its curved horizon into view.

## Entering the tree through a fossil

Open `?ma=69.1&scale=all&layers=fossils&cam=53,-77.8,3&finds=dinosaurs:38613`. Tap the gold Tyrannosaurus or pull it up to unfold the 3D tree above the globe. Release halfway to see the relationship between up to three genera with mapped finds in this interval. Their branching heights in this intermediate view are schematic. Choose **3D through time** to finish unfolding.

Choose **2D map** to see the continents behind the 3D tree. Play or scrub the timeline to move through the same PALEOMAP reconstructions as the atlas, spaced five million years apart. The gold dotted line leads to the selected fossil site. It disappears in intervals with no mapped finds. On narrow screens, swipe the map below the tree to see other regions and tap the coordinates to centre the site. **Globe** restores the curved horizon without changing the age, fossil or angle of the tree.

Choose **Whole planet** at any point in the journey to fit the entire globe on screen at the current age and orientation. Choose **Life** to unfold the same tree again, even at a time with no mapped finds for the selected fossil.

To land at a specific site, select Carnotaurus at the horizon, then tap the gold fossil or pull it down. Earth turns to Patagonia at 69.1 Ma. Enter or Space activates a focused fossil and Escape lowers the tree. With reduced motion, taps move directly to the destination.

Drag the 3D tree to turn or tilt it. Time runs up. Play or scrub the timeline to move the blue plane through the geological periods and watch the continents change below. The overview samples up to 48 genera and keeps the selected genus in view. Choose **Family** for a closer look or tap a bead to visit a dated find.

The dotted thread connects the selected genus to a reconstructed site and disappears when Earth hides that site. Tap the coordinates to face it again. When several sites are known, the site counter cycles through them. In a gap, the tree stays open and the site markers disappear. Use the dated **Visit** button to jump to the nearest interval with a mapped find. Most silhouettes represent a broader group.

The Fossils grid counts records in five-million-year ranges. The genus tracks use bins centred on multiples of five million years. A cell or specimen can lead to the nearest mapped site of its genus in the current track interval. It need not be the exact specimen locality. If no such record exists, the clock stays put. The shared link retains the selected genus, site, age and camera, and opens on the globe with the tree folded.

## Following the same finds from map to globe

On the 540 Myr timeline, switch between **Earth** and **Life** to carry the current age and camera target into the fossil tree. A selected fossil group or genus follows the switch. With no selection or previous tree, the age determines the initial group. On phones the globe comes first when entering from Earth.

In **Life through time**, use **Map** and **Globe** above the geography panel. The tree, clock, playback and selected site stay in place as the geography changes. Drag the globe in either direction or use the four arrow keys to turn and tilt. Pinch, scroll or use plus and minus to zoom. **Recenter** or Home faces the selected site and fits the globe. The far side is hidden until you rotate it into view.

Open `?lineages=globe:3d:mammals:40675@24` and move the clock to 10 Ma. At 24 Ma the selected bat genus Lasiurus has no find in the interval. Its gold points show locations from across its record. At 10 Ma a filled marker shows the recorded site. Tap that marker and switch to Map to locate the same site on the flat projection. The count beside the tree refers to the displayed genera, while the geography covers the full group.

The link saves the choice of map or globe, the tree style, age, taxon and selected site. After turning the globe, switching to the map opens a crop around the same location. Near the poles and date line the map stops at its outer edge. Reopening a link faces the selected locality again.

### Inspecting the terrain

Choose **Expand** to give the map more space. On a phone this opens a taller regional view. The first **+** zoom uses the selected fossil locality when available. Pinch or scroll over a point to zoom there, drag to pan, and tap **Fit** to restore the world view. Keyboard controls include the arrow keys, plus, minus and Home.

The globe and map use PALEOMAP reconstructions spaced five million years apart. While you drag the time slider, the 2D background blends the neighbouring reconstructions. With reduced motion it switches to the nearest one. Fossil markers still show only recorded sites in their own interval.

At rest, the large 2D background and magnified atlas can load shaded relief at the original 3,601 × 1,801 resolution (0.1°). Zoom in on the [70 Ma globe near Sulaimanisaurus](https://histeclipse.limits.world/?ma=70&scale=all&layers=fossils&cam=-14.3103,58.0870,3&finds=dinosaurs:119552) to see the same relief on Earth. The globe loads it once a 0.1° cell spans about a pixel on screen. Between reconstructions the globe gives more weight to the interpolated 1,801 × 901 elevation grids. Those grids still determine physical heights. Extra detail does not add evidence between the dated reconstructions.
