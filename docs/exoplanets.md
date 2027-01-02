# Other planetary systems

In **Sky**, turn on **Stars** beside Sun and Moon. Tap a ring or focus it and press Enter to see a name and distance. Blue rings with a dot mark stars with reported planets. Try [Pollux in Gemini over Sydney](https://histeclipse.limits.world/?mode=sky&t=2026-01-15T13:00Z&loc=-33.87,151.21&look=15.3,26.5,40). Choose **Visit star**, then **HD 62509 b**. **Back to the sky** restores the original direction and zoom. Drag during the approach to interrupt it. Reduced motion goes straight to the star.

Pause the flight and move the slider. Watch how Castor shifts against more distant stars as you approach Pollux. **Skip flight** takes you straight to the close-up. At the star, **Find the Sun** looks back along the same line, with north up. Try it from [Sirius](https://histeclipse.limits.world/?mode=sky&t=2026-01-15T13:00Z&loc=-33.87,151.21&look=15.3,26.5,40&exo=32349~star). A star without a system listed here still has a close-up. Its size on screen is illustrative. Its panel sets it beside the Sun, from a rough model of its light and colour.

The rings use the sky’s own brightness limit and positions at the chosen date. Zoom in to separate crowded stars. The flight switches to fixed J2000 Hipparcos positions, even from a historical sky. The slider measures distance from the Sun along a straight line in light-years. The journey compresses time and enlarges the destination. Each change in viewpoint projects the measured stars afresh. We estimate the Sun’s apparent visual magnitude from its distance and an absolute magnitude of 4.83. The ring marks it even where it would be too faint to see.

The sky figures provide 452 links by Hipparcos number. An additional 109 links use positional matches, bringing the total to 561 stars including 117 with planet reports. The horizon, daylight, atmospheric extinction and overlapping targets limit which appear. Run `python3 -B scripts/sky_matches.py` to rebuild the extra HIP, HR and parallax index from the viewer’s catalogues. Each new match must be unique within one arcminute in both catalogues, within six arcseconds at J2000 and within 0.12 in visual magnitude and 0.10 in B−V. We omit additional hosts flagged as multiple. A positional match can still involve an unresolved companion.

In Orbit, use the zoom rail to reach **Nearby stars** at 100 light-years. Open **Map key** to read the symbols, then **Planetary systems** to find stars with reported planets. From the whole Milky Way, **Planetary systems** opens the same list with a **Nearby systems** shortcut to the neighbourhood at 480 light-years.

A thin cyan orbit with a dot marks each selectable star, with nothing to open first. The marks are faint at rest and brighten while **Planetary systems** is open. A dark disc in a thick ring, most with a tilted band across it, is a black hole. Choose a marked star or use the list, which starts with four familiar systems and then lists all 759 in order of distance from the Sun. **← Nearby stars** takes you back to the list and the sky you left. Tap **Planetary systems** again to close the list. You can also zoom out from a planet to the system and again to the stars. The flight switches from light-years to the system’s illustrative orbital scale.

Counts include disputed reports. For example, **All disputed** beside Tau Ceti refers to all three reported planets. **1 disputed** beside GJ 15 A applies to one of its two reports. Inside the system, **Disputed** identifies the individual companion. Select it to read the evidence and follow the source links.

Among the nearby stars, zoom in on a named star to go to it: scroll over its name or its point, or spread two fingers round it. The star comes nearer as you zoom and, from about half its distance, the flight goes on by itself. Stop sooner and the star goes back to its place. Zoom out during the flight to turn back. A tap on the name flies there too. Elsewhere in the sky, zooming still heads for the Sun. A star with listed planets opens on its system and any other on the star itself. Zoom all the way out, then once more, to return to the map as you left it.

The markers use the same Hipparcos coordinates and J2000 transformation as the nearby star layer. They appear only in the present-day orbital view. Their brightness and size are navigation aids. Faint points keep the inner Hipparcos catalogue visible at interstellar scales, including stars below the usual brightness limit. The catalogue is incomplete at greater distances. The map limits overlapping labels and markers, so rotate or change scale to see other hosts.

Open **Explore → Space → Exoplanets**, or choose **Explore this system** on a featured Gaia host. The first view opens HD 10180. Search by host, HIP number, Gaia alias or planet. Select a planet to orbit it, drag to change direction, pinch or scroll to zoom, and choose **System** to see all companions. **Solar System** or Escape restores the prior view.

Select the central star or its ★ button for a close-up, for example `?exo=7599~star`. Its colour comes from the nearby star layer and its granulation and darkening at the edge are illustrative. The star card shows Hipparcos sky coordinates, parallax, apparent magnitude and available colour alongside NASA stellar parameters. Where several default solutions describe the host, the card uses the one with the most populated stellar fields, breaking ties by companion name. Luminosity is converted from log₁₀ solar units. A star in a multiple system may share a Hipparcos entry with other components.

Planet cards include discovery equipment, orbital and physical properties, transit measurements, and the radial velocity semi-amplitude where available. Missing values and limits are omitted. Published values are shown without uncertainty intervals. See the linked papers for uncertainties and alternate solutions.

The link records the host and optional star or companion, for example `?exo=43587~55%20Cnc%20e`. Playback starts at the simulator date. Its offset in days, camera angle and zoom stay local to this visit. The slider spans one period of the selected companion or the longest available period in the system. The period is in Earth days.

## Data and credits

- [NASA Exoplanet Science Institute, Planetary Systems Table, IPAC](https://doi.org/10.26133/NEA12), accessed 18 December 2026. The NASA Exoplanet Archive is operated by Caltech under contract with NASA under the Exoplanet Exploration Program. The default solution for each companion supplies its parameters. **Sources & modelling** links the archive record and original discovery, planet and stellar references as supplied. The [column definitions](https://exoplanetarchive.ipac.caltech.edu/docs/API_PS_columns.html) describe the limits, mass provenance and flags.
- [ESA Hipparcos main catalogue, 1997, via NASA HEASARC](https://heasarc.gsfc.nasa.gov/W3Browse/all/hipparcos.html), which [ESA gives](https://www.cosmos.esa.int/web/hipparcos/catalogues) under CC BY-NC 3.0 IGO, credit: ESA. Positions, parallaxes, magnitudes and colours come from the simulator’s nearby stars. The surrounding sky projects their relative positions at the host and uses absolute magnitude to estimate apparent brightness. It is a magnitude-limited sample at J2000. The host marker represents the system centre and other stars in multiple systems are not modelled as orbiting components.
- [Gaia Collaboration, fourth release catalogue, table 4](https://arxiv.org/abs/2612.15775) for the six aliases and the [Gaia chart](gaia.md) for the separate candidate list. The earlier HIP 66074 signal has an explicit DR4 warning. The [NASA composite table](https://doi.org/10.26133/NEA13) supplied stellar parameters for the Gaia card estimates only.
- Cloud patterns and surface colours are original procedural illustrations. The viewer chooses bands for large radii or high mass when no radius is available, with a warmer palette above 300 K where an equilibrium temperature is available. With missing temperature the neutral palette is illustrative. Smaller worlds use a second set of textures. These are display choices and carry no claim of measured composition, weather or surface geology.

## Scope and limitations

The 1,116 records match 759 distinct existing HIP numbers. Exact numeric identifiers only, excluding component suffixes and hosts absent from the simulator. The archive’s controversy flag marks 29 reports across 25 systems in this snapshot. An unflagged entry carries no guarantee that later work has confirmed it. Orbital input limits are omitted. The display distinguishes minimum mass from mass. A catalogue match alone cannot resolve a disputed discovery or the stellar component of a binary.

The viewer solves Kepler’s equation independently for each orbit. It uses published periastron times where available (567 records), with the simulator’s Julian day as an approximation. Unknown phases are illustrative, missing eccentricities default to zero, and the common plane and rotations of the ellipses are illustrative. No precession, light-time correction or mutual perturbations. The 20 records without a period keep a stationary marker. Do not use these diagrams to predict transits or conjunctions.

For systems with several companions, the default view raises every distance from the star, relative to the largest semimajor axis, to the power 0.32. The same rule applies to the orbit lines and moving planets. This changes the shapes of the ellipses but preserves which paths cross. Choose **Linear distances** to see the original ellipses. Linear spacing is available when all semimajor axes are known or calculable. Missing sizes are derived from the published stellar mass and period where possible, neglecting the planet’s mass. Unresolved sizes use order by period for illustrative placement. Gaia-14’s inconsistent separation is excluded as explained in the Gaia notes. TOI-262 b’s 0.163 AU conflicts with the approximately 0.095 AU implied by 11.14529 days and 0.913 solar masses, so its scale is withheld. The overview enlarges bodies for visibility and reduces that enlargement when planets come close together. From some angles one can still appear in front of another. Neither that overlap nor a crossing in the illustrative orbital plane predicts a collision.

## Rebuild

Raw files are in `~/histeclipse-cache/gaia-dr4/raw` on muse. The pipeline checks the NASA and Hipparcos snapshots and verifies the entire nearby-star sequence before indexing it. Keep catalogue and bibliography together. The NASA [TAP service](https://exoplanetarchive.ipac.caltech.edu/TAP/sync) export in systems.csv used this query.

```sql
select pl_name,hostname,hip_name,pl_orbper,pl_orbperlim,pl_orbsmax,pl_orbsmaxlim,pl_orbeccen,pl_orbeccenlim,pl_bmassj,pl_bmassjlim,pl_bmassprov,pl_radj,pl_radjlim,pl_eqt,pl_eqtlim,st_teff,st_mass,st_lum,pl_orbtper,pl_orbtperlim,pl_refname,st_refname,disc_refname,discoverymethod,disc_year,sy_snum,cb_flag,pl_controv_flag from ps where default_flag=1 and hip_name is not null
```

The additional `body-profiles.csv` export uses the same TAP service and date. The pipeline requires matching identifiers, references and common values for every imported row.

```sql
select pl_name,hostname,hip_name,pl_refname,st_refname,disc_facility,disc_telescope,disc_instrument,st_spectype,st_teff,st_tefflim,st_mass,st_masslim,st_rad,st_radlim,st_lum,st_lumlim,st_age,st_agelim,st_rotp,st_rotplim,pl_dens,pl_denslim,pl_insol,pl_insollim,pl_orbincl,pl_orbincllim,pl_trandur,pl_trandurlim,pl_trandep,pl_trandeplim,pl_rvamp,pl_rvamplim from ps where default_flag=1 and hip_name is not null
```

From the project root with the snapshot directory available as RAW, run

```sh
data-pipeline/.venv/bin/python scripts/exoplanets.py "$RAW"
pnpm exec prettier --write src/sources/exoplanetReferences.json
pnpm exec vitest run src/features/exoplanets
```
