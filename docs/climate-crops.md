# Crop yields at a pin

The [impact comparison](https://github.com/serroba/histeclipse/issues/2059)
uses one crop model (pDSSAT) driven by one climate model (GFDL-ESM4, W5E5).
The [ISIMIP3b agriculture archive](https://doi.org/10.48364/ISIMIP.723340)
provides these simulations under CC0 1.0. They show one possible response.
Other models can differ in size and direction.

| Timeline  | Experiment in this comparison |
| --------- | ----------------------------- |
| Reference | historical                    |
| SSP1-1.9  | Unavailable                   |
| SSP1-2.6  | ssp126                        |
| SSP2-4.5  | Unavailable                   |
| SSP3-7.0  | Unavailable                   |
| SSP5-8.5  | ssp585                        |

The [protocol](https://protocol.isimip.org/) labels growing seasons from 1601. The slider selects a block of 20 season labels, 2020–2039, 2040–2059,
2060–2079 or 2080–2099. Compare each with 1995–2014 for the same crop,
cell and water supply. Harvests can cross calendar years. The last season
(2100) has incomplete coverage and sits outside the comparison.

## What changes

[Experiment design](https://doi.org/10.1038/s43016-021-00400-y)
explains the paired runs. Atmospheric CO₂ follows each pathway (`default`).
The `2015soc` runs hold management at 2015 settings, including fertiliser,
planting dates and crop varieties. Weather can still change time to maturity.
The model tests rainfed (`noirr`) and full irrigation (`firr`) separately.
Full irrigation assumes enough water. The comparison cannot establish local
water access or the effect of installing irrigation on a particular farm.

The [IPCC food assessment](https://doi.org/10.1017/9781009325844.007)
discusses adaptation through planting dates, varieties and water management.
These runs give no estimate for future changes in those practices. We apply
no cropland mask or area weights. A simulated yield says nothing about whether
farmers grow this crop here, how much land they use or their total harvest.

## Rebuild in the archive

Use the pDSSAT/gfdl-esm4 agriculture output release 20230830. Download the
30 original files listed in `scripts/crop_yields.sha512` into an archive
folder named `raw`. From its parent run `python3 /path/to/scripts/crop_yields.py`
with h5py installed. The script checks every SHA-512 and the grid axes.
Keep inputs in the archive. Publish only the compressed tiles.

Each deflated tile holds 20 × 20 native 0.5° cells, north to south, west to
east from 90° N, 180° W. Read fields in crop order (maize, first rice season,
soybean, spring wheat, winter wheat), then water supply (rainfed, fully
irrigated), then reference, four SSP1-2.6 windows and four SSP5-8.5 windows.
Each little-endian unsigned 16-bit value is the average dry yield in hundredths
of a tonne per hectare. A single missing season makes the mean unavailable
(65535). Reported zeros count.
