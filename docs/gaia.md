# Gaia's discoveries

Open Telescopes → Gaia → Explore Gaia’s discoveries. The same link appears on the spacecraft marker. The chart uses the existing nearby-star rows. It does not add stars or change the scene's time.

## Rebuilding the host list

The NAS snapshot is under `~/histeclipse-cache/gaia-dr4/raw` on muse. Verify SHA256SUMS there before use. From the project root, with the snapshot available at RAW, run

```sh
data-pipeline/.venv/bin/python scripts/gaia_hosts.py "$RAW"
pnpm exec prettier --write src/data/gaiaHosts.json
```

The [ESA archive](https://gea.esac.esa.int/archive/) exports used on 18 December 2026 were

```sql
-- candidates.csv
SELECT * FROM gaiadr4.gaia_exoplanet_candidates

-- positions.csv
SELECT c.source_id,g.ra,g.dec,g.parallax,g.pmra,g.pmdec,g.ref_epoch,g.phot_g_mean_mag
FROM gaiadr4.gaia_exoplanet_candidates AS c
JOIN gaiadr4.gaia_source AS g ON g.source_id=c.source_id

-- hip.csv
SELECT c.source_id,n.dr3_source_id,n.probable_match,h.*
FROM gaiadr4.gaia_exoplanet_candidates AS c
JOIN gaiadr4.dr3_neighbourhood AS n ON c.source_id=n.source_id
JOIN gaiadr3.hipparcos2_best_neighbour AS h ON n.dr3_source_id=h.source_id
```

Use the same compressed Hipparcos table as the nearby-stars pipeline. Regenerate together if the star ordering changes. Each chart row stores HIP number, zero-based star index, Gaia signal ID and host evidence. The generator propagates unrounded Hipparcos positions to the Gaia epoch. Of 9,595 catalogue rows, 9,586 joined to positions and 391 matched within two arcseconds. Eight duplicate links and eight flagged entries were set aside. Of the 375 remaining, 282 had probable cross-references, including one flagged here for a parallax discrepancy over 40%. The other 93 are positional leads. These thresholds are screening choices. A match does not establish planetary status.

## Companion models

[Gaia Collaboration, table 4](https://arxiv.org/abs/2612.15775) identifies eight newly confirmed companions. Six have matching HIP aliases in the [NASA archive](https://exoplanetarchive.ipac.caltech.edu/) and existing stars. The chart uses the December 18 snapshot of NASA ps default periods, eccentricities and masses (nasa.csv). The orbit slider solves Kepler’s equation with elapsed time from pericentre. Orientation is face-on and the unit semimajor axis is scaled to fit. For Gaia-14 use the 1,344-day outer period. The two-body solution is for the inner binary. We omit the inconsistent 0.0336 AU separation and derived temperature.

For Gaia-7, 8 and 10, pscomppars (composite.csv) gives stellar masses of 1.05, 1.03 and 1.03 Suns and log luminosities of 0.03821, −0.06364 and 0.71823. Ignoring companion mass, a in AU is the cube root of stellar mass times period in years squared. At a, assuming uniform redistribution, Bond albedo 0.3 and no internal heating, 278.3 K × (0.7 L/Lsun)^0.25 / sqrt(a) gives 163, 148 and 398 K. The two palettes and procedural cloud bands are illustrations. No spatially resolved texture or measured visible spectrum is implied. See [the uncertainties of giant planet colours](https://doi.org/10.3847/1538-3881/aad59d).

The spacecraft model follows ESA’s [sunshade deployment](https://www.esa.int/esatv/Videos/2013/06/Gaia_sunshade_deployment) and [scanning geometry](https://www.esa.int/media/gaia-scanning-the-sky-en-338906). The outer dimensions of the ports and the arrangement of panels are approximate.

## The stars seen from outside

From the Milky Way stop, the outline marked "Measured star by star" holds real stars: a sample of those Gaia DR4 measured, to 10,000 light-years from the Sun (`gaiaLayer.ts`, `gaiaLight.ts`). Closer than about 4,600 light-years the 49,454 stars from Hipparcos are drawn as before.

- **The cuts:** a parallax at least ten times its error, after ESA's bias correction, and an absolute G magnitude brighter than 3, with no allowance for dust. About 8.5 million stars pass.
- **The sample:** those whose `random_index` is below 58,500,000, about one in 34. The order is random, so any first part is a fair sample too: fewer are drawn as they draw together on screen.
- **What it leaves out:** stars like the Sun, and those that dust hides. Gaia's stated errors are 5 to 30% too small, so a distance near the edge can be off by a little more than 10%.
- **No star twice:** 760 are in the Hipparcos list too. They are marked in the file and hidden until the Hipparcos stars have faded.
- **The edge:** the stars fade over the outer part of the 10,000 light-years, because the sample stops there and the Galaxy does not.

In the constellation viewer, **Model** starts with Hipparcos stars nearby and reveals a simulated Milky Way on the way out. **Gaia** replaces that background with the pinned bright-star sample. **Both** puts the same mint points over a dimmer model. These colours identify the source. The constellation markers remain Hipparcos landmarks throughout. The camera, viewing scale and selection stay fixed when switching sources. A failed download keeps the previous view and leaves the controls available to retry.

[How the files are published and pinned](scientific-providers.md#updating-gaias-stars).

## Black holes

`public/data/black-holes.json` is kept by hand: the 81 black holes left by stars in the Milky Way that had been weighed by December 2026. With Sagittarius A*, which has its own story, that makes 82. The count is this site's, from the papers named on each row. No paper publishes one list of them all. The one that may be in Omega Centauri is in neither: teams do not agree that it is there. It has a card and a line in the list, written by hand in `src/features/milkyWay/omegaCentauri.ts` with every figure we found, and no ring.

- **What gets in.** A paper gives a mass, or a least or greatest mass, and calls it a black hole. Candidates without a mass stay out, as do dark partners of hot massive stars that are not yet well weighed. Where teams disagree the row's `note` gives both sides.
- **Names.** Different teams gave Gaia BH27 to BH37 to different objects in December 2026. The file follows [El-Badry and others](https://doi.org/10.48550/arXiv.2612.30798), with the other number under `also`. Check a new paper by Gaia source number, not by name.
- **Values.** `best` with one standard deviation either side as `low` and `high`; `low` alone means at least, `high` alone at most. Distances of Gaia BH1 to BH26 and BH28 to BH40 are one over the paper's parallax. That of V616 Monocerotis is one over its parallax in the DR4 archive (source 3118721026600835328, 0.6726 ± 0.0813 mas) less the archive's [`tentative_parallax_bias`](https://www.cosmos.esa.int/web/gaia/dr4-parallax-bias-correction) (−0.0609 mas). Gaia has no orbit for it: its star's loop is about 0.02 mas across on the sky.
- **Its star.** Mass from the paper. Surface temperature from the paper where it gives one, else the Gaia DR4 archive's `teff_gspphot`. Width worked out from the star's own light: the paper's absolute magnitude with dust taken out, the temperature, and the bolometric correction of [Andrae and others](https://doi.org/10.1051/0004-6361/201732516). Above 8,600 K that correction is a rough value read between a few usual ones for hot stars, so those widths are rough. BH21 and BH41 to BH47 use the paper's surface gravity and mass, or a white dwarf's usual width for its mass. BH27 and BH15 use the paper's own. The archive's `radius_gspphot` disagreed with several papers, so it is used only for BH4, BH45, BH48 and BH49. BH52 has none: the archive's does not fit the turnoff star its paper describes.
- **Its orbit.** Eccentricity from the paper. For Gaia BH1 to BH26, BH28, BH29 and BH37 the tilt, node, periapsis and date of nearest approach come from the archive's `bh_two_body_orbit`, whose dates count from J2017.5. Those of BH1 and BH2 match their discovery papers. BH27's are its paper's. The others have a tilt at most. Tilts of the X-ray ones come from [Marcel and others](https://doi.org/10.1007/s11214-026-01331-5).
- **Found.** For X-ray ones, the year first seen, from [Corral-Santana and others](https://doi.org/10.1051/0004-6361/201527130). For the rest, the year of the paper that first reported it.
- **What is told at its ring.** The horizon, the dark disc, the distances and the speed are worked out in `src/astro/blackHoleOrbits.ts`, and the story says so.
- **Adding one.** Add the row and its sources, then its name in `src/astro/blackHoleNames.ts`, which links read before the file loads. Run `pnpm papers`, then rebuild the passages and their vectors.

The file is about 56 KB and loads only as the camera heads out to the Galaxy, on a link to one of them, or when the list is opened.

### Cygnus X-1 and the wind

In [the close-up](https://histeclipse.limits.world/?cam=27.13,-167.14,3708000000000&galactic=cygnus-x1&hole=cygnus-x1),
**Stellar wind** follows the gas from a blue supergiant. Most leaves the system.
This is a star feeding a black hole, distinct from the galaxy-scale outflows in **Compare winds**.

- [Miller-Jones et al. (2021), Table 1](https://doi.org/10.1126/science.abb3363) give the
  catalogue masses of about 41 and 21.2 Suns and the star’s fitted radius (22.3 solar radii,
  20.6–24.1) and temperature (31,138 K). Approximate the star as round and the 5.6-day orbit
  as circular (fitted eccentricity 0.019). The close-up keeps the non-spinning light model
  even though the black hole likely spins rapidly.
- [Ramachandran et al. (2025)](https://doi.org/10.1051/0004-6361/202554184)
  find lower masses, about 29 and 12.7–17.8 Suns. Their ultraviolet observations show weaker
  absorption towards the black hole. The star is close to filling its Roche lobe. The wind alone could supply the accretion. They see no
  evidence that extra gas leaves the side facing the black hole.
- [Brigitte et al. (2025)](https://doi.org/10.1051/0004-6361/202450910) separate a second
  contribution to hydrogen and helium lines in visible light and interpret it as a focused
  wind. **Focus the wind** illustrates this interpretation by adding more paths on the facing
  side. The angle and strength are illustrative. Both views include gravitational deflection.

In `wind.ts` gas leaves the model surface at an assumed 20 km/s. Far from companions
the radial speed law is 20 + 1180 (1 − R/r)^1.7 km/s, with R the star’s radius and r
the distance from its centre. The terminal speed and exponent come from the high/soft
state fit by [Ramachandran et al. (Table 7)](https://doi.org/10.1051/0004-6361/202554184).
The resulting radial acceleration includes starlight
and the star’s gravity. Add the pull of the black hole and the centrifugal and Coriolis
terms in the rotating frame. Each streak follows that motion on the pair’s clock. Paths
fade as they leave the view or reach a sphere the size of the estimated disc. The model
omits collisions, changes to the wind due to X-rays and tidal distortion of the star.
It predicts neither a capture rate nor a particular point of impact.

[Prabu et al. (2026)](https://doi.org/10.1038/s41550-026-02828-3) tracked the two
radio jets bending away from the star. The wind should do most of the bending within
about one orbital separation. In **Orbit**, watch the bend follow the star. **Stellar
wind** turns with the pair. Both wind settings show the jets.

In `windShader.ts`, at height ±h in units of the separation, each jet shifts
0.27 h²/(h + 0.65) away from the star. This starts perpendicular to the disc and
approaches a constant slope. We exaggerate the width and bend for visibility. We use
half the speed of light for the brightness contrast and slow the moving highlights
so the eye can follow them. Their colours and pace are illustrative. Near the shadow
we use the same bent light paths as the disc and neglect the wind deflection at
that scale. We omit the much longer trail left by earlier orbital phases.

### Close up

`hole=<key>` in a link opens a black hole's close-up, for example
`?galactic=gaia-bh1&hole=gaia-bh1`. One zoom goes from its star's orbit down to its dark disc, typically
two million times nearer. The code is in `src/features/milkyWay/blackHole/` and loads on the first
visit. It fetches nothing: everything comes from `black-holes.json` and the Galaxy's model.

- **Its light.** One shader pass follows each pixel's ray past a black hole that does not spin.
  Tables of how far rays turn (`rays.ts`) are worked out again as the camera zooms, much as
  [Bruneton (2020)](https://doi.org/10.48550/arXiv.2010.08735) does.
- **Its star.** Its width comes from its light where that is measured. For a star feeding a black hole
  with no radius on file we use the limit set by gravity ([Eggleton 1983](https://doi.org/10.1086/160960)).
  Otherwise it is as wide as stars of its mass are.
- **Gas falling in.** `milkyWay/overflow.ts` selects two systems with a hot spot in their
  velocity maps. An X-ray detection alone cannot tell how the gas arrives. Require a measured
  period, two masses consistent with the spectroscopic mass ratio and a circular orbit. Assume
  the donor rotates once per orbit. In this rotating frame `transfer.ts` launches the gas at the
  balance point (L1) with 1% of the relative orbital speed and follows it under both bodies'
  gravity. Without a first contact at the rim, fall back to the ordinary close-up.
  - For V616 Monocerotis (A0620−00), keep the assumed disc radius at 70% of the black hole's
    Roche lobe radius. [González Hernández and Casares](https://doi.org/10.1051/0004-6361/201014088)
    give the mass ratio and hydrogen map. [van Grunsven and others](https://doi.org/10.1093/mnras/stx2071)
    give the masses and the gravity darkening law (power 0.415) used here for both cool stars.
  - For XTE J1118+480, [Khargharia and others](https://doi.org/10.1088/0004-6256/145/1/21)
    find a K7–M1 donor, 68° to 79° inclination and 6.9 to 8.2 solar masses for the hole.
    Use the midpoints of the catalogue ranges and the four-hour orbit
    ([Corral-Santana and others](https://doi.org/10.1051/0004-6361/201527130)).
    [Calvelo and others](https://doi.org/10.1111/j.1365-2966.2009.15304.x) measure a mass
    ratio of 0.024 ± 0.009. Their maps put the inner edge of the spot at roughly 0.75 ± 0.05
    of the distance from the hole to L1. The assumed rim at 90% of the Roche lobe radius
    gives 0.747. The disc can change size. The roughly 70 minutes to contact, like the two
    hours in V616, depends on the chosen rim and launch speed.
  - `streamShader.ts` moves the streaks by those times, and turns each narrow ring of the disc
    at its own Kepler speed. The star brims a little over its limit, so its tip opens into a
    smooth neck (`NECK`, an estimate).
- **Time and size, always said.** Both streams run by themselves, with no player. In V616 the gas goes
  round once in 2.3 hours at the disc's rim and 370 times a second at its inner edge, so no one
  speed shows both. `turning.ts` slows time as the camera goes in: gas at the edge of the view takes
  about 13 seconds to go round, which is real time when the view is some 30,000 km across. The
  page always says how fast time passes; pressing that line stops it. How far away the view is
  stands on the ruler every view in space has (`ui/zoomTrack.ts`, placed by `ruler.ts`), with the
  same named stops, units and knob: never give a close-up a ruler of its own. Keep both true when
  changing the motion or the zoom, and never give the gas a speed of its own.
- **Its orbit.** 30 lie in space as measured, the star where it is on the day shown. For the rest
  the direction on the sky is not measured, so one is picked. **From Earth** shows only for the 30.
- **Its gas.** Only those seen in X-rays have a disc, drawn as in an outburst. The gas is brighter
  on the side coming towards you. Its colours stand in for heat, for the real glow is mostly X-rays.
- **The sky behind.** The band is the Galaxy's model from the black hole's own place. The single
  stars are not real ones.

`parts.ts` grades each of these as Seen, Worked out, Modelled or Imagined, and the page shows the
grades as chips.
