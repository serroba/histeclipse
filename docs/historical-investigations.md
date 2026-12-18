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

## Where to extend the app

- Use `createGuide(id, chapters)` in `src/features/records/guide.ts` for
  shareable chapters. When adding a second case, route the investigation
  slug to one active guide and give readers a choice in Explore.
- For a pair of bodies, `nightRange` in `src/features/records/dateSensitivity.ts`
  accepts an observer, sunset date, ΔT trial and offset test. Check visibility
  separately. The scan covers the entire night, including twilight.
- The paired camera and clock live in `nightViews.ts` and `nightPlayer.ts`.
  The Jerusalem comparison in `eclipsePlayer.ts` reuses the sky panes,
  camera input and playback clock. Keep the time alignment explicit. Elapsed minutes since sunset and minutes from eclipse maximum
  answer different questions.
- `longitudeGuide` draws a constant ecliptic longitude. A new record may
  require a different overlay. Keep the Babylonian cubit, alternative month
  starts and night 8 correction local to VAT 4956.

## Which eclipse could Josephus have described?

Open `/#investigations/herod` to see both skies together.
The six-hour comparison starts at greatest eclipse. Select **Start** and
**Play** to replay from three hours before maximum. Select **Time since
sunset** to compare the same interval into each night until the first
sunrise. Dates change at local mean midnight. The clocks use Jerusalem’s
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
compare just the two featured events. A one-day shift tests calendar
uncertainty within a month and does not test intercalation.
