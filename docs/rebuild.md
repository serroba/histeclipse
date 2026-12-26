# Rebuilding the data

How each file the site serves is made: the command that writes it, the hosts it fetches from,
and whether that needs an account. The `histeclipse-pipeline` commands run from
`data-pipeline/`, and the plates ones from `data-pipeline/plates/`, as `uv run <command>`, most
with `--out <path>`; `--help` lists each one's options. Every download is checked against its
pinned SHA-256, and raw downloads stay in a `.cache/` folder outside the repository.

The download sizes and run times are not measured yet.

Each week the Rebuild proof workflow runs `histeclipse-pipeline rebuild-proof`, which rebuilds
five small datasets from nothing and checks they match the files served, but for the day
they were accessed. It keeps one issue open while any of them does not.

This page is written from [`src/data/rebuild.json`](../src/data/rebuild.json), and
`data-pipeline/tests/test_rebuild.py` fails when that map and the code disagree. To rewrite this
page after changing the map, run `UPDATE_REBUILD=1 uv run pytest tests/test_rebuild.py` in
`data-pipeline/`.

## Written by a command

| Command | What it does | Writes | Fetches from | Account |
| --- | --- | --- | --- | --- |
| `histeclipse-first-animals-before-maps` | carry the first animals' finds older than the elevation maps on the continents drawn there ([Cao et al. 2024](https://doi.org/10.1016/j.gsf.2024.101922)) | `public/data/first-animals.json` | nothing | none |
| `histeclipse-pipeline amoc` | write the AMOC measured at 26.5°N (RAPID) beside reconstructions that disagree | `public/data/amoc` | `doi.org`<br>`rapid.ac.uk`<br>`raw.githubusercontent.com`<br>`static-content.springer.com` | none |
| `histeclipse-pipeline apes` | write Our ape ancestors before Homo's finds' places, and where each lay then (PALEOMAP) | `public/data/apes.json` | `gws.gplates.org` | none |
| `histeclipse-pipeline ar6-sealevel` | write sea level projected to 2150 by SSP (IPCC AR6, [Garner et al. 2021](https://doi.org/10.5281/zenodo.5914709)) | `public/data/sealevel-projections` | `doi.org`<br>`zenodo.org` | none |
| `histeclipse-pipeline asteroids` | fit the orbits of the main belt's asteroids 100 km across or more to JPL Horizons | `public/data/asteroids.json`<br>`test-vectors/asteroids.json` | `ssd-api.jpl.nasa.gov`<br>`ssd.jpl.nasa.gov` | none |
| `histeclipse-pipeline atmosphere` | write CO2 and methane from Antarctic ice cores, and CO2 measured at Mauna Loa (NOAA) | `public/data/atmosphere.json` | `gml.noaa.gov`<br>`www.ncei.noaa.gov` | none |
| `histeclipse-pipeline australian-fossils` | index Australian fossil collections and resize openly licensed photographs | `public/data/australian-fossils`<br>`public/pictures/museums-victoria` | `collections.museumsvictoria.com.au`<br>`dwca-exports.ala.org.au` | none |
| `histeclipse-pipeline calendars` | write Babylonian first-crescent months and Chinese months computed from DE441 | `public/data/calendars`<br>`test-vectors/calendars.json` | `ssd.jpl.nasa.gov` | none |
| `histeclipse-pipeline carbon-budget` | write the Global Carbon Budget and each country's emissions and warming (CC BY 4.0) | `public/data/carbon-budget` | `data.icos-cp.eu`<br>`doi.org`<br>`zenodo.org` | none |
| `histeclipse-pipeline caves` | write caves' dated speleothems and their U-Th measurements (SISALv3, CC BY 4.0) | `public/data/caves.json`<br>`public/data/cave-dates.json` | `ora.ox.ac.uk` | none |
| `histeclipse-pipeline cenogrid` | write the Cenozoic benthic isotope record, thinned (CENOGRID, CC BY 4.0) | `public/data/cenogrid` | `doi.org`<br>`doi.pangaea.de` | none |
| `histeclipse-pipeline cesm` | write a second model's surface temperature every 10 Myr since 250 Ma (CESM) | `public/data/cesm` | `doi.org`<br>`zenodo.org` | none |
| `histeclipse-pipeline check-pins` | report which living files (updated in place upstream) no longer match their pins | `a report, for the weekly check-pins issue` | nothing | none |
| `histeclipse-pipeline cmb-sky` | write the sphere of the oldest light: Planck's microwave background map, as a texture | `public/textures/cmb-planck.webp` | `irsa.ipac.caltech.edu` | none |
| `histeclipse-pipeline co2-archive` | write CO2 estimates by method from the Paleo-CO2 Data Archive (CC BY 4.0) | `public/data/air-co2-archive.json` | `doi.org`<br>`zenodo.org` | none |
| `histeclipse-pipeline comets` | take each comet's orbit at each return (Halley's back to 240 BCE) from JPL Horizons | `public/data/comets.json`<br>`test-vectors/comets.json` | `ssd.jpl.nasa.gov` | none |
| `histeclipse-pipeline core-profiles` | write five cores' measured lead-210 and caesium-137 profiles (CC BY 3.0 and 4.0) | `public/data/core-profiles.json` | `doi.pangaea.de` | none |
| `histeclipse-pipeline cores` | write cores dated by lead-210 and caesium-137 (the Foucher 2021 compilation, CC BY 4.0) | `public/data/cores.json` | `download.pangaea.de` | none |
| `histeclipse-pipeline crater-skin` | write Chicxulub's crater close up: CC0 rock and ground textures, packed | `public/textures/crater-skin-detail.webp`<br>`public/textures/crater-skin-normals.webp` | `dl.polyhaven.org` | none |
| `histeclipse-pipeline curve-paths` | write six of the Great Acceleration's curves on each of the five paths to 2100: population, GDP and city dwellers ([Koch & Leimbach 2023](https://doi.org/10.5281/zenodo.8116099); [Chen and colleagues 2022](https://doi.org/10.6084/m9.figshare.17113307)), methane and nitrous oxide (RCMIP) and ocean acidification (IPCC AR6); reads the measured curves and the ocean's pH from the site's own files, so it runs after them | `public/data/great-acceleration-paths.json` | `ndownloader.figshare.com`<br>`zenodo.org` | none |
| `histeclipse-pipeline deep-air` | write CO2 and O2 over the last 540 million years ([Foster 2017](https://doi.org/10.1038/ncomms14845); [Mills 2023](https://doi.org/10.1146/annurev-earth-032320-095425)) | `public/data/air-deep.json` | `raw.githubusercontent.com`<br>`static-content.springer.com` | none |
| `histeclipse-pipeline delta-t` | write the ΔT table the web app uses | `public/data/delta-t.json` | nothing | none |
| `histeclipse-pipeline dinosaurs` | write the dinosaurs' finds' places, and where each lay at its time (PALEOMAP) | `public/data/dinosaurs.json` | `gws.gplates.org` | none |
| `histeclipse-pipeline dipole` | write the dipole moment of the last 55,000 years (GGF100k) | `public/data/dipole.json` | `doi.org`<br>`earthref.org`<br>`github.com` | none |
| `histeclipse-pipeline dispersal` | write a dispersal model's arrival times ([Timmermann & Friedrich 2016](https://doi.org/10.1038/nature19365), CC BY-NC) | `public/data/dispersal` | `climatedata.ibs.re.kr` | none |
| `histeclipse-pipeline drought` | write the 12-month drought index's trend since 1951 and land means (SPEIbase) | `public/data/drought` | `digital.csic.es`<br>`doi.org` | none |
| `histeclipse-pipeline earth-tiles` | cut Earth's Blue Marble (full size and 500 m) into tiles fetched only for the view | `public/textures/earth-tiles` | nothing | none |
| `histeclipse-pipeline empires` | write simplified borders of past states, one file per century | `public/data/empires` | `github.com` | none |
| `histeclipse-pipeline energy-imbalance` | write the Earth's energy imbalance since 2000, measured from space (CERES EBAF) | `public/data/ocean-heat` | `ceres.larc.nasa.gov`<br>`doi.org`<br>`esgf-node.ornl.gov` | none |
| `histeclipse-pipeline enso` | write NOAA's El Niño indices (RONI and ONI) side by side, with each one's episodes | `public/data/enso` | `www.cpc.ncep.noaa.gov` | none |
| `histeclipse-pipeline enso-composites` | write what El Niño and La Niña usually do to rain (GPCP) and temperature (Berkeley Earth) | `public/data/enso-composites` | `berkeleyearth.org`<br>`psl.noaa.gov` | none |
| `histeclipse-pipeline enso-early` | write El Niño and La Niña before 1950 (ours, from ERSST and HadISST), sea maps from 1854 | `public/data/enso`<br>`public/data/enso-ersst` | `doi.org`<br>`downloads.psl.noaa.gov`<br>`psl.noaa.gov`<br>`www.cpc.ncep.noaa.gov`<br>`www.metoffice.gov.uk` | none |
| `histeclipse-pipeline enso-sst` | write each month's sea surface temperature anomaly since 1981 (NOAA OISST v2.1) | `public/data/enso-sst` | `doi.org`<br>`downloads.psl.noaa.gov`<br>`psl.noaa.gov` | none |
| `histeclipse-pipeline eruptions` | write the Holocene's eruptions as the ice cores record them (HolVol) | `public/data/eruptions.json` | `doi.org`<br>`download.pangaea.de`<br>`github.com` | none |
| `histeclipse-pipeline extinctions` | write the great extinctions' places, and where each lay at its time (PALEOMAP) | `public/data/extinctions.json` | `gws.gplates.org` | none |
| `histeclipse-pipeline extraction` | write fossil CO2 by fuel, the world's and each country's, and the mines ([Andrew & Peters](https://doi.org/10.5281/zenodo.23667912); [Jasansky 2023](https://doi.org/10.5281/zenodo.7369478)) | `public/data/extraction/fossil-co2.json` | `naciscdn.org`<br>`zenodo.org` | none |
| `histeclipse-pipeline extremes` | write trends in the hottest and wettest day of the year since 1951 (HadEX3) | `public/data/extremes` | `www.metoffice.gov.uk` | none |
| `histeclipse-pipeline far-planet-vectors` | write DE441 positions of Uranus and Neptune from JPL Horizons for web tests | `test-vectors/far-planets.json` | `ssd.jpl.nasa.gov` | none |
| `histeclipse-pipeline feathers` | write the feathered finds' places, and where each lay at its time (PALEOMAP) | `public/data/feathers.json` | `gws.gplates.org` | none |
| `histeclipse-pipeline fetch-ephemeris` | download DE441 excerpts from JPL | `data-pipeline/.cache/de441` | `ssd.jpl.nasa.gov` | none |
| `histeclipse-pipeline figure-depths` | write the Hipparcos distance of every star the constellation figures use, for 3D | `public/data/figure-depths.json` | `heasarc.gsfc.nasa.gov` | none |
| `histeclipse-pipeline find-figures` | write the pictures the find stories' cards show: each Commons file a find names | `src/features/findFigures.json` | `commons.wikimedia.org` | none |
| `histeclipse-pipeline first-animals` | write the first animals' finds' places, and where each lay at its time (PALEOMAP) | `public/data/first-animals.json` | `gws.gplates.org` | none |
| `histeclipse-pipeline first-life` | write First life's finds' places, each where it lies today (no plate model reaches) | `public/data/first-life.json` | nothing | none |
| `histeclipse-pipeline flight` | write Flight, four times' finds' places, and where each lay at its time (PALEOMAP) | `public/data/flight.json` | `gws.gplates.org` | none |
| `histeclipse-pipeline flowers` | write the flowering plants' finds' places, and where each lay at its time (PALEOMAP) | `public/data/flowers.json` | `gws.gplates.org` | none |
| `histeclipse-pipeline forcing-parts` | write the forcing of each gas and aerosol, to 2025 ([Forster and colleagues 2026](https://doi.org/10.5281/zenodo.21494229)) and on each of the five paths to 2100 ([IPCC AR6 Annex III](https://doi.org/10.5281/zenodo.5705391)), the emissions of methane, nitrous oxide, sulphur dioxide and black carbon ([RCMIP](https://doi.org/10.5281/zenodo.4589727)), and each path's warming by cause ([IPCC AR6 Figure SPM.4](https://doi.org/10.5285/bd65331b1d344ccca44852e495d3a049)) | `public/data/forcing-parts.json` | `dap.ceda.ac.uk`<br>`zenodo.org` | none |
| `histeclipse-pipeline fossils` | write fossil occurrences of animals and plants at their age's places (PBDB, CC BY 4.0) | `public/data/fossils.json` | `paleobiodb.org` | none |
| `histeclipse-pipeline fuel-dug` | write the coal, oil and gas each country dug, 1900 to 1979 (The Shift Data Portal, CC BY-SA 3.0) and since 1980 (US EIA); reads the countries' names and places from the site's fossil CO2 file, so it runs after it; EIA refuses scripts, so its file is fetched in a browser | `public/data/extraction/fuel-dug-before-1980.json`<br>`public/data/extraction/fuel-dug.json` | `snapshots.owid.io`<br>`www.eia.gov` | none |
| `histeclipse-pipeline fuel-fields` | write today's oil and gas fields and coal mines, each with the year it opened (Global Energy Monitor, CC BY 4.0); reads the heat of each country's fuel from fuel-dug's file and the countries' places from the site's fossil CO2 file, so it runs after both; the two trackers are behind a form no script can fill in, so they are read from .cache/fuel-fields, where the archived copies go | `public/data/extraction/fuel-fields.json` | nothing | none |
| `histeclipse-pipeline galactic-centre-pictures` | download ESO's pictures of the Milky Way's black hole (CC BY 4.0) for its card | `public/data/galactic-centre-pictures.json`<br>`public/pictures` | `cdn.eso.org`<br>`www.eso.org` | none |
| `histeclipse-pipeline gas-flares` | write where oil and gas fields burn off gas, each year since 2012 ([Zhizhin et al. 2026](zhizhin2026Flares), CC BY-NC 4.0), in staging. Publish it on histeclipse-earth | `a staging folder, for histeclipse-earth` | `zenodo.org` | none |
| `histeclipse-pipeline gbif-aggregate` | count GBIF's occurrence snapshot by class, genus and cell (on a runner near the data) | `an artifact of the GBIF snapshot aggregates workflow, read by life-living` | `api.gbif.org`<br>`doi.org`<br>`gbif-open-data-us-east-1.s3.us-east-1.amazonaws.com`<br>`www.gbif.org` | none |
| `histeclipse-pipeline genomes` | write dated ancient genomes by 2° cell (Allen Ancient DNA Resource) | `public/data/genomes`<br>`public/data/humans` | `dataverse.harvard.edu`<br>`doi.org` | none |
| `histeclipse-pipeline glaciers` | write glacier mass change by region 2000-2023 (GlaMBIE, [Hugonnet et al. 2021](https://doi.org/10.1038/s41586-021-03436-z)) | `public/data/glaciers` | `climate.rutgers.edu`<br>`doi.org`<br>`noaadata.apps.nsidc.org`<br>`ramadda.data.bas.ac.uk`<br>`wgms.ch` | none |
| `histeclipse-pipeline grasslands` | write Grasses and grasslands' finds' places, and where each lay then (PALEOMAP) | `public/data/grasslands.json` | `gws.gplates.org` | none |
| `histeclipse-pipeline great-acceleration` | write the Great Acceleration's curves, rebuilt from open sources to 2025 ([Steffen and colleagues 2015](https://doi.org/10.1177/2053019614564785); CMIP7, NOAA GML, UN DESA, HYDE, Maddison Project, World Bank, FAO, Global Dam Watch, RivR2O, NOAA NCEI, US EIA); EIA and HYDE refuse scripts, so their files are fetched in a browser | `public/data/great-acceleration.json` | `api.worldbank.org`<br>`bulks-faostat.fao.org`<br>`dataverse.nl`<br>`esgf-node.ornl.gov`<br>`fra-data.fao.org`<br>`geo.public.data.uu.nl`<br>`gml.noaa.gov`<br>`ndownloader.figshare.com`<br>`population.un.org`<br>`www.eia.gov`<br>`www.fao.org`<br>`www.ncei.noaa.gov`<br>`zenodo.org` | none |
| `histeclipse-pipeline gw150914` | write GW150914 as LIGO measured it, and its best-fit waveform (GWOSC, Figure 1) | `public/data/gw150914.json` | `gwosc.org` | none |
| `histeclipse-pipeline gw170817` | write GW170817 as LIGO and Virgo recorded it: each detector's time-frequency map | `public/data/gw170817.json` | `gwosc.org` | none |
| `histeclipse-pipeline heliosphere` | take where the Voyagers crossed the termination shock and heliopause, from JPL Horizons | `public/data/heliosphere.json` | `ssd.jpl.nasa.gov` | none |
| `histeclipse-pipeline holocene-stacks` | write the Holocene temperature conundrum (Temp12k, LGMR, [Bova et al. 2021](https://doi.org/10.1038/s41586-020-03155-x)) | `public/data/holocene-stacks` | `doi.org`<br>`static-content.springer.com`<br>`www.ncei.noaa.gov` | none |
| `histeclipse-pipeline holocene-temperature` | write temperature from 800 ka to today (EPICA, LGMR, PAGES 2k, HadCRUT5) | `public/data/holocene-temperature.json` | `doi.pangaea.de`<br>`www.metoffice.gov.uk`<br>`www.ncei.noaa.gov` | none |
| `histeclipse-pipeline horses` | write Horses, not a straight line's finds' places, and where each lay then (PALEOMAP) | `public/data/horses.json` | `gws.gplates.org` | none |
| `histeclipse-pipeline ice-lead` | write the lead in Greenland's ice since 1100 BCE, from two ice cores ([McConnell & Chellman 2024](renlandCore2024), CC BY 4.0; [Chellman & McConnell 2025](hansTausenCore2025), CC0) | `public/data/ice-lead.json` | `cn.dataone.org` | none |
| `histeclipse-pipeline ice-skin` | write the snowball ice's skin close up: CC0 snow and ice textures, packed | `public/textures/ice-skin-detail.webp`<br>`public/textures/ice-skin-normals.webp` | `ambientcg.com`<br>`dl.polyhaven.org` | none |
| `histeclipse-pipeline iceoutlines` | write ice-sheet outlines for 18 Quaternary time slices ([Batchelor et al. 2019](https://doi.org/10.1038/s41467-019-11601-2)) | `public/data/icesheets` | `osf.io` | none |
| `histeclipse-pipeline icesheets` | write ice-sheet thickness every 2,500 years since 80 ka (PaleoMIST 1.0) | `public/data/icesheets` | `doi.org`<br>`hs.pangaea.de` | none |
| `histeclipse-pipeline ics` | write the International Chronostratigraphic Chart's units (ICS, CC BY 4.0) | `public/data/ics-chart.json` | `data.stratigraphy.org`<br>`github.com`<br>`raw.githubusercontent.com`<br>`stratigraphy.org` | none |
| `histeclipse-pipeline imbie` | write Greenland's and Antarctica's mass balance since the 1970s (IMBIE) | `public/data/imbie` | `climate.rutgers.edu`<br>`doi.org`<br>`noaadata.apps.nsidc.org`<br>`ramadda.data.bas.ac.uk`<br>`wgms.ch` | none |
| `histeclipse-pipeline impact-pictures` | write each impact crater's Wikipedia page and photo, where Commons has a free one | `public/data/impact-pictures.json` | `commons.wikimedia.org`<br>`en.wikipedia.org`<br>`github.com`<br>`query.wikidata.org`<br>`thumb.wikimedia.org`<br>`upload.wikimedia.org` | none |
| `histeclipse-pipeline impacts` | write impact craters and deposits, and their places when they struck (Impact Earth) | `public/data/impacts.json` | `gws.gplates.org`<br>`impact.uwo.ca` | none |
| `histeclipse-pipeline krapp` | write land temperature maps for the last 800,000 years ([Krapp et al. 2021](https://doi.org/10.1038/s41597-021-01009-3)) | `public/data/krapp` | `zenodo.org` | none |
| `histeclipse-pipeline lava-skin` | write the flood lavas' skin close up: CC0 lava textures, packed | `public/textures/lava-skin-detail.webp`<br>`public/textures/lava-skin-normals.webp` | `ambientcg.com` | none |
| `histeclipse-pipeline life-dated` | write when DNA dates each mammal lineage's split and its kinds' first branching | `public/data/life-stories` | `doi.org`<br>`raw.githubusercontent.com` | none |
| `histeclipse-pipeline life-door-readings` | write the doors between continents as published studies date them, kept by hand | `public/data/life-stories` | nothing | none |
| `histeclipse-pipeline life-doors` | write when land joined each pair of continents, read from the PaleoDEM maps | `public/data/life-stories` | `zenodo.org` | none |
| `histeclipse-pipeline life-living` | write where each group's living genera are recorded today, from GBIF's snapshot counts | `public/data/life-stories` | `api.gbif.org`<br>`doi.org`<br>`gbif-open-data-us-east-1.s3.us-east-1.amazonaws.com`<br>`www.gbif.org` | none |
| `histeclipse-pipeline life-museum-links` | write each museum photo's page at its museum, and each museum's place (GBIF) | `public/data/life-stories` | `api.gbif.org`<br>`data.nhm.ac.uk`<br>`www.gbif.org` | none |
| `histeclipse-pipeline life-museums` | write photos of the stories' fossils from the museums that hold them (GBIF) | `public/data/life-stories` | `api.gbif.org`<br>`www.gbif.org` | none |
| `histeclipse-pipeline life-pictures` | write the stories' silhouettes (PhyloPic) and Wikipedia pages and pictures | `public/data/life-stories` | `api.phylopic.org`<br>`www.phylopic.org` | none |
| `histeclipse-pipeline life-spread` | write what DNA says of where lineages arose and when they reached other lands | `public/data/life-stories` | nothing | none |
| `histeclipse-pipeline life-stories` | write each fossil group's story: its genera's sites with region and temperature (PBDB) | `public/data/life-stories` | nothing | none |
| `histeclipse-pipeline lunar-catalog` | compute lunar eclipses and write JSON | `public/data/lunar` | `ssd.jpl.nasa.gov` | none |
| `histeclipse-pipeline marine-extinctions` | write each stage's share of marine genera lost (PBDB; Alroy's three-timer, gap-filler) | `src/features/extinctions/marineExtinctionRates.json` | `paleobiodb.org` | none |
| `histeclipse-pipeline material-stocks` | write the weight of all that is built and in use, the world's and each country's, 1900 to 2016 ([MAT_STOCKS](matStocks) and [its sand and gravel](sandGravelStocks), CC BY 4.0), and of all human-made and all living things ([Elhacham et al. 2020](anthropogenicMass), MIT); reads the countries' names and places from the site's fossil CO2 file, so it runs after it | `public/data/extraction/human-made-mass.json`<br>`public/data/extraction/material-stocks-by-country.json`<br>`public/data/extraction/material-stocks.json` | `raw.githubusercontent.com`<br>`zenodo.org` | none |
| `histeclipse-pipeline measured-warming` | write measured warming on land and sea since 1850 against 1850-1900 (Berkeley Earth) | `public/data/warming` | `berkeley-earth-temperature.s3.us-west-1.amazonaws.com`<br>`berkeleyearth.org` | none |
| `histeclipse-pipeline mine-outlines` | write the outlines of the 2,610 mines of 5 square kilometres or more, simplified to 60 m, in squares of 20 degrees ([Xu, Zhou & Xiao 2026](xu2026MinedLand), the same archive as mined-land; CC BY-SA 4.0), in staging. Publish them on histeclipse-earth | `a staging folder, for histeclipse-earth` | `zenodo.org` | none |
| `histeclipse-pipeline mined-land` | write how much land was cleared for mines where, every five years from 1985 to 2022 ([Xu, Zhou & Xiao 2026](xu2026MinedLand), an archive of 89 MB; CC BY-SA 4.0, as part of its outlines are), in staging; reads the countries' names and places from the site's fossil CO2 file, so it runs after it. Publish it on histeclipse-earth | `a staging folder, for histeclipse-earth` | `zenodo.org` | none |
| `histeclipse-pipeline minerals` | write the world's production of thirty metals and minerals since 1900, and who dug them in 2024 and 2025 (US Geological Survey: [Data Series 140](usgsDs140) and the Mineral Commodity Summaries, [2022](usgsMcs2022) to [2026](usgsMcs2026)); reads the countries' names and places from the site's fossil CO2 file, so it runs after it | `public/data/extraction/minerals-by-country.json`<br>`public/data/extraction/minerals.json` | `snapshots.owid.io`<br>`www.sciencebase.gov` | none |
| `histeclipse-pipeline moon-orbits` | fit the orbits of the moons of Mars, Jupiter and Saturn to JPL Horizons | `public/data/moon-orbits.json`<br>`public/data/dwarf-planets.json`<br>`test-vectors/moons.json`<br>`test-vectors/dwarf-planets.json` | `ssd.jpl.nasa.gov` | none |
| `histeclipse-pipeline moon-relief-tiles` | cut the Moon's heights round its east limb (LOLA, 118 m) into tiles for Earthrise | `public/textures/moon-relief-tiles` | `asc-pds-services.s3.us-west-2.amazonaws.com`<br>`astrogeology.usgs.gov` | none |
| `histeclipse-pipeline moon-vectors` | write Moon reference values for web tests | `test-vectors/moon.json` | `ssd.jpl.nasa.gov` | none |
| `histeclipse-pipeline natural-forcing` | write solar irradiance (CMIP6, Steinhilber 2012) and volcanic sulfur (eVolv2k v4) | `public/data/natural-forcing` | `cloud.iaa.es`<br>`doi.org`<br>`doi.pangaea.de`<br>`github.com`<br>`www.ncei.noaa.gov`<br>`www.solarisheppa.kit.edu` | none |
| `histeclipse-pipeline near-earth` | fit Apophis, Bennu and Ryugu piece by piece, as their close passes turn their orbits | `public/data/near-earth.json`<br>`test-vectors/near-earth.json` | `ssd.jpl.nasa.gov` | none |
| `histeclipse-pipeline nearby-stars` | write the Hipparcos stars with well-measured distances, to draw them in 3D round the Sun | `public/data/nearby-stars.json` | `heasarc.gsfc.nasa.gov` | none |
| `histeclipse-pipeline nebula-fetch` | bring the nebulae's raw sources, pinned in `nebula_manifests/`, into `.cache/nebulae` from the NAS or their URLs, each file checked, and keep the NAS's copy whole | `data-pipeline/.cache/nebulae` | `assets.science.nasa.gov` | none |
| `histeclipse-pipeline nebula-ngc6611` | list NGC 6611's thirteen O stars with their ionising light, each placed on Webb's Pillars picture from its Gaia DR3 position, fetched through the nebula store | `public/data/nebulae/ngc6611-stars.json` | `assets.science.nasa.gov` | none |
| `histeclipse-pipeline nebula-pillars` | sample the Pillars of Creation's points from STScI's print model, fetched through the nebula store | `src/features/nebulae/pillars.b64` | `assets.science.nasa.gov` | none |
| `histeclipse-pipeline nebula-sizes` | report the nebulae's data in the site, per nebula, and fail above its 100 MB budget | nothing | nothing | none |
| `histeclipse-pipeline nebula-stars` | place 2MASS stars on the nebulae's release images, both fetched through the nebula store | `src/features/nebulae/sources.json` | `assets.science.nasa.gov` | none |
| `histeclipse-pipeline ocean-currents` | write the ocean's currents near the surface and at 1,500 m each month since 1940 (IAP) | `public/data/ocean-currents` | `cstr.cn`<br>`doi.org`<br>`msdc.qdio.ac.cn`<br>`www.ocean.iap.ac.cn` | none |
| `histeclipse-pipeline ocean-deep` | write the deep ocean's temperature at 2,000-5,000 m each year since 1940 (IAP v4.2) | `public/data/ocean-temperature` | nothing | none |
| `histeclipse-pipeline ocean-heat` | write ocean heat content since 1955 (IAP, NCEI) and the heat inventory ([IGCC 2025](https://doi.org/10.5281/zenodo.21494229)) | `public/data/ocean-heat` | `doi.org`<br>`www.ncei.noaa.gov`<br>`www.ocean.iap.ac.cn`<br>`zenodo.org` | none |
| `histeclipse-pipeline ocean-heat-map` | write trend maps of ocean heat content, 0-700 m and 0-2000 m, in W/m² (IAP v4.2) | `public/data/ocean-heat-map` | `doi.org`<br>`www.ocean.iap.ac.cn` | none |
| `histeclipse-pipeline ocean-oxygen` | write the ocean's oxygen inventory since 2004 and its trend map (GOBAI-O2 v2.3) | `public/data/ocean-oxygen` | `doi.org`<br>`www.ncei.noaa.gov` | none |
| `histeclipse-pipeline ocean-temperature` | write the ocean's temperature at 1, 100 and 700 m each month since 1940 (IAP v4.2) | `public/data/ocean-temperature` | `doi.org`<br>`www.ocean.iap.ac.cn` | none |
| `histeclipse-pipeline ohm-borders` | write OpenHistoricalMap's country borders, one file per century | `public/data/ohm` | `vtiles.openhistoricalmap.org`<br>`www.openhistoricalmap.org` | none |
| `histeclipse-pipeline oil-gas-wells` | write where oil and gas wells were drilled, by the decade ([OGIM v3.1](obrien2026Ogim), CC BY 4.0, a file of 3.8 GB), in staging; reads the countries' names and places from the site's fossil CO2 file and what they dig from its fuel file, so it runs after both. Publish it on histeclipse-earth | `a staging folder, for histeclipse-earth` | `zenodo.org` | none |
| `histeclipse-pipeline ozone-history` | write the Antarctic ozone hole since 1979 and the ozone-depleting gases (NASA, NOAA) | `public/data/ozone` | `github.com`<br>`gml.noaa.gov`<br>`ozonewatch.gsfc.nasa.gov` | none |
| `histeclipse-pipeline ozone-msr` | write each October's ozone over the whole Earth since 1970 (MSR-2; needs ~/.cdsapirc) | `public/data/ozone` | `cds.climate.copernicus.eu`<br>`doi.org` | Copernicus Climate Data Store: an account, the dataset's licence accepted, and its key in ~/.cdsapirc |
| `histeclipse-pipeline ozone-shell` | write the ozone layer as a surface, July to December 2003-2025 (CAMS; needs ~/.cdsapirc) | `public/data/ozone` | `ads.atmosphere.copernicus.eu`<br>`doi.org` | Copernicus Atmosphere Data Store: an account, its terms accepted, and the key in ~/.cdsapirc |
| `histeclipse-pipeline p3k14c` | write archaeological radiocarbon dates, calibrated and counted by cell (p3k14c) | `public/data/radiocarbon-dates` | `doi.org`<br>`raw.githubusercontent.com` | none |
| `histeclipse-pipeline paleodem` | write Earth's elevation for each 5 Myr step since 540 Ma (PALEOMAP PaleoDEMs) | `public/data/paleodem` | `zenodo.org` | none |
| `histeclipse-pipeline paleotemp` | write surface temperature maps for 100 steps since 540 Ma ([Scotese 2022](https://doi.org/10.5281/zenodo.5718392)) | `public/data/paleotemp` | `zenodo.org` | none |
| `histeclipse-pipeline paper-authors` | write the authors, title, journal and year of every paper the site cites, for search ([Crossref](crossref), and [DataCite](datacite) for what Crossref does not hold); reads the DOIs from the site's own texts and data, so it runs after them; `pnpm papers` is the same without installing the pipeline, and what the services answered is kept in `data-pipeline/paper-records.jsonl`, so only new papers are asked for | `public/data/papers.json` | `api.crossref.org`<br>`api.datacite.org` | none |
| `histeclipse-pipeline passage-vectors` | embed the site's passages for search by meaning (bge-small-en-v1.5) | `public/data/passage-vectors.bin`<br>`public/data/passage-vectors.json`<br>`test-vectors/embedding.json` | `huggingface.co` | none |
| `histeclipse-pipeline periods` | write named periods by country (PeriodO, CC0; Natural Earth) | `public/data/periods.json` | `data.perio.do`<br>`naciscdn.org`<br>`perio.do`<br>`www.wikidata.org` | none |
| `histeclipse-pipeline permafrost` | write permafrost borehole temperatures (GTN-P) and northern extent (ESA CCI) | `public/data/permafrost` | `dap.ceda.ac.uk`<br>`doi.org`<br>`doi.pangaea.de` | none |
| `histeclipse-pipeline phanda` | write Phanerozoic GMST by stage with its percentiles (PhanDA, [Judd et al. 2024](https://doi.org/10.1126/science.adk3705)) | `public/data/phanda` | `doi.org`<br>`github.com`<br>`raw.githubusercontent.com` | none |
| `histeclipse-pipeline pictures` | write the lead picture, author and licence of each Wikipedia page a data file names | `public/data/fossil-pictures.json`<br>`public/data/humans` | `commons.wikimedia.org`<br>`en.wikipedia.org`<br>`github.com`<br>`thumb.wikimedia.org`<br>`upload.wikimedia.org` | none |
| `histeclipse-pipeline planet-apparent-vectors` | write DE441 planet directions with light time and aberration for web tests | `test-vectors/planets-apparent.json` | `ssd.jpl.nasa.gov` | none |
| `histeclipse-pipeline planet-keys` | write the height views' colour keys, measured against MOLA and LOLA heights | `public/data/planet-keys.json` | `astrogeology.usgs.gov`<br>`doi.org`<br>`pds-geosciences.wustl.edu`<br>`science.nasa.gov` | none |
| `histeclipse-pipeline planet-maps` | write the bodies' maps from their missions (MESSENGER, Viking, Cassini, BMNG, LRO) | `public/textures` | `archive.stsci.edu`<br>`assets.science.nasa.gov`<br>`atmos.nmsu.edu`<br>`github.com`<br>`planetarymaps.usgs.gov`<br>`space.jpl.nasa.gov`<br>`svs.gsfc.nasa.gov` | none |
| `histeclipse-pipeline planet-names` | write the IAU's names for the largest features of Mercury, Venus, the Moon and Mars | `public/data/planet-names.json` | `asc-planetarynames-data.s3.us-west-2.amazonaws.com`<br>`planetarynames.wr.usgs.gov` | none |
| `histeclipse-pipeline planet-vectors` | write DE441 planet positions from JPL Horizons for web tests | `test-vectors/planets.json` | `ssd.jpl.nasa.gov` | none |
| `histeclipse-pipeline polarity` | write the geomagnetic polarity time scale ([GTS 2020](https://doi.org/10.1016/B978-0-12-824360-2.00005-X), via [PmagPy](https://doi.org/10.1002/2016GC006307)) | `public/data/polarity.json` | `github.com`<br>`raw.githubusercontent.com` | none |
| `histeclipse-pipeline precipitation` | write precipitation trends since 1951 and 1980 and land means (GPCC, GPCP) | `public/data/precipitation` | `doi.org`<br>`downloads.psl.noaa.gov`<br>`opendata.dwd.de`<br>`www.dwd.de` | none |
| `histeclipse-pipeline radiocarbon` | write the radiocarbon calibration curves (IntCal20, SHCal20) | `public/data/radiocarbon.json` | `intcal.org` | none |
| `histeclipse-pipeline rebuild-proof` | rebuild a few datasets from their public sources and compare them with the served | `a report, for the weekly rebuild-proof issue` | nothing | none |
| `histeclipse-pipeline reefs` | write Reef builders' finds' places, and where each lay at its time (PALEOMAP) | `public/data/reefs.json` | `gws.gplates.org` | none |
| `histeclipse-pipeline relief-tiles` | cut today's heights ([ETOPO 2022](https://doi.org/10.25921/fd45-gt74), 1′, 2′ and 4′) in staging. Publish level 4 on histeclipse-earth and copy only the grid and levels 2 and 3 here | `public/textures/relief-tiles` | `doi.org`<br>`naciscdn.org`<br>`www.ngdc.noaa.gov` | none |
| `histeclipse-pipeline rocks` | write the rocks at the surface and their ages (Macrostrat, CC BY 4.0) | `public/data/rocks.json` | `macrostrat.org`<br>`tiles.macrostrat.org` | none |
| `histeclipse-pipeline roman-mines` | write the mines of the Roman Empire, from the Oxford Roman Economy Project's database ([Wilson 2025](oxrepMines2025), no licence stated) | `public/data/roman-mines.json` | `oxrep.site.ox.ac.uk`<br>`oxrep.web.ox.ac.uk` | none |
| `histeclipse-pipeline s-stars` | write the measured orbits of the 40 stars seen going round Sagittarius A* | `public/data/s-stars.json` | `arxiv.org` | none |
| `histeclipse-pipeline saturn-rings` | write Saturn's rings' texture: Voyager's optical depth, Cassini's colour | `public/textures/planets/saturn-rings.png` | `assets.science.nasa.gov`<br>`pds-rings.seti.org` | none |
| `histeclipse-pipeline sea-returns` | write the sea returns' finds' places, and where each lay at its time (PALEOMAP) | `public/data/sea-returns.json` | `gws.gplates.org` | none |
| `histeclipse-pipeline seaice` | write sea ice today (NSIDC) and at the Last Glacial Maximum (PMIP4 models) | `public/data/seaice` | `esgf.ceda.ac.uk`<br>`noaadata.apps.nsidc.org` | none |
| `histeclipse-pipeline seaice-trend` | write sea-ice extent by year in each pole's months of most and least ice (NSIDC) | `public/data/seaice-trend` | `climate.rutgers.edu`<br>`doi.org`<br>`noaadata.apps.nsidc.org`<br>`ramadda.data.bas.ac.uk`<br>`wgms.ch` | none |
| `histeclipse-pipeline sealevel` | write global sea level through time from four reconstructions | `public/data/sealevel` | `ars.els-cdn.com`<br>`doi.org`<br>`doi.pangaea.de`<br>`www.ncei.noaa.gov` | none |
| `histeclipse-pipeline sealevel-2000y` | write global sea level over the last 3,000 years ([Kopp et al. 2016](https://doi.org/10.1073/pnas.1517056113)) | `public/data/sealevel-2000y` | `doi.org`<br>`github.com`<br>`raw.githubusercontent.com` | none |
| `histeclipse-pipeline sealevel-budget` | write [Frederikse et al. 2020](https://doi.org/10.1038/s41586-020-2591-3)'s budget (all rights reserved: keep it out of public/) | `data-pipeline/.cache (all rights reserved: for checking, never served)` | `dap.ceda.ac.uk`<br>`doi.org`<br>`www.star.nesdis.noaa.gov`<br>`zenodo.org` | none |
| `histeclipse-pipeline sealevel-modern` | write measured sea level since 1900 and its trend map (IPCC AR6, NOAA LSA) | `public/data/sealevel-modern` | `dap.ceda.ac.uk`<br>`doi.org`<br>`www.star.nesdis.noaa.gov`<br>`zenodo.org` | none |
| `histeclipse-pipeline shelf` | write today's coasts and shelves (ETOPO1) for coastlines at past sea levels | `public/data/shelf` | `coastwatch.pfeg.noaa.gov`<br>`www.ncei.noaa.gov` | none |
| `histeclipse-pipeline sky` | write stars and constellation figures for the sky view | `public/data/sky.json` | `raw.githubusercontent.com`<br>`tdc-www.harvard.edu` | none |
| `histeclipse-pipeline skycultures` | copy other cultures' constellations and the stars they use | `public/skycultures`<br>`public/data/hip-stars.json` | `heasarc.gsfc.nasa.gov`<br>`raw.githubusercontent.com` | none |
| `histeclipse-pipeline snow-cover` | write Northern Hemisphere snow-cover extent by month since 1966 (Rutgers) | `public/data/snow-cover` | `climate.rutgers.edu`<br>`doi.org`<br>`noaadata.apps.nsidc.org`<br>`ramadda.data.bas.ac.uk`<br>`wgms.ch` | none |
| `histeclipse-pipeline solar-catalog` | compute solar eclipses with Besselian elements and write JSON | `public/data/solar` | `eclipse.gsfc.nasa.gov`<br>`ssd.jpl.nasa.gov` | none |
| `histeclipse-pipeline spacecraft` | write every craft sent beyond Earth orbit (GCAT, NSSDCA's chronology) | `public/data/spacecraft.json` | `nssdc.gsfc.nasa.gov`<br>`planet4589.org`<br>`web.archive.org` | none |
| `histeclipse-pipeline spacecraft-paths` | write the paths JPL Horizons has for the craft beyond Earth orbit | `public/data/spacecraft-paths.json` | `ssd.jpl.nasa.gov` | none |
| `histeclipse-pipeline ssp-pathways` | write the SSP pathways to 2100: CO2 emissions, CO2 and forcing (RCMIP; IPCC AR6) | `public/data/ssp-pathways` | `doi.org`<br>`zenodo.org` | none |
| `histeclipse-pipeline sun-images` | download SDO images of the Sun for the space view | `public/data/sun-images.json`<br>`public/textures/sun` | `api.helioviewer.org` | none |
| `histeclipse-pipeline sun-vectors` | write Sun reference values for web tests | `test-vectors/sun.json` | nothing | none |
| `histeclipse-pipeline synapsids` | write the road to mammals' finds' places, and where each lay at its time (PALEOMAP) | `public/data/synapsids.json` | `gws.gplates.org` | none |
| `histeclipse-pipeline telescope-pictures` | download the space telescopes' famous pictures (ESA, CC BY 4.0) for their cards | `public/data/telescope-pictures.json`<br>`public/pictures` | `cdn.esahubble.org`<br>`cdn.esawebb.org`<br>`esahubble.org`<br>`esawebb.org` | none |
| `histeclipse-pipeline temperature-records` | write global temperature since 1850 (GISTEMP, NOAA, ERA5, JRA-3Q, HadCRUT5, Berkeley) | `public/data/temperature-records` | `berkeley-earth-temperature.s3.us-west-1.amazonaws.com`<br>`climate.copernicus.eu`<br>`data.giss.nasa.gov`<br>`sites.ecmwf.int`<br>`www.ncei.noaa.gov` | none |
| `histeclipse-pipeline tetrapods` | write the four-limbed animals' finds' places, and where each lay at its time (PALEOMAP) | `public/data/tetrapods.json` | `gws.gplates.org` | none |
| `histeclipse-pipeline time-tree` | write each fossil group's genera through time and place (PBDB, CC BY 4.0) | `public/data/time-tree` | `paleobiodb.org` | none |
| `histeclipse-pipeline timezones` | write each time zone's place, to open the globe over the reader's region | `public/data/timezones.json` | `data.iana.org` | none |
| `histeclipse-pipeline tree-of-life` | write the tree of life trimmed to what the site shows (Open Tree of Life) | `public/data/tree-of-life.json` | `files.opentreeoflife.org`<br>`github.com`<br>`tree.opentreeoflife.org` | none |
| `histeclipse-pipeline trees` | write the trees' finds' places, and where each lay at its time (PALEOMAP) | `public/data/trees.json` | `gws.gplates.org` | none |
| `histeclipse-pipeline volcanic-aod` | write volcanic stratospheric aerosol optical depth at 550 nm, annual (HolVol) | `public/data/natural-forcing` | `doi.org`<br>`download.pangaea.de`<br>`github.com` | none |
| `histeclipse-pipeline volcano-citations` | link the studies the volcano summaries name to their DOIs, where Crossref is certain | `public/data/volcano-details.json`<br>`data-pipeline/src/histeclipse_pipeline/volcano_citations.json` | `api.crossref.org` | none |
| `histeclipse-pipeline volcanoes` | write Holocene volcanoes and their eruptions (Smithsonian GVP), and their summaries | `public/data/volcanoes.json`<br>`public/data/volcano-details.json` | `volcano.si.edu`<br>`webservices.volcano.si.edu` | none |
| `histeclipse-pipeline warm-past` | write temperature change at the Last Interglacial and mid-Pliocene (PMIP4, PlioMIP2) | `public/data/warmpast` | `data.ceda.ac.uk`<br>`doi.org`<br>`raw.githubusercontent.com` | none |
| `histeclipse-pipeline warming-levels` | write projected temperature and rain change at 1.5-4 °C of warming (IPCC AR6) | `public/data/warming-levels` | `dap.ceda.ac.uk`<br>`doi.org` | none |
| `histeclipse-pipeline ways` | write how people lived by region over 10,000 years (ArchaeoGLOBE, CC0) | `public/data/ways-of-life.json` | `dataverse.harvard.edu`<br>`doi.org` | none |
| `histeclipse-plate-boundaries` | write where the plates met: ridges, trenches and transforms | `public/data/plate-boundaries` | nothing | none |
| `histeclipse-plate-motion` | write how far the plates have moved through the ice ages | `public/data/plates-motion.json` | nothing | none |
| `histeclipse-plates` | write where the continents were, every 5 Myr back to 1.8 Ga ([Merdith et al. 2021](https://doi.org/10.1016/j.earscirev.2020.103477)) | `public/data/plates` | `doi.org`<br>`zenodo.org` | none |
| `histeclipse-snowball-sites` | write the snowball glaciations' places, and where each lay at its time ([Cao et al. 2024](https://doi.org/10.1016/j.gsf.2024.101922)) | `public/data/snowball.json` | nothing | none |

## Kept without a command

- `public/data/amoc-projections.json`: by the site, from the pinned IPCC figure inputs with `python3 scripts/amoc_projections.py`
- `public/data/black-holes.json`: by hand
- `public/data/climate-regions`: by the site, with `python3 scripts/atlas_regions.py` for the boundaries, then `data-pipeline/.venv/bin/python scripts/atlas_seasons.py` for the regional summaries from the pinned IPCC Atlas release (first run `uv sync --locked` in `data-pipeline`)
- `public/data/coast-gauges`: by the site, with `data-pipeline/.venv/bin/python scripts/coast_gauges.py` from the repository root after `uv sync --locked` in `data-pipeline`
- `public/data/crop-yields`: by the site, with `scripts/crop_yields.py` in the archive. See [crop yields](climate-crops.md) for the verified ISIMIP3b inputs, season windows and tile order.
- `public/data/famous-eclipses.json`: by hand
- `public/data/fire-weather`: by the site, with `data-pipeline/.venv/bin/python scripts/fire_weather.py` from the repository root after `uv sync --locked` in `data-pipeline`
- `public/data/fish-catch`: by the site, with `scripts/fish_catch.py` in the archive. See [marine fisheries](climate-fisheries.md) for inputs and tile order.
- `public/data/heat-exposure`: by the site, with `data-pipeline/.venv/bin/python scripts/heat_exposure.py` from the repository root after `uv sync --locked` in `data-pipeline`
- `public/data/heat-population`: by the site, with `python3 heat_population.py` in the archive. See the [population rebuild](climate-health.md#rebuild-the-population-tiles).
- `public/data/hottest-day`: by the site, with `data-pipeline/.venv/bin/python scripts/hottest_day.py public/data/hottest-day` from the repository root
- `public/data/humans/admixture.json`: by hand
- `public/data/humans/claims.json`: by hand
- `public/data/humans/routes.json`: by hand
- `public/data/humans/species.json`: by hand
- `public/data/passages.json`: by the site, from its own texts (src/features/texts/passages.build.test.ts)
- `public/data/planetary-boundaries.json`: by hand
- `public/data/rain-deficits`: by the site, with `data-pipeline/.venv/bin/python scripts/atlas_deficits.py` from the repository root after `uv sync --locked` in `data-pipeline`
- `public/data/rain-extremes`: by the site, with `data-pipeline/.venv/bin/python scripts/rain_extremes.py` from the repository root after `uv sync --locked` in `data-pipeline`
- `public/data/telescopes.json`: by hand
- `public/data/warming-series.json`: by the site, from the five pinned IPCC Figure SPM.8a files with `python3 scripts/warming_series.py`
- `public/data/watergap`: by the site, with `data-pipeline/.venv/bin/python scripts/watergap.py` from the repository root after `uv sync --locked` in `data-pipeline`
- `public/data/world-fossils`: by the site, refreshed manually with `python3 scripts/fossil_catalogues.py` from the repository root using api.gbif.org without an account and the Life museum gallery. See [collection coverage](australian-museums.md#world-collections-and-the-gobi).
