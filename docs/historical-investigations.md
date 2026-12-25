# Comparing contested historical dates

The [Babylon investigation](vat-4956.md) starts with a narrow question a reader
can test. Where was the Moon relative to β Virginis early in the evening?
The same approach works with other records if each case defines what counts
as evidence before comparing dates.

## What a new case needs

1. **A passage and a question.** Link to the text and identify what survives,
   what an editor supplies, and what the model assumes. Keep alternate
   readings selectable. Explain what the observation could rule out.
2. **Candidate nights.** Give each a source, calendar, evening date and
   observing place. Say when a place is only a proxy. Keep local sunset,
   astronomical year numbering and the civil date after midnight distinct.
3. **An observable.** For a direction, test only the coordinates the record
   gives. For an eclipse, test the overlap of the relevant phase with the
   local observing window. State tolerances, time resolution and uncertainty.
4. **A fair comparison.** Apply one rule to all candidates. Show the actual
   measurements alongside the verdict. Distinguish a closer miss, a fit,
   missing data and a body below the horizon. Allow multiple fits or none.
5. **A historical conclusion.** Identify the independent evidence needed to
   connect a sky event to the event being dated. Keep related observations
   together so repeated descriptions do not inflate a score.

## Walk through a case

Choose **Explore → People → Babylonian diary** or **Herod’s eclipses**. The
app starts at the observer's location in the selected year. Drag across the
sky, tap the Moon to magnify it, or choose **Horizon** to look back toward
the rooftops. The skylines illustrate the viewpoint. They play no part in
the visibility tests.

**Compare** shows both nights. Drag or zoom either sky to adjust both.
Select a year to put that candidate on the app clock. **Stand here** puts
you in its sky. **Earth** returns to the globe. Pull the person upward
from the observing site to raise the two skies, or tap to complete the
motion. **World timeline** keeps the selected place and instant and
restores the usual time controls.

Use **Copy link** to share the view, candidates, clock and selected reading.
An investigation is part of the app's URL. Browser Back steps through its
views. Playback updates the current entry. Old `#investigations/` links
still open the corresponding view.

## Where to extend the app

1. Register the case's ID, candidate years, initial alignment and validation
   of any extra URL fields in `src/state/investigation.ts`. The historical
   slug `jerusalem` identifies the diary observed in Babylon. The question
   being dated is the destruction of Jerusalem. Add the entry point in
   `src/features/explore/index.ts`.
2. Add a factory to `studyCases` in `src/features/records/studyCase.ts`.
   A case provides two candidate frames at the same slider position. Each
   frame carries the site, exact UT, local civil date, Moon direction,
   camera aim, sky moment, evidence marks and verdict. A clock aligned to
   sunset ends at the first sunrise. Keep the two absolute times distinct.
   For a pair of bodies, `nightRange` in `dateSensitivity.ts` accepts a
   place, sunset date, ΔT trial and offset test. Test visibility separately.
3. Supply the case's sources and interpretation in `studyEvidence.ts`.
   The diary uses `longitudeGuide` for its target. Its cubit, month starts
   and night 8 correction belong to this record. An eclipse uses phase
   and shadow depth. Introduce any different observation controls in
   `studyBar.ts`. A daily chronology also needs a day limit, a civil date
   function and event lanes like `dayTracks.ts`.
4. Reuse `study.ts` for app navigation and clock changes, `observer.ts` for
   the app sky, and `lift.ts` and `liftSkies.ts` for the shared globe and
   two cameras. Life and the historical investigations both use
   `src/ui/horizonMotion.ts`. Check the observation model against known
   values separately from testing the gestures, shared URL and transitions
   in a browser.

## Which eclipse could Josephus have described?

Open `/?investigation=herod:compare` to see both skies together.
The six-hour comparison starts at greatest eclipse. Move the slider to
the left edge and select **Play** to replay from three hours before
maximum. Select **From sunset** to compare the same interval into each
night until the first sunrise. Dates change at local mean midnight. The clocks use Jerusalem’s
longitude (35.235° E) and the app’s ΔT model.

The phase label uses the same shadow cone as the Moon renderer. The
percentage measures how much of the lunar diameter lies inside the umbra.
The tests locate ten phase boundaries by bisection in the rendered shadow
model. Each lies within two minutes of the catalogue peak plus or minus
half the published phase duration. These symmetric estimates approximate
individual contacts. The largest difference is 1.54 minutes.

[Antiquities 17.167, 17.191 and 17.213](https://greekdoc.com/DOCUMENTS/josephus/ant-17.html)
relate a lunar eclipse, Herod’s death and a later Passover. The eclipse passage
does not specify totality or the hour. A deeper eclipse alone cannot decide
the date.

Start with two test nights from [NASA’s lunar eclipse catalogue](https://eclipse.gsfc.nasa.gov/LEcat5/LE-0099-0000.html).
These are Julian catalogue dates at greatest eclipse. Derive the local
evening for playback from each instant.

| Catalogue ID | Julian date      | Astronomical year | Phase   |
| ------------ | ---------------- | ----------------- | ------- |
| 04813        | 13 March 4 BCE   | −3                | Partial |
| 04821        | 10 January 1 BCE | 0                 | Total   |

**Days to Passover** advances the two calendars by the same number of days.
Select an event to read the passage summary. Try **Shorter example** or
**Edit durations** to see which conclusions depend on the estimates.
The day view lights Earth at local mean noon for orientation. It assigns
no time of day to the events. **Sky** restores the observing night.

### Visibility from 8 through 1 BCE

Under **Evidence**, select Jerusalem, Jericho or Caesarea and a ΔT estimate.
The table covers all 21 NASA entries 04803–04823. It holds dynamical time
fixed and varies Earth rotation using the project model, either end of its
one-standard-error range (about 265–267 seconds) and NASA’s tabulated ΔT.
The two animated skies continue to show the Jerusalem model.

For each event check the geometric altitude of the Moon’s centre at
maximum and at estimated ingress and egress of the umbra. For the eight
penumbral-only eclipses use the outer shadow instead. Six eclipses have
some umbral phase above the horizon in all twelve trials.

| Julian date        | Jerusalem at maximum | Dark phase under the default model |
| ------------------ | -------------------- | ---------------------------------- |
| 18 November 8 BCE  | 13.7°                | Sets near the end, sensitive to ΔT |
| 23 March 5 BCE     | 31.3°                | Above throughout                   |
| 15 September 5 BCE | 48.9°                | Above throughout                   |
| 13 March 4 BCE     | 39.6°                | Above throughout                   |
| 10 January 1 BCE   | 69.6°                | Above throughout                   |
| 29 December 1 BCE  | −2.4°                | Rises during the eclipse           |

The site coordinates approximate locations, without terrain or atmospheric
refraction. Twilight, haze and local obstructions could prevent observation.
The screen establishes geometric opportunities only. It cannot identify
an eyewitness or decide the regnal chronology. The Passover timelines
compare just the two featured events. Small shifts test
uncertainty within a month.

### If a month was added

**Edit durations** also moves either Passover by a lunar month, counted as
30 days. No record says whether a month was added in either year.

| Passover       | Days available | Published 40 days | Sun at Passover |
| -------------- | -------------- | ----------------- | --------------- |
| 11 April 4 BCE | 29             | 11 days too late  | Aries           |
| 11 May 4 BCE   | 59             | 19 days to spare  | Taurus          |
| 12 March 1 BCE | 62             | 22 days to spare  | Pisces          |
| 11 April 1 BCE | 92             | 52 days to spare  | Aries           |
| 11 May 1 BCE   | 122            | 82 days to spare  | Taurus          |

[Antiquities 3.248](https://lexundria.com/j_aj/3.248/wst) places the Passover
sacrifice when the Sun is in Aries, from 23 March to 23 April (Julian) in
both years. Only the published months meet that rule.
[Sanhedrin 11b](https://halakhah.com/sanhedrin/sanhedrin_11.html), a later
text, asks for two of three signs before adding a month: unripe grain,
unripe fruit or a late equinox. A month earlier in 4 BCE is the full moon of
the eclipse, so the app leaves it out.

What depends on the events between the eclipse and Passover:

- The 4 BCE eclipse fits if the events took under 29 days, or if a month was
  added. It fails with the published durations and the usual month.
- The 1 BCE eclipse fits with the published durations in all three months.
- Neither result dates Herod’s death. That needs evidence for his reign.
