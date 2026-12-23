# Marine fisheries at a pin

The [location planner](https://github.com/serroba/histeclipse/issues/2059)
compares wild marine catch in the 1° model cell containing the pin. Use
the same place, fishing assumptions and climate model when reading a change.
No search for a nearby ocean cell takes place.

## Which experiments match

We use the [ISIMIP3b BOATS runs](https://www.isimip.org/impactmodels/details/10/)
by Bianchi, Galbraith, Guiet and Scherrer, FishMIP release 20210906 (CC0 1.0).
The monthly `tc` files use the climate models directly (`nobasd`).
Each entry below links to the corresponding ISIMIP dataset.

| Timeline  | GFDL-ESM4                                                                            | IPSL-CM6A-LR                                                                         |
| --------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| 1995–2014 | [historical](https://data.isimip.org/datasets/69c69981-0aef-42cb-9d9e-2ebaa423cdb7/) | [historical](https://data.isimip.org/datasets/a8aec753-718d-4a4a-a205-e6f7e751381c/) |
| SSP1-1.9  | Unavailable                                                                          | Unavailable                                                                          |
| SSP1-2.6  | [ssp126](https://data.isimip.org/datasets/c9578f50-936c-47e4-9f04-ebc1c4cd559d/)     | [ssp126](https://data.isimip.org/datasets/8df400e5-3382-4787-8a1f-811c12d7a0f3/)     |
| SSP2-4.5  | Unavailable                                                                          | Unavailable                                                                          |
| SSP3-7.0  | Unavailable                                                                          | Unavailable                                                                          |
| SSP5-8.5  | [ssp585](https://data.isimip.org/datasets/3f9cefda-33a4-42f7-91ee-06faa58ce0e3/)     | [ssp585](https://data.isimip.org/datasets/3e0e5bba-7992-479b-80d5-f79e7aa922af/)     |

We leave EcoOcean out. Its 20230317 metadata describes SSP5-RCP8.5 in the
protocol field for both records catalogued as SSP1-2.6. The two BOATS runs
test sensitivity to the choice of climate model. They share one fisheries
model and cannot measure uncertainty across ecosystem models.

## Reading a change

The [FishMIP protocol](https://doi.org/10.5194/gmd-11-1421-2018) counts
commercial catch at sea, including discards. The model represents harvested
animals by size. It cannot give a species forecast or estimate what a port
will land. [BOATS](https://doi.org/10.1371/journal.pone.0169763) links
production and ocean temperature to growth and fishing.
[Historical effort](https://doi.org/10.1038/s41467-025-64576-8) varies
through 2014 (`histsoc`). The projection holds effort at its 2015 level
(`2015soc-from-histsoc`). Changes in regulations, fleet behaviour and
adaptation can affect the outcome. See the [IPCC assessment of ocean
ecosystems](https://doi.org/10.1017/9781009325844.005).

The slider selects 2020–2039, 2040–2059, 2060–2079 or 2080–2099. The last
year of the source, 2100, falls outside these windows. The comparison
uses 240 monthly values per cell and window. A missing month invalidates
the mean. Zeros count. Compare each simulation to its own modelled
1995–2014 reference.

Report the percentage change as 100 × (future mean / historical mean − 1).
A zero reference makes that percentage undefined. Small historical catches
can produce large percentages. We show relative change only. The file header
labels catch in g m⁻² but gives no time denominator for the monthly output.
We make no conversion to annual tonnes. A constant conversion factor would
cancel out in each ratio because every model month spans 30 days.

## Rebuilding in the archive

Put the six NetCDF files listed in `scripts/fish_catch.sha512` in a
`raw` folder. From its parent run `python3 /path/to/scripts/fish_catch.py`
with h5py installed. The script verifies all input hashes and axes.
Keep original files in the archive and publish only the resulting tiles.

Inflate each 20 × 20 tile with zlib. Read little-endian 32-bit floats in
the original model units, with −1 for missing. For each climate
model in table order read its historical field, four SSP1-2.6 windows
then four SSP5-8.5 windows. Cells run west to east within each row,
starting in the northwest. Tile numbers start at zero at 90° N, 180° W.
