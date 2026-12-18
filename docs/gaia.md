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
