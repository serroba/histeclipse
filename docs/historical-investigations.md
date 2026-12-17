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
- For a pair of bodies, `nightRange` in `src/tablets/dateSensitivity.ts`
  accepts an observer, sunset date, ΔT trial and offset test. Check visibility
  separately. The scan covers the entire night, including twilight.
- The paired camera and clock live in `nightViews.ts` and `nightPlayer.ts`.
  Extract the two dates, observer, frame calculation and overlay from the
  Babylon-specific code when adding another case. Keep the time alignment
  explicit. Elapsed minutes since sunset and minutes from eclipse maximum
  answer different questions.
- `longitudeGuide` draws a constant ecliptic longitude. A new record may
  require a different overlay. Keep the Babylonian cubit, alternative month
  starts and night 8 correction local to VAT 4956.

## Proposed next case — Which eclipse could Josephus have described?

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

Use Jerusalem as an explicit trial location. Show the Moon’s altitude,
the interval in Earth’s dark shadow and local sunrise on each timeline.
Check each contact against independent circumstances before drawing the
shadow. The app’s `lunarSemiDurations` uses an approximate speed. Flag
borderline visibility when changes in ΔT or contact timing affect it.

Test the year-zero conversion, a phase spanning midnight and a phase
entirely below the horizon. Search the full stated date range for other
candidates before drawing conclusions. Show the time available for the
intervening events under each proposed festival calendar separately.
The reader should be able to tell which dates astronomy leaves open.
