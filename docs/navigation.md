# Navigation: discover by topic, explore through time

The interaction model for epic #724, agreed in #725 before any broad UI change. Later issues
(#726–#732) build to this document; when one of them changes a decision, it changes this file in
the same pull request.

## Guiding principle

**Keep people immersed, preserve their sense of place, and let curiosity drive the navigation.**

On Earth, a reader taps a _Vescornis_ fossil from 122.5 million years ago. **Family tree** lets
them follow a natural question ("What was it related to?"). The tree opens above the same
landscape, with _Vescornis_ highlighted in gold. Tapping the gold fossil brings them back to the
site. If they move to a time with no mapped finds, **Return to 122.5 Ma** takes them back to the
find without making them remember the date.

Use that journey to guide new features, especially on phones. The
[experience baseline](experience.md) records how to check these promises across subjects, which
routes already have tests and where readers still lose their place.

- **Keep the scene visible.** Give the subject room. Reveal secondary controls on demand.
- **Carry context forward.** Keep the selection, place and time recognisable across views. When
  one changes, show what changed and give the reader a clear way back.
- **Let the subject suggest the next step.** Offer a relevant action beside the thing the reader
  picked. They should be able to follow their question without knowing which layer or time span
  holds the answer.

## Moving between a map and its evidence on a phone

Keep the map, time and selection in place while the reader changes how much evidence to see.
The date stays at the top. Its chevron reveals the other controls. Deep-time charts and the
globe's science panels share three positions.

On a phone, keep the folded date short (#2406). A measured date keeps its day and time.
When a visible result uses an emissions path, show the projected year and name the path.
The full name wraps under the year if it needs more room. Keep the chosen path in the link
even when it has no bearing on the map.

An eclipse keeps its own date, UT and ΔT uncertainty (#2464). The clock and playback controls
stay beside the event. Open **Year and speed** for the calendar and other eclipses. If a
temperature map shares the globe, its key explains which path applies to that map.

- **Map** leaves the handle and any active clock in reach.
- **Half view** puts the evidence beside the visible globe so the reader can compare them.
- **Expanded** gives the evidence the available space below the header.

Drag the handle between positions, or use **Expand** and **Half view**. Tap **Show map** to
put the panel away. Tapping the handle again restores the last reading position. Dragging the
chart or scrolling its text leaves the panel where it is. A layer should join the shared panel
so a reader can use the same gestures when they switch topics.

## Opening the globe

A first visit offers **Browse questions** and **Tour the controls**. Both are optional.
Shared links and return visits go straight to the view. No story occupies a permanent
place in the header.

**Browse questions** opens **Explore**. Each topic starts with a short list of questions.
The line under each question names the view, time or action it leads to. Choose one to go
there. Browser Back returns to the list and focuses the question. Named views and all
subjects follow the questions. **Search** also understands the questions and their subjects.

Explore checks the view only when opened. It keeps the topic of a named destination,
including a reader's choice when a view spans two topics. Otherwise it uses the current
subject, such as Life for a fossil or Space for the Moon. A close match puts a relevant
question first. The Moon leads with the first moonwalk, for example, and Temperature
with **How warm has Earth been?** When visible layers agree on a topic, that topic
opens. With no layers, Ice ages suggests Climate and older spans suggest
Earth. Without a clear signal the last tab stays selected, initially Space. Choosing another
tab overrides the suggestion until the context changes. No interest profile is saved.

## 1. Where we started

### Entry points before the navigation changes

| Where                                                       | What it does                                                                                                         | Moves time / camera?                          |
| ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| Header: **Years · Ice ages · 540 Myr · 4.6 Gyr**            | Picks the span; deep spans swap the time bar and the renderer                                                        | Time, yes; camera stays                       |
| Header: **Layers**                                          | One panel for every layer, in four groups (People; Earth and life; Climate and air; Sky and events), each with reach | Only its "Go to …" buttons, which change span |
| Deep-time bar: **chips**                                    | Plates, Fossils, Humans, Temperature, Sea level, Impacts, Air: the same layers as the panel, toggled from the bar    | No                                            |
| Header: **Search**                                          | Passages, missions, landings, records, animals, human finds; a result opens its anchor, an animal its story (#1436)  | Yes: body, place and time of the anchor       |
| Header: **Orbit · Moon from Earth · Earth from Moon · Sky** | Perspective                                                                                                          | Camera only                                   |
| Zoom rail                                                   | Distance, and bodies to fly to (Earth, Moon, planets, Saturn), spacecraft and asteroids toggles                      | Camera; the toggles are layers                |
| Welcome: **Start with a famous eclipse**                    | A curated list of eclipses (first visit only)                                                                        | Yes                                           |
| Header: **Boundaries**                                      | Which border source draws                                                                                            | No                                            |
| Picking a place / object                                    | Cards (`About here`, mission card, rock, fossil counts); some offer a jump (a rock to "the Earth when it formed")    | Some cards' links do                          |
| Picking a craft, telescope or a crossing                    | Flies to it; its story stands beside the view                                                                        | Camera; from the telescopes' list, its time   |
| First visit                                                 | Opens over the reader's region (time zone), today                                                                    | Camera                                        |

Screenshots of these (desktop 1440×900, phone 390×844) were taken from `main` at 224e2400 while
writing this; they are not committed.

### Friction

1. **The span comes first.** The first choice offered after the date is _how far back the bar
   reaches_. A visitor who wants human origins must know that finds live under "Ice ages", fossils
   under "540 Myr", ancient genomes under "Years".
2. **Two places switch the same layers.** The Layers panel and the deep-time chips toggle the same
   `Layer` ids, with different labels and grouping, and the chips exist only in deep time.
3. **Layers mixes discovery and display.** "Humans" in the panel is greyed with an "Ice ages ›"
   button: a layer toggle is being used as the way to _find_ a subject, and it moves time.
4. **The subject's own interval is not offered.** Only missions (#712–#720) fit time to the
   subject; everything else keeps whatever the span's bar shows.
5. **Curated entry is eclipse-only.** "Start with a famous eclipse" is the only invitation, and it
   disappears after a first visit.
6. **Deep time's bar is a second page.** In 540 Myr and Ice ages the bar carries the time, the
   chips, notes and the layer's long explanation, and takes half the screen on desktop and most of
   it on phones.
7. **Phones stack everything.** Header, switches and bar are all open at once; the globe gets the
   space between them.

### What already works and is kept

- The **mission view** (#712–#720): search finds a mission, opening it fits time to the journey,
  landings are places in it, the play bar plays its interval. Journey 1 is mostly this.
- **URL state** (`src/state/url.ts`, `slices/`): every view is a link; `urlSync.step()` makes a
  history entry for a step worth going back from.
- **Layer metadata** (`src/state/layerCatalog.ts`): spans, reach, the note outside reach, and
  `arrive` (where to land, used by one layer today).
- **Search anchors** (`src/text/passages.ts`, `anchors.ts`): body, place, interval and label of a
  view to open.
- **Out-of-reach notes**: a layer outside its data says so and offers to go there; nothing is
  hidden silently.

## 2. The model: five controls, one job each

| Control     | Answers                        | Finds / changes                                        | May move time? | May move camera? |
| ----------- | ------------------------------ | ------------------------------------------------------ | -------------- | ---------------- |
| **Explore** | "What can I see here?"         | Destinations, by topic, and suggested questions        | Yes            | Yes              |
| **Search**  | "Where is _this_ named thing?" | Missions, places, records, animals, passages           | Yes            | Yes              |
| **Layers**  | "What is drawn?"               | Toggles and sources of drawings                        | **No**         | **No**           |
| **View**    | "From where do I look?"        | Body in focus, Orbit / from the Moon / Sky, distance   | No             | Yes              |
| **Time**    | "When, and how much of it?"    | The moment, the visible range, presets, Fit this topic | Yes            | No               |

Rules:

- **Only Explore, Search, related links and Time move time.** A layer toggle never moves time or
  camera. A layer outside its reach says so and offers an explicit **Go to available data** button
  (that button is navigation, and may move time).
- **Spans become range presets inside Time** (Years · Ice ages · 540 Myr · 4.6 Gyr), not the first
  thing in the header. The renderer each needs (historical vs deep) stays; picking a destination
  selects it.
- **Active layers are always visible** as small removable chips, in every span. As built in
  #728 they sit beside Layers, in a row of their own under the spans: each turns its layer off,
  and one outside its data is outlined, says its reach in its tooltip, and offers **Go to …**
  where it draws. The deep-time bar's chips stay for now as that bar's way to turn its layers on
  (with their notes); folding them into these is left for the Time control (#730).
- **Small bodies follow the zoom.** Asteroids and dwarf planets appear at the scale of their
  orbits. Zoom closer for more names and tap a name to go to it. Their sources stay available
  in Sources while they are in view.
- **Stories are Life's, not Layers' (#2246).** The 14 stories of life (feathers, flowers, horses
  and the rest) are each told through a layer, so links and chips keep working, but Layers and the
  zoom rail do not offer them. One row in Layers' Life group, found by any story's name, opens
  Life's Stories shelf. A layer says it is a story in its own file (`story` in `src/layers`), and a
  test holds that Life's shelf offers every one. What a story marks now is said in its own figure.
- **The Galaxy's map is the zoom's (#2245).** The Milky Way is drawn wherever the view is far enough
  out, whatever layers are on. Its face-on map is a button on the zoom rail, **Map of the Galaxy**,
  offered once the view is past the Solar System. Layers does not list it. Links and chips keep
  working, and opening it from Explore or Search zooms out to the Galaxy. A layer says it belongs to
  the zoom in its own file (`zoom` in `src/layers`).
- **What is said of a place is in About here (#2245).** Named periods draw nothing on the globe:
  **About here** lists them above the texts, for the place picked while it is in view, else for the
  middle of the view. Layers and the zoom rail do not offer them. A link, Explore or Search turns
  the layer on, which opens About here, over Earth; folding About here turns it off. A layer says it
  is said there in its own file (`here` in `src/layers`).
- **Planetary boundaries are the header's (#2245).** They are a wheel beside the globe, not laid over
  it. **Boundaries** in the header opens their story, and **The nine beside the globe** there opens
  the wheel, over Earth, today where the year shown has no assessment. Layers and the zoom rail do
  not offer them; a layer that draws a boundary still links to the wheel. A layer says it has a
  button of its own in its own file (`header` in `src/layers`).
- **Comets and the heliosphere follow the zoom too (#2245).** They fade in and out with distance, as
  the asteroids do: the comets among the planets, the edges of the Sun's wind past the Kuiper belt.
  Layers and the zoom rail do not offer them. A link, Explore or Search turns the layer on, which
  goes out to where they are and draws them at any distance. With the comets on, the date stays in
  view; a comet's story offers that as **Follow the comets by date**. A layer says where the zoom
  draws it in its own file (`follows` in `src/layers`).
- **The planets' orbits are lines to read the view by (#2245).** The zoom draws them, fainter than
  their layer does, from past the Moon to past the Kuiper belt. They are lines we add, not things that are there, so
  **Orbits** on the zoom rail hides them, and a link says so with `orbits=off`. Layers does not offer
  them. Beside a planet, where the zoom draws none, the button turns the layer on, with every
  moon's path.
- **Curves through time are the time bar's (#2245).** Air, sea level, carbon-14, warming since 1850
  and the Atlantic overturning are mainly lines through time, so **Curves** on the time bar lists the
  ones the span shown can draw, and a tick draws one along the slider, each year under its place on
  it. A first curve can fit its record when no range was chosen. Adding another keeps the years
  shown. On a phone, tap **Done** to compare the selected curves. Tap a name or chevron to open
  the record and again to return. Tap or drag along a plot to change the year. Where recent
  changes are crowded together, **Show 1750–2100** spreads them out and offers a way back.
  **Edit** reopens the checklist. **Show map** puts the plots away and leaves a button with the
  number selected. Tap it to return to the curves. Play and zoom stay in reach. Where ozone or
  the launches run the time, their slider takes the place of the years' and the curves stay.
  Layers and the zoom rail do not offer them. One row in Layers'
  Climate group, found by any curve's name, opens **Curves**. Links, chips, Explore and Search
  keep working. A layer says it is a curve in its own file (`curve` in `src/layers`).
- **What explains a curve is linked from it (#2245).** Where cosmic rays make carbon-14 is why its
  curve rises and falls, so the curve asks **Where is it made?**, which turns the glow over Earth on
  and off. While it is on, a line in the time bar says what is drawn and opens **How is it made?**,
  over the ice ages too, where the curve is not drawn. Layers and the zoom rail do not offer it. A
  layer names the curve it explains in its own file (`explains` in `src/layers`).
- **Destinations and layers are different things.** A destination may turn layers on; turning a
  layer on is never how a subject is found.
- One **detail sheet** at a time (mission, rock, fossil counts, about here): it owns the side on
  desktop and the bottom on phones, and carries Related links (#731) and Sources/Why.

### Spacecraft, telescopes and the Sun's edges

Nothing opens over these either. A tap on a craft or a telescope flies to it and stands it in the
view, and the corner beside it (`src/ui/told/`) says what it is. A telescope on the ground
stands upright at its site. A craft we have no model of is told of from just beyond it, with the
planets behind. So is each place a Voyager crossed the edge of the Sun's wind.

The story starts with one sentence, the pictures it took and the two best ways on. **More about it**
holds the rest. [A picture grows in place](#a-picture-in-a-story). Where the camera stays, **–**
folds the story under its name. Where it was only tapped, **×** puts it away. The list of telescopes
stands in the same corner, and picking one flies there. On a phone the story takes the foot of the
screen and the time bar waits until it is put away.

To tell of a new kind of thing, call `context.cards.tell` with its card's content.

### Finds of Life's stories

A tap on a find, its dot in the chart or its name in search flies to where the plates had it at its
age, and the corner tells of it: its first fact, its picture and the two best ways on. **More about
it** holds the other facts, both sides of what is argued and the sources. A question that leads to
another find moves the view and changes the story in place. Browser Back retraces the finds one by
one, each with the view it was left with. **×** puts the story away, and so does moving the clock
far from the find. On a wide screen deep time's bar, tall with the story's chart,
moves aside for the corner. On a phone the
corner takes the foot of the screen, with the find in sight over it, and the bar waits until the story
is put away.

`src/features/findsTold.ts` tells of every story's finds and remembers the one told of in the
browser's history. `src/features/findOpener.ts` works out where and when to fly. The fossil explorer
is a full-screen page and keeps its own reader.

### Comets, asteroids and dwarf planets

A tap on a name takes the view to just beyond the body, looking back at the Sun, far enough out
that its neighbours stay drawn. The same corner tells of it: what it is known for or how big it
is first, then where it is and how well that is known. Its name is kept before any it would meet.
The story follows the date, and goes when the view leaves the body's distances or **×** puts it
away. Where one was only tapped, the next tap takes its place (`src/ui/told/roamer.ts`).

### Exploring the Milky Way

Tap a name in the 3D Galaxy to fly there. The Sun opens at the same distance as it does from
the Solar System. Sagittarius A* opens among its orbiting stars. Each spiral arm opens face on,
with its measured span traced in gold. Drag to orbit the selection and pinch to zoom.

Nothing opens over the scene. What a place is, how it is known and where to go next are told in
the corner beside it (`src/ui/told/`). The Sun's is folded under its name, as its own panels are round it. Sagittarius A\*'s story changes on the way in, from its stars to
S2's close pass to its shadow (`centreWayIn.ts`), and a tap on a star's name goes nearer.

The names of the Sun, the arms and the black holes lie over the nebulae's lines, and none goes on
a nebula's dot: where the dots leave a name no room, it waits for a closer view. A nebula's dot
shrinks where it nears the Sun or another nebula, and grows back closer in.

On a phone, the whole Galaxy names one kind of thing at a time. At rest only the Sun and
Sagittarius A\* are named. The row over the time bar offers **Black holes**, **Nebulae**, **Arms**,
**Planetary systems** and **Stars**. Drag the topic row or the grip and heading below it to
move the drawer. Tapping a topic brightens that kind, dims the rest and opens the drawer at
half height. The Galaxy fits in the space above it. The drawer gives the topic's key, what the
pattern means and a list with the nearest objects first. **Expand** or a pull up gives the list
most of the screen. You can scroll through all 82 black holes in the order you chose or
browse every star with reported planets. Scrolling the list leaves the drawer in place.
Swipe down from expanded to half view and again to leave just the row. A long pull can
cross both positions. To close the drawer, tap the topic again, tap **×** or press Escape.
Every dot stays tappable throughout. Opening a topic moves neither the camera nor the time.
Tapping a line goes there. **Planetary systems** starts with **Nearby systems**. **Black holes** offers **Watch a black
hole feed** and **Compare black hole winds** just below the key. The first takes you straight to
the gas stream. **← Milky Way** shows V616 in the Galaxy, then **← Back** restores the list.
The second shows the whole Galaxy from above with a ring round its centre: how far the wind from
another galaxy’s black hole would reach here, measured against a dashed line to the Sun. The
story in the corner has four such galaxies to pick from and **Find Padma in 3D**. On a phone the
Galaxy moves up to make room for it. Zooming well in or out leaves the ring behind.
**Stars** says which of the starlight is a model and which is measured star by star.
Its key is a chart of the measured stars, colour across and light given off up, with four buttons
on it: **Stars like the Sun**, **Orange giants**, **Hot blue stars** and **Red dwarfs**. Picking
one lights that kind among the stars in space, dims the rest, and says its count and its cut in a
sentence under the chart. Picking it again puts it out. The address keeps the kind lit
(`?lit=orange-giants`). With **How we know it** on, the chart is away and no kind is lit.
Each topic ends with whom to credit. The address keeps the topic open (for
example, `?topic=nebulae`), and such a link opens the drawer on it, or on a wide screen the side
panel.

In **Stars**, tap **SGR 1806−20** in the Milky Way or choose **The magnetar flare** in the list.
The camera flies to the star as it does to a black hole. The star and its magnetic field are
enlarged at the estimated position. Drag to orbit, or zoom with the rail.
**Explore → Space** and the event on 27 December 2004 lead there too. [Open the journey](https://histeclipse.limits.world/?explore=magnetar-flare).

Press **Play** on the timeline or use **Next stop** to see the pulse. The camera pulls back
along your line of sight as the blue shell expands. Follow the line to the Solar System and
watch sea level change on Earth. As the camera approaches Earth the clock slows to seconds.
Watch the blue front reach the atmosphere, pass Earth and strike the Moon. Follow the
gold echo back to INTEGRAL. Pause anywhere to orbit or zoom. **Atmosphere**, **Moon**
and **Echo** take you to each contact. **Galaxy** shows the full crossing again.
**Star** returns to the close-up. **Sources** pauses playback and explains the model in the same
panel, in place of the moment’s story. Press it again or move on to go back to the story.
Shared links keep the orbit and the paused moment. **← Back** restores the previous view. Pinch two fingers
together or scroll out to the whole Milky Way to leave the flare. You can also use the **Milky Way** stop on the
zoom rail. Browser Back retraces the way in.

A tap on the whole Galaxy itself, or a click on a wide screen, asks what is there. The dots are a few pixels wide
and lie on one another, so the tap searches a patch about a finger wide round itself. The drawer
opens on **Here**: the stars, the black holes, the nebulae, the stars with planets and the arms in
the patch, each kind with how many there are and its best known first, and a last line that opens
the kind's topic. A ring on the Galaxy shows the patch, and stays on it as the Galaxy moves up to
make room. One thing alone under the finger opens at once. A tap on empty space closes the drawer
back to its row. A drag still turns the Galaxy, and a tap on a name is still that name's. With
**Black holes** open, a tap on a black hole's mark goes in to it. Nothing needs the tap: every kind is
in the row of topics.

At **Nearby stars** on a small phone, four controls sit in one row with a symbol above each
label. **Map key** explains the marks in the sky. Each kind of thing has its own shape, and every
kind is marked here with nothing open. A dark disc in a blue ring is a black hole, and its shape says
which kind. A tilted band alone is a quiet one with a companion star. A small pale star touching the
band is one feeding on that star, seen in X-rays. No band is a lone one. The band is a symbol. Only a
feeding black hole has glowing gas round it. Crowded marks shrink to dots, which do not say the kind. A thin
cyan orbit with a dot is a star with reported planets. A fine gold ring marks the Sun. The colour of
a star itself indicates temperature. Blue stars are hotter than orange stars.

The orbits are quiet at rest, so that the stars lead. Open **Planetary systems** to brighten them
and list them all. A mark keeps off a black hole's, so that each can be tapped. The list opens with four familiar systems, then gives the full catalogue in order of distance
from the Sun. Each count includes disputed reports. Where the NASA Exoplanet Archive flags a
discovery, the row says how many reports are disputed. [The catalogue guide](exoplanets.md)
explains the flags. Choose a marked star or a name in the list.
**← Nearby stars** returns to the list at the same distance.
Zooming in on a named star, or tapping its name, goes to that star, and zooming out comes back to
the same view. Anywhere else in the sky, zooming in heads for the Sun.
Swipe down on the title or topic row to put the list away. Pull the row back up to reopen it.
Tapping **Planetary systems** also toggles the list. **Stars** opens the same chart as in the whole
Galaxy. The [nearby stars](../e2e/nearbyStars.spec.ts) and [planetary systems](../e2e/exoplanets.spec.ts)
checks cover the way in and back.

**Where am I?** opens a face-on map with the Sun's place in words and the arms to pick by name.
In deep time the map shows where the Sun was then. Out at the whole Galaxy, **Map of the Galaxy**
on the zoom opens the same map in a topic's place.

On a wide screen the Galaxy's side panel is the drawer, and the same rules hold. While the whole
Galaxy is in view the panel stands as its row alone: **Where am I?** and the five topics. At rest
each black hole and nebula is a glint, and only the Sun and Sagittarius A\* are named. Picking a
topic opens its key, its words and its list under the row, and rings and names that kind alone in
the picture. Picking it again, or its **×**, shuts it. **Where am I?**, like **Map of the Galaxy**
on the zoom, opens and shuts the map. A click on the Galaxy lists what is there under **Here**.
The same nearby controls stay in reach on a wide screen. In deep time the panel stands while
the Milky Way layer is on.

Tapping a black hole's ring, its name or its line in the list flies all the way in to
[its close-up](gaia.md#close-up). The flight slows at its ring, to show where it lies, and carries
on. Zooming out or **← Milky Way** comes back to that ring, told of beside the view. **Go in**
returns and **← Back** goes to the view before the flight. Browser Back goes there straight from
the close-up. A link with `galactic=` alone, such as a text result in **Search**, opens at the ring. A tap on
**Omega Centauri** ends at [the whole cluster](omega-centauri.md), where **Go in** leads to its centre.

**All the Milky Way's black holes**, in any one's story, comes back out to the whole Galaxy with
their list open: the side panel's on a wide screen, unfolded if need be, and the drawer's on a
phone. Browser Back returns to the one left.

In **Search**, try "black hole eating a star". **Watch a black hole feed on a star** opens
the stream in V616 Monocerotis (A0620−00) directly, as does the same view in **Explore → Space**
(`?explore=feeding-black-hole`). The text result goes to the pair in the Galaxy, where **Go in**
opens the stream. **← Milky Way** leaves the pair selected.

At V616’s ring, compare its gas stream with the faster pair XTE J1118+480, the stellar wind
in Cygnus X-1 or the quiet orbit of Gaia BH1. Each of those leads back to V616’s stream.
**← Milky Way** shows the pair you just visited. **← Back** restores the previous pair and
viewing angle. Browser Back goes straight from the comparison to the previous pair.

A link to a black hole needs the black holes' file for its place. If the file does not load, the
notice says so with **Try again**, and the view lets go of the black hole so that Earth is not
shown under its name. Once the file comes, the view goes to the black hole that was asked for.

Tap the name next to **Back** for details. **Back** retraces the journey one stop at a time,
including the viewing angle and distance. Browser Back also returns to the previous view.
Zooming out to the **Milky Way** stop returns to the previous galactic view, or to the whole
Galaxy when opening a shared close-up directly.

Choosing **Milky Way** on the zoom rail turns the view to face the Galaxy. Browser Back
restores the direction and distance from before that flight. Choosing **Nearby systems**
also adds a stop, so Back from the stars returns to the Galaxy. Turning or zooming by
hand updates the current stop.

Between the **Kuiper belt** and the **Milky Way**, the zoom rail stops at **Nearby stars**, 100
light-years out, where the stars measured one by one fill the view. One tap goes from the Solar
System to the stars round the Sun, and one more to the Galaxy: on a phone the rail always names
the stop the view is at and the next one out.

The distance is written beside the zoom rail's knob, on its line. Where the knob is at a stop, the
distance is on the far side of the stop's name. When a phone's names fade, it stays, right beside
the knob. The close-ups of a black hole, a planetary system and a nebula have the same ruler, each
with stops of its own and true distances (`ui/viewRuler.ts`; the shared track is
`ui/zoomTrack.ts`). Where nothing says how far it is, as round a planet of unknown size, it says
so. Use it for any view that zooms in space, never another.

The zoom rail measures from what the view goes round, and names only what makes sense from there
(`ui/pointTrack.ts`; `features/milkyWay/railPoint.ts` gives each point's own stops). Round
Sagittarius A\* it stops at the black hole, the star S2’s close pass, its stars, then the Milky Way. Round another galaxy it
stops at that galaxy, then at those of the usual stops far enough out to take in both it and us:
the Moon or Saturn would be untrue there. From the Milky Way stop of something in our Galaxy, the
Galaxy's own view leads on. **↑ Earth**, over the ruler, goes home from any of them in one tap.

From the night sky, tap a constellation name. Pinch, scroll or drag **Viewing scale**
through its stars and the Milky Way to the Local Group, Virgo, the cosmic web and
the observable horizon. The three scale buttons move along the route. Drag to orbit.
The Milky Way marker takes you back to our galaxy. **My stars** returns to your
constellation with the same rotation and selected star. **Back to the sky**, Escape
or the browser's Back flies back to the original place, time and direction. **How do we know?** has **Open in the Milky Way**, which
flies out beside the figure on the globe, with what is told of it in the corner until you zoom
away. This route shows an overview of the surveys.
Use the globe route below to inspect individual galaxies.

**Beyond the Milky Way** is beside the zoom rail's **−**, from the Milky Way stop until the view
is among the galaxies: the next step out. It opens the Local Group. Nearer in, the next stop out
is the Milky Way itself, and the button is not there.

**Map of the Galaxy** on the zoom rail opens the face-on map, with the Sun's place and an arm
picker. On phones the arm picker stays visible. **Map** opens the face-on map.
Choosing an arm there follows the same flight while the 3D model shows the arms. In deep time
the arms move with the model and fade as the reconstruction becomes less certain. Close-ups of
the Sun and Sagittarius A* use the calendar view. Back restores the previous geological age.

Beyond the Milky Way, tap a nearby galaxy or a famous object's marker to fly to it.
**Explore → Space → Distant galaxies** flies out to the farthest one measured, home far behind it.
The corner says when its light left and how far away it was then and its region is today, and
lists the others. **Explore → Space → Cosmic expansion** flies out to the whole of what we can see
and [follows a ray of light](cosmic-expansion.md) on its way to us, on the universe's clock.
The inspector shows the selected object. Use browser Back to restore the previous view.

### Exploring beyond the Milky Way

Zooming in goes to what is picked: a wheel, two fingers or the ruler's **+** starts the same step as
**Zoom to it**, so Back returns (`src/features/milkyWay/pickedZoom.ts`). Until then the camera turns
about us. It comes six times nearer than where it arrives and stops, before a flat picture is one
colour (`closeNearest` in `closeTargets.ts`). M87 goes on in to its black hole, and so do
TON 618, Phoenix A and Holmberg 15A, which are [modelled](giants.md). What is drawn in depth can be
gone into. The Magellanic Clouds are seen from about Earth.

Two fingers zoom even where one lands on a name or the ruler's distance
(`src/ui/fingersOnNames.ts`), here and round every body.

### Inside Earth

Zoom in past the closest globe imagery to open **Inside Earth**. Use the wheel, a pinch or
the + and − controls to move continuously towards the core and back to the surface. The depth
list follows the zoom. Each layer stays in place as its neighbours move out of frame.
An **Inside Earth** shortcut appears beside + as you approach the surface.
**Explore → Earth** offers the same shortcut at any distance.

Entering pauses playback and replaces the timeline and map controls with a depth list.
Zooming out, Escape or the close button restores the previous date or geological age,
surface camera and layers. Playback stays paused.
The address records the selection (for example, `?interior=outer-core`). Changing shells updates
that entry so browser Back leaves the cutaway in one step.

Select a layer on the globe or in the list to study it. **Close-up** or selecting it again
centres the orbit on its cut face. The inner core stays intact. **Expose** temporarily hides
the layers above the selection so you can turn it to see the far side. **Restore** or a change
of layer brings the full cutaway back. Drag to rotate and right-drag or drag with two fingers
to pan. With the globe focused, use the arrow keys, +, − and Home. **Reset view** fits the
selected shell. **Whole Earth** fits the globe.

The cutaway represents the present-day global average in
[Dziewonski & Anderson (1981), PREM, Table I](<https://doi.org/10.1016/0031-9201(81)90046-7>).
Its depth readings follow the model's radii, including its 3 km ocean. **How we know & sources**
explains the seismic evidence and the simplifications in the model.

**Heat** illustrates the rise in temperature with depth. The numbers refer to particular
depths or boundaries. The crust example comes from [GFZ’s KTB borehole in Germany](https://www.gfz.de/en/section/geomechanics-and-scientific-drilling/infrastructure/ktb-deep-crustal-lab).
The mantle estimates use [Katsura’s adiabatic profile](https://doi.org/10.1029/2021JB023562).
The core boundary ranges follow [Fischer’s review](https://doi.org/10.1002/9781118992487.ch1).
The colours are illustrative and carry no numerical scale.

Switch to **Materials** to compare the same textures in neutral light. The scale bar always
applies to the globe. The grain sizes are enlarged and the lighting is simulated. The crust and
upper mantle use [Yosemite granite](https://www.nps.gov/yose/learn/nature/granite.htm) and
[spinel peridotite](https://naturalhistory.si.edu/explore/collections/geogallery/10026173) as
examples. The deeper textures illustrate [high-pressure mineral experiments](https://doi.org/10.1038/s41586-023-06215-0),
[liquid metal in motion](https://www.usgs.gov/faqs/how-does-earths-core-generate-a-magnetic-field)
and [models of inner core crystals](https://doi.org/10.1038/s41561-021-00761-w).

## 3. Destinations

A destination is a named view worth arriving at. It is data, not code:

```ts
interface Destination {
  readonly id: string; // stable, used in links: 'moon-landings', 'human-origins', 'ancient-australia'
  readonly label: string;
  readonly topics: readonly Topic[]; // may be several
  readonly description: string; // one or two sentences
  readonly questions?: readonly string[]; // suggested questions it answers
  readonly arrive: Arrival; // body, place, time or age, span, layers, camera distance, selection
  readonly fit?: TimeFrame; // the interval "Fit this topic" restores, with precision
  readonly needs: readonly Layer[]; // data that will load on arrival, never on import
}
type Topic = 'space' | 'earth' | 'life' | 'people' | 'climate';
```

Decisions:

- **Topics and layer groups are separate on purpose** (groups renamed in #728). Topics (Space, Earth, Life, People,
  Climate) organise _destinations_ in Explore. The Layers panel keeps grouping by what is drawn,
  but its group names are aligned with the topic words so the two read as one vocabulary:
  People → **People**; Earth and life → **Earth** and **Life**; Climate and air → **Climate**; Sky
  and events → **Space**. (Renaming is part of #728.)
- **The registry is built from what exists, not beside it.** `arrive` reuses the layer catalogue's
  `arrive` and search anchors' shape; a layer's "Go to available data" becomes a destination
  lookup. Missions and landings stay search results; a "Moon landings" destination opens the
  mission list rather than duplicating it.
- **Where it lives.** Features may not import each other, and destinations point across many
  features, so the registry lives in `src/explore/` (a new top-level folder in the `text` tier,
  importing only `state/` types and `text/` anchors) and holds ids and descriptions only. Each feature still
  loads its data lazily when its layer turns on.
- **Arrival replaces, it does not merge.** Selecting a destination replaces: time (or age) and
  span, body in focus, camera, selection, and the destination's layers. It **preserves**: display
  settings (calendar, figures, culture, borders source), and layers the reader turned on that
  draw in the new span. Layers that cannot draw there stay on, shown as out-of-reach chips —
  never silently dropped.
- **Coverage is stated, never invented.** A destination only offers a view its data supports; its
  arrival shows each active layer's reach (see §6).

**All subjects (#750).** Under each topic Explore shows **Start with a question**, then **Views**
(including famous eclipses under Space and Life through time under Life). **All subjects** lists
every layer from the catalogue that Layers uses (`src/explore/subjects.ts`), so a layer
added to the catalogue is discoverable without a second list. A test holds that every layer is a
subject under one topic. Picking a subject turns its layer on and, where it draws nothing on the
span shown, goes where its data is: its own moment, or a span's (the ice ages at the Last Glacial
Maximum, 540 Myr at 66 Ma, Earth's history at 2.5 Ga). That is an explicit navigation, like a
destination; a layer toggle in Layers still never moves time. A story of life opened here or from
Search begins as one begun in Life does: any other story ends (#2246).

## 4. Links and history

- A link keeps describing the **resulting state**, as today; old links read exactly as before.
- Arriving at a destination adds `explore=<id>`, so the line under the date ("Exploring Human
  origins") and Fit this topic survive reload and sharing. It stays while the reader explores
  from there, by hand, in time or space: it says where they arrived from, and Fit this topic
  shows whenever the view has left the destination's time. Opening a search result or another
  destination replaces it. (As built in #729; this replaces dropping it on a change of span.)
- Arriving is a **step** (`urlSync.step()`): Back returns to the view before, including time and
  selection. Scrubbing and layer toggles keep replacing the current entry, as now.
- What opens over the view without changing it (a nebula, a film in it) is not in the address. It
  has a step of its own all the same (`src/ui/backStep.ts`), so Back leaves it and not the site. The
  view under it stays as it is, and closing it by any other means takes the step back.
- What is picked before the page has loaded its catalogues is a step too (`shell/firstDraw.ts`): the
  view the page opened with is drawn first, and is what Back returns to.
- Back out of a close-up is **flown**, as its own way out is. A black hole's shrinks back to its ring
  in the Galaxy. Where the step before was somewhere else, it shrinks into the camera's flight there.

## 5. Time

- **One Time control**: the moment (date or age, with BCE/CE and ka/Ma/Ga), the visible range, the
  presets, play, and **Fit this topic** when a destination or selection has a frame.
- **Fitting**: a destination or selected object (mission, dated find, geological age) proposes a
  frame with padding and a precision (days for a mission, thousands of years for a find, millions
  for an age). Fitting picks the preset whose renderer can show it and says so in one line
  ("Showing 70–40 thousand years ago").
- **Manual exploration is respected**: once the reader scrubs or zooms the range, nothing refits it
  until they press Fit this topic or pick another destination.
- **No single slider** from 4.6 Ga to today; the presets keep their own scales and the boundaries
  between them never imply a continuous reconstruction across them.

As built in #730:

- **Go to a time**: the date in the header is the button that opens it (named "Go to another date
  or age", the date its description). Typed years ("1969", "44 BCE", "AD 33") and ages ("60 ka",
  "100 Ma", "3.5 Ga", "today") are read by `src/time/timeEntry.ts`; a bare "−44" is refused,
  asking for the era. A year of the last 11,700 years opens in the years on the reader's day and
  hour; an older year or any age opens in deep time on the narrowest range that draws it
  (`src/explore/timeJump.ts`). Each is a history step; camera and layers stay.
- The dialog says the moment and range shown, and which layers on have no data there, with
  their reach.
- **Range presets**: Years · Ice ages · 540 Myr · 4.6 Gyr keep their place beside Layers, now
  named "Time range presets". A zoomable range within a preset, and moving the presets and Fit
  this topic into one panel with the bar, are left for later: each bar keeps its own scale, so no
  range implies a reconstruction across them.

## 6. Coverage states

Every active layer chip and every destination shows one of:

| State             | Shown as                                     | Action                   |
| ----------------- | -------------------------------------------- | ------------------------ |
| Draws here        | Chip in colour                               | Remove; open its Why     |
| Outside its time  | Chip outlined, "from 10,000 years ago"       | **Go to available data** |
| Outside its place | The layer's note ("no finds near here")      | None (the map says so)   |
| Loading / failed  | Chip with spinner / "could not load" + retry | Retry                    |

As built in #751: a layer may declare in the catalogue the times its data covers (`covers`:
years, millions of years, known gaps), and `src/state/activeLayers.ts` works out each layer's
coverage at the moment shown: **available**, **other span**, **outside** its record, or a known
**gap** (the ozone hole in 1995). The chip says why in visible words, not only a tooltip, and
offers Go to its nearest data (a year, or a span at a moment of its own); Go to a time lists the
same words. Available does not claim data at every place. Where its record has data, a feature
on the contract may also report its load (`load()`): **loading** (the chip is busy) or **failed**
("could not load", with Try again); the ozone layer reports its own, and the rest follow.

## 7. The three journeys

| Step        | Moon landing                                                | Human origins                                                             | Ancient Australia                                                                 |
| ----------- | ----------------------------------------------------------- | ------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| **Today**   | Search "Apollo 11" → result → mission view. Works.          | Know to pick Ice ages, then Humans; genomes are under Years, separately   | Pick 540 Myr, turn the globe, Fossils chip; rocks only in Years                   |
| Entry       | Explore → Space → _Moon landings_, or Search                | Explore → People → _Human origins_ ("Where were the first Homo sapiens?") | Explore → Earth → _Ancient Australia_ ("What did Australia look like 100 Ma?")    |
| Arrival     | Mission list; picking one opens the mission view (exists)   | Ice ages preset, ~315 ka (Jebel Irhoud), Humans on, Africa in view        | 540 Myr preset at 100 Ma, Australia centred, plates and fossils on                |
| Time change | Mission interval, fitted (exists); Fit restores it          | Fit spans 315–40 ka; scrub to dispersal; preset to Years for genomes      | Age entry (e.g. 250 Ma); presets; Fit returns to the destination's age            |
| Related     | Landing → the place on the Moon; mission → destination body | Find → dispersal model; Years → ancient genomes in the region             | Fossil count → lineage (tree); rock (Years) → "the Earth when it formed" (exists) |
| Return      | Back → the list / view before                               | Back → previous range and selection                                       | Back → previous age; Explore keeps the topic open                                 |

Each journey must work by keyboard and touch (#732).

## 8. Wireframes

### Desktop

```
┌──────────────────────────────────────────────────────────────────────────────────────────┐
│ HISTECLIPSE  [◎ Explore]  [⌕ Search]               [▤ Layers]  [◐ View ▾]   [⛶ Full view] │
│ 60,000 years ago · Quaternary                                                              │
├───────────────────────┐                                                ┌─────────────────┤
│ EXPLORE        ✕      │                                                │ JEBEL IRHOUD  ✕ │
│ Space Earth Life      │                  ( globe )                     │ 281–349 ka      │
│ [People] Climate      │                                                │ Sources · Why   │
│                       │                                                │ Related         │
│ Human origins       › │                                                │ › Dispersal     │
│  Where were the first │                                                │   from Africa   │
│  Homo sapiens?        │                                                │ › Ancient DNA   │
│ Ancient DNA         › │                                                │   in the region │
│ Ways of life        › │                                                └─────────────────┤
│ States and empires  › │                                                                  │
├───────────────────────┘                                                                  │
│      ┌────────────────────────────────────────────────────────────────────────────────┐  │
│      │ ▶  ‹  [ 60 ka ▾ ]  ─────────●──────────────  315 ka … 40 ka   [Fit this topic]   │  │
│      │ Years · [Ice ages] · 540 Myr · 4.6 Gyr        speed 50 kyr/s                     │  │
│      │ (Humans ×) (Ice sheets ×) (Ancient DNA: from 10,000 years ago → Go)              │  │
│      └────────────────────────────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────────────────────────────┘
```

- Explore and Layers take the same side (the right, as Layers does today) and only one of them
  is open at a time; the detail sheet takes the left. The globe keeps the centre. (As built in
  #727: in the header's tools Explore keeps its word; Boundaries and Full view show their icons
  alone, so the row leaves the site's name clear.)
- The span switch moves into Time as presets; layer chips sit under the time bar in every span.
- Layer explanations move to each chip's Why, not under the bar.

### Phone

```
┌──────────────────────────┐   ┌──────────────────────────┐   ┌──────────────────────────┐
│ HISTECLIPSE   ◎  ⌕  ▤  ◐ │   │ HISTECLIPSE   ◎  ⌕  ▤  ◐ │   │ HISTECLIPSE   ◎  ⌕  ▤  ◐ │
│ 60,000 years ago         │   │                          │   │                          │
│                          │   │        ( globe )         │   │        ( globe )         │
│        ( globe )         │   │                          │   ├──────────────────────────┤
│                          │   ├──────────────────────────┤   │ ═══  JEBEL IRHOUD     ✕  │
│                          │   │ ═══  EXPLORE          ✕  │   │ 281–349 ka               │
│                          │   │ Space Earth Life People… │   │ Related                  │
├──────────────────────────┤   │ Human origins          › │   │ › Dispersal from Africa  │
│ ▶ [60 ka ▾] ───●───  Fit │   │ Ancient DNA            › │   │ › Ancient DNA here       │
│ (Humans ×)(Ice sheets ×) │   │ Ways of life           › │   │ Sources · Why            │
└──────────────────────────┘   └──────────────────────────┘   └──────────────────────────┘
      at rest: time only            Explore sheet                 detail sheet
```

- **One bottom sheet at a time** on phones: Explore, Search, Layers, View options or detail.
  Opening one closes the other; the time strip collapses to one line under a sheet.
- The header keeps Explore visible on phones in portrait, with Search beside it where it fits.
  The other tools use icons with labels for screen readers. The date sits below.
- Science panels and marker cards share three phone positions. Drag the grip or a marker's
  heading to move between the map, half view and full view. Keep the text independently
  scrollable. Lowering a card keeps the map interactive and preserves the selected evidence.
  Tapping the grip returns to the previous reading height. Close or Resume restores the timeline.

### A picture in a story

A tap on a picture makes it large where it is, and nothing opens over the view. The corner takes more
room, the rest of the story is set aside, and the place told of stays in sight. The larger file is
asked for only then. The source, **Full size** and the credit with its licence are under it. Where a
picture would hardly grow whole, as on a phone, it is drawn larger than its frame about the point
that was tapped, and moved about by touch. Another tap, **Make smaller** or Escape makes it small
again, and the story is where it was left. Escape then puts the story away. The year's bar waits
under the corner meanwhile, and the view does not move on a wide screen.

`sourceImage` (`src/ui/sourceImage.ts`) does this for every picture in the corner, in Life's panel
and in its card of a find. On a page of its own over the view, such as the museums' collections or
the fossil explorer, a picture still opens over that page. So it does in the time bar's own notes.

### Markers on Earth

A tap on a marker flies all the way to it, at a distance that suits its size, as one step that Back
returns from. Its story stands in the corner of the view, with no card over the scene. Zooming in to
one by hand tells of it too, once the view has stayed with it for a moment; zooming out, or turning
to somewhere else, lets it go. A step within its story, such as how it was dated, opens in the same
corner, with the way back over its title. Escape puts the story away, as its button does. On a phone
the corner takes the foot of the screen and the marker stays in sight above it. `markerTeller`
(`src/ui/told/markers.ts`) does this for a layer: give it what is told of each marker and how near
to go, and `keep` it told where the view is. Volcanoes, sediment cores, impact craters, caves, dams,
Roman mines and the places of Ice and snow, of the mass extinctions and of Snowball Earth use it.
What a passage or a link names before it is marked, `ask` goes to once it is.

Fossils do the same on the 540 Myr span, each cell with the land of its time round it. Its finds,
where it lay then and the genera found most are in sight; its picture, records and source follow.
**Enter the tree** from it leaves the corner to the tree. With a genus's tree raised over Earth, a
tap alone tells of a cell. The full-screen fossil explorer keeps a reader of its own.

The finds of ancient people, the places where their DNA was read and the routes argued for are told of
the same way (`src/features/humans/told.ts`): a route from as far as it takes to see the whole of it.
A find not marked at the moment shown is gone to at its own date. What has no place of its own, such
as a species, an interbreeding or an answer argued for, is told in the corner over the view as it is;
asked for from a find, it is a step within the find's story.

The places where ancient genomes were read do the same in historical time, a count at a time
(`src/features/genomes/told.ts`). A place in the region, its people, the lines they share and how they
were dated are steps within its story. A place's own story is told where the place is, a step at a
time, and the years go with the view from one story to the next.

The sources of Extraction's curves and of Metals are told in the same corner, beside the curve or the
cube they are of.

## 9. Keyboard and focus

- Header order: Explore, Search, Layers, View, Full view; then the sheet that is open; then Time.
- Opening a sheet moves focus to its heading; Escape closes it and returns focus to the button
  that opened it.
- In Explore, arrow keys move between topics. Enter opens a destination. A question at the top
  closes the panel to show the answer. For named destinations the panel closes on phones and
  generally stays open on desktop, with the destination marked current.
- Time: the moment is a text field accepting "1969", "44 BCE", "60 ka", "100 Ma"; arrow keys step
  it; presets are a radio group.
- Every chip is a button with its state in its label ("Humans, drawing; remove").

## 10. Related discoveries (#731)

Cards end with a short **Related** list, each link saying where it goes and any change of time;
the card closes first and Back returns. A story in the corner offers the same under **Where next?**.
As built: a crater → the Earth when it struck (its dated range's middle, within the last 540 million
years, facing where the plates had it, from far enough to see that side of it); a human find
→ the dispersal models (unless one is drawn) and Ancient DNA near where it was found (3000 BCE, in
the years); a fossil → the climate then (same moment, temperature on); a craft → its mission's
journey (unless it is the mission followed). Fossil cards keep their own action to explore a lineage.
The relations live in `src/explore/related.ts`.

### Ask a question at a pin (#1870)

From Earth's zoom controls choose **Why here?**, then tap the globe. With no
layers on, try a place near Athens in 2024. **What rock lies here?** checks
today's surface map. A place outside its coverage gets a gap message.
**What changed in the ice ages?** takes the same pin to 21,000 years ago.
Try that question over the North Sea with a sea layer on. Use Back to
reopen the evidence, then Forward to return to the ice.

In 500 BCE, turn on **States and empires** and choose a place in Persia
(32.5°N, 51.7°E). Ask **How did people live here?**
The date stays put. The regional assessment names the year it describes,
which may differ from the year on the globe. Starting with **Ways of life**
can offer the reverse route. A question only adds a map if it can leave the
existing layers in place. **What does the sky look like?** opens the sky from
the pin at that same moment. Back returns to the place and its evidence.

### Follow a place into deep time (#1868, #1870)

Pin Athens on Earth and choose **Ice ages**. Move the slider to 21,000 years ago.
The coast moves while the pin stays at today's coordinates. Choose **540 Myr**.
A dated find can have a reconstructed position, but a pin alone cannot identify
the plate it travelled with. These maps hide the pin and explain why in the time
bar. On a short phone, expand the bar or scroll its notes. **Show pin in…** returns
to the named calendar year and centres the pin. The year follows the usual zoom
rule, including any more recent Holocene year you chose. Back restores deep time.

From **Explore → Life → Life through time**, try these questions in **Related** on
a find. Opening a find pauses the story, and **Resume** continues at the same pace. Each answer
flies to the other record and tells of it in the same corner. **Stay at** keeps the time window.
**Go to** names the new age. Browser Back restores the previous find and time cursor.

- **The road to mammals** · From Lystrosaurus across the end-Permian, compare the
  South China reefs or Antarctic polar forests. The boundary age helps compare
  the records. The timing of the land and sea changes remains disputed.
- **Apes before Homo** · From Site G at Laetoli, compare the hominin footprints
  with three-toed horse prints. The two trails share a map point because the
  exact site of the horse tracks is uncertain.

## 11. Changes to the epic's plan

- **#726** builds `src/explore/` from the layer catalogue's `arrive` and search anchors; it does
  not add a second state model. It adds `explore=<id>` to links (§4).
- **#728** can start before #727 for its chip part: active-layer chips in every span replace the
  deep-time chips (friction 2), independent of Explore. Renaming the layer groups (§3) is part of
  it.
- **#729** can start with missions right after #726: the mission view already fits its interval;
  generalise it to dated finds and ages.
- **#727/#728** add parts outside `app.ts` (which is near its line limit); #606 (a parts registry)
  would help but is not a prerequisite.
- Journey 3 (Ancient Australia) is the hardest test of §5 and should be checked first in #729/#730,
  not last.

## 12. Decisions on the open questions (2026-11-15)

1. Explore replaces the first visit's "Start with a famous eclipse". The welcome offers
   **Browse questions**, and **Famous eclipses** under Space opens the list.
2. On wide screens named destinations can keep Explore open. Guided questions close it.
3. Questions appear in Explore and through Search. The globe stays clear until a reader asks.

## 13. Validation (#732, 2026-11-15)

**Journeys.** The three reference journeys run from Explore with no span chosen, on desktop and on
a phone (`e2e/navigation.spec.ts`, and human origins in `e2e/journeys.spec.ts`): entry by
topic, a useful arrival, a change of time (Go to a time, Fit this topic, the mission's own
interval), a related discovery from a card, and Back to where the visitor was. Shared links
restore each view, and `?explore=<id>` opens a destination on its own.

**Keyboard and screen readers.** Explore's topics are a tab list (arrow keys, Home, End); every
panel closes with Escape and gives focus back to the button that opened it; the date is a
button named for what it does; chips and Related links are named for their layer or subject;
messages that change (the line under the date, a time that cannot be read) are announced. Each
is covered by DOM tests in `src/features/explore/` and `src/features/layersPanel/`.

**Weight.** Against `main` before the epic (0a8d96e0), built the same way: the main script grew
from 226.2 KB to 232.4 KB gzipped (+6.3 KB, 2.8 %), the main stylesheet from 13.3 KB to 14.1 KB.
A bare first visit makes the same 25 requests (13 of them data) and a deep-time link the same
22: the destinations, frames and relations are code, and no layer's data loads until it is on.
No new work runs while the view is idle.

**Tests and CI.** The whole Playwright suite, desktop and mobile, passes against the epic's build
(484 passed, 12 skipped; only the live-site header test fails, as it does on any local preview).
CI on a pull request took 3.5–5.2 minutes during the epic, as before it (4.6–4.9).

**Friction left.** Each time range keeps its own bar, so a range within a preset cannot be zoomed;
the deep-time bar's own chips still switch layers beside the chips by Layers; the Explore
panel and Layers share one side, so they cannot be compared side by side. Each is noted above
where it applies.

### Validated again (#753, 2026-12-25)

The follow-up epic (#748) closed the first two kinds of friction above. Each promise, and the
check that keeps it:

| Promise                                                                                     | Check                                                                                        |
| ------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Find a Moon landing and play its interval                                                   | `e2e/navigation.spec.ts`                                                                     |
| Human origins, then ancient DNA, and Back through both                                      | `e2e/journeys.spec.ts`                                                                       |
| Ancient Australia fits its 120–80 million years; a swipe slides the bar and Fit restores it | `e2e/journeys.spec.ts`                                                                       |
| Warming, ocean heat and ozone found under All subjects                                      | `e2e/navigation.spec.ts`, `src/explore/subjects.test.ts`                                     |
| A gap in the ozone record, or a year outside it, says so and offers the nearest data        | `e2e/coverage.spec.ts`, `e2e/ozone.spec.ts`                                                  |
| Shared and older links, reload and Back keep the time and the window                        | `e2e/journeys.spec.ts`, `e2e/yearsWindow.spec.ts`, `src/state/url.test.ts`                   |
| Focus, Escape and touch; one sheet at a time, with time in reach                            | `e2e/timeArea.spec.ts`, DOM tests in `src/features/explore/` and `src/features/layersPanel/` |

**Weight.** A bare first visit makes 23 requests, 13 of them data (25 and 13 before). A deep-time
link makes 20 on desktop and 19 on a phone (22 before). None came in the next three idle seconds.
The start-up script is another matter: 870 KB gzipped, against 232 KB for the main script in
November, and the stylesheet 45 KB against 14. About 530 KB of the script's 2.7 MB before
compression is data built into it. The source registry and the museum specimens, 84 KB gzipped,
need not load at the start. #220 tracks it.

**CI.** The last five completed runs on `main` took 6.3 to 8.9 minutes, over the 5-minute target
(3.5–5.2 in November). The browser suite grew with the subjects. #1922 tracks it.

**Still ahead.** Lanes showing where each layer has data in time are #1067. Explore and Layers
still share one side.

## 14. From T. rex to the impact (#1866)

**Explore → Life → From T. rex to the impact** opens the globe at a Tyrannosaurus fossil
site. The 70 Ma date represents a five-million-year interval in the fossil data. Lift the
gold marker to explore the family, then land on a find. **Temperature** switches the modelled
surface temperature on and off at the selected place and time.

**Chicxulub impact · 66 Ma** moves to the reconstructed impact site. **Play impact** gives the
timeline to the existing impact clock, from the approach through the aftermath. **More** opens
the records and sources, **Deep time** restores the geological timeline, and **Evidence** shows
the site's observations and citations under the date. You can still turn Earth, play or scrub
the clock while reading. The general Mass extinctions subject keeps its own starting date.

The two entry links are `?explore=tyrannosaurus` and `?explore=chicxulub`. Neither starts playback.
**Back to fossil** uses the browser entry before the impact, including its camera, find and
temperature setting. A new visitor opening the impact link gets **Start with T. rex** instead.
The navigation check in `e2e/dinosaurJourney.spec.ts` exercises both starting points.

## 15. Find a view by name (#1870)

**Search → Views & texts** offers up to three matching Explore actions above the text
results. A view opens through the same navigation as Explore. A named journey can move
to a particular date. **Show layer** uses the subject's usual time policy. The actions
work while the texts load and if they fail. Papers and Connections keep their own searches.

A person's name finds the person too: everyone who wrote a paper the site cites is listed under
**People**, above the texts, and opens their papers, each leading to where it is cited. The names
come from `data/papers.json` (Crossref and DataCite, by `pnpm papers`, which the pre-push hook runs when a cited paper is missing),
loaded when Search first opens and never at startup. If it cannot load, Papers searches the short
names as before. A name is only a name: two people who share one are listed as one.

| Search              | What opens                                                              |
| ------------------- | ----------------------------------------------------------------------- |
| Dinosaurs or T. rex | The fossil journey at 70 million years ago                              |
| Chicxulub           | The impact site at 66 million years ago, waiting for Play               |
| Mass extinctions    | The general layer, starting at 251.9 million years ago from Earth today |
| Herod               | Compare the two Jerusalem skies or follow both timelines to Passover    |
| VAT 4956            | Compare the two Babylon skies or read the tablet evidence               |

Press **/** to search, **↓** to focus the first matching view, then **Enter** to open it.
After a view change, browser Back brings back the latest search and focuses the chosen
action. Forward returns to the view. A new query or dismissing the restored results ends
that shortcut. The page keeps the query in memory. Only a numeric marker goes into the
prior history entry. Reloading or sharing a view leaves the search behind.

`e2e/searchViews.spec.ts` covers switching from the dinosaur journey to general extinctions,
the historical views, Back and Forward, Papers and finding Chicxulub when the passage
index is unavailable.

## 16. Browse without knowing a name (#1870)

**Explore** opens on topics. **Life** and **Earth** both lead to the fossil journey and
the impact. **People** and **Space** both lead to the Babylonian diary and Herod’s eclipses.
The historical entries start with the observer. Search also offers the comparisons directly.
Each topic remembers its scroll position. The topic buttons stay above the scrolling list.

**A–Z index** lists all destinations, specialist tools and layers in one place. The letter
ranges jump to the first matching row. **Topics** returns to the previous topic. The index
is built from the same catalogues on first use and opens the same views as the topic cards.

A dated view shows its starting date or age. A layer says whether it keeps the current time,
moves to an age or returns to calendar time. For example, **Mass extinctions** goes to
251.9 million years ago from today and keeps the current age from the Chicxulub impact.
The layer and its label use the same rule for choosing the time span. Data coverage within
that span still depends on the layer.

**Age of dinosaurs** opens at 68 million years ago, inside the 70–65 Ma interval of
mapped records. Each number counts records in one area. The general map groups records
by the younger edge of each interval, so exactly 70 Ma falls in the empty 75–70 Ma interval.
The T. rex site uses a separate lineage dataset with intervals centred on the date shown.
Choose a count, find T. rex at 70 Ma or go straight to the Chicxulub impact at 66 Ma.
The return button names the map or fossil and its age. Leaving the map’s time range
restores **Fit this topic**.

When an index choice changes the view, Back restores the list, selected row and scroll
position. Forward returns to the view. The list stays local to the page. A fresh link
opens the view directly. `e2e/catalogue.spec.ts` exercises these paths on desktop and mobile.

## 17. Retrace a journey across Earth and the historical skies (#1869)

Open **Explore → My journey** on the globe, or **My journey** beside a historical
investigation’s clock. Opening the list pauses the investigation. The return button
names the current view when it can be saved. Choosing an earlier stop opens it directly.
Browser Back and Forward retrace that change.

- Start from **Age of dinosaurs**, find T. rex, turn on Temperature and visit Chicxulub.
  The map, the find, its habitat and the impact are separate stops. The map remembers
  the last camera and age. A shared map keeps the dinosaur route available.
  Choose **Play impact**, then **Explore → My journey** to pause the impact.
  **Save current view** keeps this moment as a separate stop as the clock moves on.
  The stop records seconds relative to the strike, alongside the geological date
  of 66 Ma. Reopening it from this tab or a selected journey link restores the
  paused clock and camera. **Return to deep time** gives control back to the map.
  A normal impact link opens at the site with **Play impact** available.
- Search for **Herod** and compare the two eclipses. Scrub the night, then switch to
  **Days to Passover**. The night remembers its minute and alignment. The timeline
  remembers the day, event durations and changes to the Passover dates.
- Search for **VAT 4956**. The Babylon comparison remembers the selected year, Nisannu
  reading, minute from sunset and tablet marks. A visit to a chapter of the diary
  returns to that chapter. Reopening a comparison leaves playback paused.

On a long list, **Latest stop** moves focus to the newest local visit. Back remains
available while scrolling. The sharing controls tell you how many stops you selected.
Saving keeps these choices for all visits still on the list.

My journey collects a visit when leaving a stop, opening the list or leaving the page.
Moving the camera or scrubbing changes that visit. Choose **Save current view** to keep
a moment before moving on. The last 24 stops stay in this tab. **Clear journey** removes
the local list. Shared stops appear separately. Select up to six local stops to create
a link in visit order. Existing Life links still work. A historical stop includes only
the investigation settings. The app reconstructs its public observing site. Search text,
personal locations and unselected stops stay out of the link.

While comparing nights, pan the paired skies or follow a planet over Babylon. Open
**Evidence** and return to **Compare**. The view and the selected body stay in place
while the same comparison is open. On the Jerusalem evidence page, **Compare nights**
shows the moment in the night and **Days to Passover** shows the day. Both put the
keyboard on the paused slider. Browser Back to a different candidate pauses playback.

A fresh comparison opens with its usual framing. Choose Mars, pan both skies
and zoom in. Reload, use Back and Forward, or reopen a saved or shared stop.
Both skies should open paused with Mars selected and the same framing.
**Home** resets the framing around the selected body. In the single observer
view, following a body survives a return visit until you look around freely or
change candidate. Stops omit playback speed, direction and paper reading position.
The cross-subject routes are in `e2e/sharedJourney.spec.ts`.

## 18. Follow a study into the simulator and back (#1869, #1872)

Search for **Impact craters**, open **Connections**, choose **Find path** and enter
**dinosaurs**. The five stops include two papers. On a phone, **Tools** reveals the
search field and graph views. **Expand details** makes space for the selected
study. Collapse it to use the camera buttons again. Opening a citation, expanding
the inspector or using Tools pauses the path.

At **Mass extinctions**, choose **See in simulator**. This opens the general
extinctions view at 251.9 Ma. Use **← Connections 3 / 5 · Mass extinctions** in the
evidence panel or on Earth to resume the same step. Browser Back also returns to
the graph when the visit created a history entry. Forward revisits the simulator.
The graph keeps its camera, expanded text, reading position and source button.
Playback stays paused. From Search, **Return to connections** also restores the open
text, scroll position and **See in simulator** focus. Turn a phone sideways to read
the inspector beside the graph.

Reload a simulator link to see just that scene. Open **Search → Return to
connections** to resume the last reading in this tab. Try it while reading the
second paper on the path. Check the same step, camera angle, zoom, open citation
and scroll position. **Previous selection** also restores the inspector after
**Explore here**. A changed or missing path offers a fresh start. Similar text
remains opt-in on a fresh page.

In **Search**, enter **Teng 2023**, choose **Papers**, expand the additional
views and open a planet near the bottom. Back restores the list, query and
focused button. After reloading, open Search with an empty field. **Return to
paper** brings back that reference with the same sections open. Try **Abbott
2016** to follow a paper into a gravitational wave. External publications open
separately. The viewer cannot remember a page inside a publisher’s site.

This tab keeps the latest graph position and paper position separately. They
use catalogue identifiers and display settings. Typed searches, reading positions
and graph history stay out of shared links. With tab storage disabled, returns
within the page still work. Browser coverage is in `e2e/connections.spec.ts` and
`e2e/search.spec.ts`.

## 19. Read a planet's discovery paper (#1868, #1871, #1872)

From the Milky Way open **Planetary systems**, choose a host star and select a planet. The planet's
card links to its **Discovery paper** when the catalogue lists one. The link opens
in a new tab. Reading evidence pauses the orbital clock. Back in the original tab,
choose **System** to see that same moment across all the orbits. **Play** continues
from there. Browser Back and Forward retrace visits to the system, star and planets.
Within the same open system, the orbital clock keeps its offset as you follow that
route. Switching hosts, leaving the viewer or reloading starts a fresh clock.

On a phone, **Hide details** leaves the chosen body, the orbits and the clock in
view. **Show details** restores the reading position for that body. Focus **Find a
star or planet** to bring the system picker back while the details are folded.

The test in `e2e/exoplanets.spec.ts` uses HD 10180 c and intercepts the publication
URL locally to check the tab handoff independently of the external archive.

## 20. From the past into the years ahead (#2176, #2182)

One bar runs from 1750 to 2100, with today as the hinge. **Climate futures** has no clock of its
own, but for one story that runs past the bar's end. It is opened from the bar, not switched on in
Layers (#2286), so no layer turned on or off moves time. The date, the path and the bar stay in
view beside the panel.

- **The way in.** A button above the slider, on the industrial era's bar. Up to today it says **Go to
  2050** (on a phone whose bar is folded, inside **Year and speed**). Past today it asks **What could 2060 bring
  here?**, for the year shown, and opens the panel at the place in view. Nothing opens by itself, so moving the bar never covers the
  globe. Close the panel and the button is back.
- **Layers keeps a signpost** in Climate, not a switch. It says which year it goes to, then opens
  the panel there. Explore, Search and links open it as before, from the past at 2050.

- **Past today** the globe shows the map for the path picked at the year on the bar. The panel is
  the evidence for that place, year and path. It opens with a few readings. Its subjects, from
  heat and health to emissions, open on demand. A button that names a year moves the bar to it.
  A table names a path as the bar does, with its code small under it (#2418): "Very high" over
  SSP5-8.5. So a column is known by either, and a reader meets the codes the papers use.
- **One topic at a time.** The year's page shows one of seven topics (#2404), picked from a row
  under the path: **Here**, **Heat**, **Water**, **Food**, **Sea and ice**, **Living things** and
  **Stories**. A phone has the row on one line that scrolls sideways. Beside the globe it wraps.
  It opens on **Here**: the place's readings, and by the Thames London's plan to play. Here ends
  in six questions, such as "How far will the sea rise?", and each leads to the topic that
  answers it. A topic is headed by its question and lists its subjects as rows to open:

  | Topic         | Its subjects                                                                                                                       |
  | ------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
  | Heat          | heatwaves and hot nights, malaria and dengue seasons, what the estimates assume, the world's warming and emissions, warming levels |
  | Water         | regional seasons, heavy rain and dry spells, drought, river flow, river floods, storms                                             |
  | Food          | crop yields, fish catches                                                                                                          |
  | Sea and ice   | ocean, snow and ice, sea level in 2150, coastal extremes at the nearest gauge, coasts, the AMOC                                    |
  | Living things | the Amazon, boreal forests, fire weather, permafrost, coral reefs, habitats                                                        |
  | Stories       | heat and work, London's plan, what it could cost, too warm and then back                                                           |

  Each row asks what the evidence can answer. Under **Sea and ice**, for example,
  **How far could seas rise by 2150?** opens the same comparison offered at the end of
  the ocean row. The question stays at the top while the evidence scrolls. Select it
  again to close the row. The year on the bar and both paths stay put.
  The row of topics scrolls away with what is read, so an open subject keeps the panel's few
  lines. Fire weather and permafrost are with the forests, whose row leads to both. **Stories**
  is the stories' shelf: a card each, and a story's row is there once its card has opened it.
  Shut by its name, the row is put away and its card is where the reader is again. The bar's
  **Work hours** shows Stories with Heat and work open.

  A link now keeps the topic. For example, `climateTopic=sea` opens **Sea and ice**. A link
  without a topic still opens on **Here**. Browser Back and Forward retrace topics and maps.
  Adjusting a year or path keeps the same history entry. A shared topic leaves its rows
  closed until the reader chooses what to inspect.

  At the foot of an open row, **Next in Sea and ice** offers the next question.
  It closes this row and moves focus to the next one. **↑ Topics** returns to
  the topic buttons. Both actions keep the time, path and pin.

- **No tabs.** Three subjects have a page of their own, and were tabs over the panel (#2404):
  **Warming levels** in Heat, **Coasts** and **AMOC** in Sea and ice. Each is the last of its
  topic's rows, and is marked › where the others are marked ▸: it leads on, where they open in
  place. Opened, it has the panel to itself, under its name. The globe then shows that
  subject's own map, which the year's other rows would not match: a level of warming that
  belongs to no year, the shore as the sea rises, or for the AMOC the Earth with no map.
  **‹ Sea and ice**, beside the name, goes back to the topic the row is in, with the row in
  view. The name and the way back stay at the top as the page scrolls. Warming levels opens on
  the level the path has reached by the bar's year, so the globe keeps its map. A link that
  named a tab opens that subject's page as before, and the bar's **Coasts** map still brings
  the coasts' page with it.

- **Which map.** The line over the years begins with the maps there are (#2403): **Warming**,
  **Rain**, **Coasts** and **Work hours**. The one on the globe is marked. A tap on another puts
  it there, and the panel turns to its page. A phone has them in a list on the colours' own line,
  so its bar is no taller. While London's plan is on the estuary, the line is the plan's.
- **When.** Under the slider, the bar marks where the globe's map changes (#2403): the years in
  which the path picked passes 1.5°C, 2°C, 3°C and 4°C, each the middle of the 20 years the IPCC
  gives. The level passed is marked. On the Coasts' page the stops are 2050 and 2100, the two
  years with a regional map. A tap on a stop takes the bar to its year. The stops take the place
  of the ages' bands, so the bar is no taller. A phone's track names the stop that matters now
  and leaves the others their dots. A bar longer than 400 years keeps its bands.
- **Where.** On a phone, with the panels put away to see the map, a tap on the globe pins a
  place and the panels' strip says it in one line (#2403): "51.5°N 0.1°E in 2050 · +1.5°C
  warmer", with "More about here" under it. It is the figure the panel reads there, from the
  map on the globe: the level the path has passed by the bar's year, or on Warming levels the level
  picked. A tap on the strip opens the panels, where the place's figures come first. The strip
  keeps its usual words where there is no such figure: no pin, a year before the path's first
  level, the Coasts' and AMOC pages, and the hours heat takes. The site has no list of places'
  names, so the line says where as the panel does. Any panel can give the strip a line
  (`sayOnStrip`).
- **Coasts.** Open **Sea and ice → Coasts** or pick **Coasts** on the bar. The projection
  follows the year. **Try a rise** and **By warming** pause the years and keep the pin
  and camera. Zoom in to see both shores on finer terrain where available.
  A keyboard step or releasing the slider updates the shore. The map key
  follows the choice even with the panel put away. **Projection** restores the path.
  Moving the year slider or pressing Play also returns to it. See the
  [coastline comparison and its limits](coasts-epic.md).
  **Mekong Delta · 30 m** opens a fixed study area. Compare six heights, then use
  **Back to Coasts** to return to the same pin, path and camera. The close-up uses
  its own local sea-level reference and leaves the year alone.
- **Two futures.** With two paths compared on the year's page, a curtain hangs down the globe
  (#2405): left of it the globe wears the map of the path the years follow, right of it the map
  of the path compared with it. Each side is named beside the grip on the line, with its path
  and the level whose map it shows: "Low path, map at 1.5°C" and "Very high path, map at 4°C".
  Drag the grip or use the arrow keys to move the line. The whole 44 px target stays
  within reach at either end, clear of the panel and screen edges. The slider announces
  its position and both paths. A side too narrow for its name goes without. In a year when both paths are at the
  same level the two sides are the same map, and say so. Before either path has passed a level
  there is no curtain. The curtain is the year's page's: Warming levels, the Coasts' page, a row's own
  map and London's plan show the globe whole, and so does the view from out where the Moon
  comes into it. The second map is painted at half the size of the first, to spare a phone's
  memory, and only the side whose map changed is painted again. See the
  [phone comparison check](climate-comparison.md).
- **Return to measurements** (#2461). Rewind to 2020 and choose **Show measured temperatures**.
  The pin stays put. The map compares 2016–2020 with 1850–1900. Use the button under the
  key to return to the projection and path you left. On a direct visit the button offers
  2050 instead. Where the record has no map, choose whether to move to the nearest period.
- **Visit deep time** (#2462). The ice ages scale stops at today. Zoom back in to return to
  the future year, or choose a different age within the Holocene to return to that date.
- **Past 2100** (#2463). The date can run beyond the projections. The slider names its
  limit separately from the selected year. The warming stops remain destinations, with none
  marked current. **Go to 2100** restores the map on the chosen path. Other studies have
  [their own end dates](climate-impacts.md#where-each-measure-ends).
- **Too warm, then back** (#2061) runs to 2300, so it alone has a slider of its own. It opens in
  2150, when a path that went well past 2°C is as warm again as one that stayed lower, but its sea
  is still higher. The bar and the globe stay where they are.
- **One city's plan** (#2060) is London's, wherever the pin is: what is due by the bar's year, and
  [what the site leaves out](climate-adaptation.md). A step's year moves the bar to it. **See the
  23 areas from above** flies to the Thames, where the areas take the place of the climate's
  colours. Shut the row or zoom out, and the colours are back. **Play the plan's 6 steps** (#2395)
  flies there too, and the panel tells one step at a time, from the first still to come. **Next**
  moves the bar to the step's year. The map shows where the step applies (#2396): the areas whose
  walls it is about stay bright and the others go fainter, with what happens to those walls said
  beside them. A colour still means the area's aim. The Thames Barrier is marked and named, in
  the plan's colour at a step about it. The last, 2120, is past the bar's end, which stays at 2100.
  The bar tells the same time (#2397): it shows the years from today to 2100, and the plan's
  dates are stops under its slider, the step's own marked. A tap on a stop goes to its step, and
  the end of the track says that 2120 follows. Dragged or played, the bar moves freely, and the
  panel tells the last step due by its year. On a phone the stops' years are written short
  (’40), or left to their dots on the narrowest. The stops take the place of the ages' bands, so
  the bar is no taller. Under every step the sea's rise by 2100 stays in view (#2398): what the
  plan allows for, 115 cm, and what the bar's path brings at the river's mouth with its likely
  range, as two bars on one scale. With Compare on, both paths. A path the sea's maps leave out
  says "no estimate". On a phone the step's year shares the heading's line and the areas' key
  is one line, so the estuary keeps its half of the screen. A tap on the estuary asks about its
  area (#2398): the map names it beside the pin, and under the step the panel says what the plan
  aims for there, as in "Canvey Island · The same risk as today". On a phone that line takes the
  key's, so the sheet is no taller. The pin the plan was opened with asks nothing until it is
  moved. One level down are the plan's other questions: what could replace the barrier, what
  stays at risk, what it costs and whether it is on track. Beside the globe they follow the
  step. On a phone they wait until the sheet is opened whole. **Leave**, or the browser's Back, puts back the year, the years shown and
  the view from before. **The whole plan** opens the row again, on Stories. The step is in the link, as `plan=london:3`. By the Thames, the
  place's own card for the plan plays it. A step starts from its own top, wherever the panel was
  scrolled to.
- **What could it cost?** (#2060) gives no figure for the world, and says why. It helps the reader
  question one met elsewhere: [what it says](climate-adaptation.md#what-could-it-cost).
- **Heat and work** (#2060) follows the pin: [the hours heat takes](climate-adaptation.md#heat-and-work)
  from a year's heavy work, over four levels of warming. While the row is open its map takes the
  place of the climate's colours, at the highest level the path has passed by the bar's year.
- **Coasts** follows the bar too. **Warming levels** compares four levels of global warming,
  which belong to no year. Under a level's map and readings, **When each path passes this level**
  opens the 20 years in which each of the five paths first passes it, as the IPCC gives them; a
  tap on a path picks it. This was a page of its own, "When?", until the bar marked the path's
  crossings (#2403): a link to it opens Warming levels.
- **Warming levels** (#2183) sit in a row under the temperature strip: 0.5 and 1°C behind us, how
  warm it is now, and 1.5 to 4°C ahead. A tap on one shows its map at the place in view. Browser
  Back returns to the year left. Behind us, a level is dated by the year since which every year
  has been above it. Ahead, by when the path picked passes it as a 20-year average.
- **Back** closes the panel and leaves the place, the date and the bar as they are.

Links from before the change carried the panel's year in `climate=`. They still open at that year.
Links written since keep that place empty and use `t`, as every other view does.

`e2e/climateFutures.spec.ts` follows the journey on desktop and mobile: open a place, play from
2000 to 2100, read the evidence and come back.
