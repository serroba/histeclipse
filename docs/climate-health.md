# Health and population at a heat sample

The [location timeline](https://github.com/serroba/histeclipse/issues/2059) uses
[World Bank CMIP6 heat index days](https://doi.org/10.57966/b54h-7s87).
This crosswalk distinguishes the heat map, a fixed example population and the
[ISIMIP3b future population inputs](https://doi.org/10.48364/ISIMIP.261553).
It applies to this calculation only. Each disease, food or ecosystem model needs
its own check of the simulated paths, reference period and spatial coverage.

| Selected pathway | Heat and fixed example | Matching population experiment |
| ---------------- | ---------------------- | ------------------------------ |
| SSP1-1.9         | Yes                    | Unavailable                    |
| SSP1-2.6         | Yes                    | SSP1 (ssp126soc-noadapt)       |
| SSP2-4.5         | Yes                    | Unavailable                    |
| SSP3-7.0         | Yes                    | SSP3 (ssp370soc-noadapt)       |
| SSP5-8.5         | Yes                    | SSP5 (ssp585soc-noadapt)       |

The four heat windows are 2020–2039, 2040–2059, 2060–2079 and 2080–2099.
The slider selects the window containing the year. The 1995–2014 heat baseline
precedes the 2015–2100 population files. Do not extrapolate to 2100 or borrow
a different simulation to fill a gap. In particular, the SSP1 population file
here accompanies SSP1-2.6. These inputs do not constitute an ISIMIP health model.

## What the number means

Multiply the model median annual count of days with a heat index of at least
35°C at one sample by the number of residents assumed present every day.
Ten such days for 1,000 people give 10,000 person-days per year. Exactly the
same heat for 10,000 people gives 100,000. This counts people repeatedly.
The threshold is a way to compare hot, humid conditions. Individual danger
also depends on physical activity, age, health and access to cooling.

The calculation treats exposure as uniform. It cannot resolve travel, indoor
temperatures, neighbourhood heat or individual vulnerability. It makes no
adjustments for adaptation, land use or irrigation. See the
[IPCC health assessment](https://www.ipcc.ch/report/ar6/wg2/chapter/chapter-7/)
for the distinction between exposure and health outcomes.

## Malaria and dengue

[Colón-González et al. (2021), Figure 2](<https://doi.org/10.1016/S2542-5196(21)00132-7>)
compared suitable months in 2070–2099 with 1970–1999 across six combinations of
climate and population scenarios. The viewer shows examples from their regional
findings when the selected year falls inside that future window. No individual
SSP on the timeline maps directly to this comparison. The IPCC Atlas identifies
a related region at the pin. Its boundaries do not define where the change occurs.
Neither a shorter season nor a gap in coverage establishes that a place is safe.

## Rebuild the population tiles

In the archive on muse, keep the three `total-population` NetCDF inputs in
`raw/` beside a copy of `scripts/heat_population.py` and its SHA-512 list.
Use the [ISIMIP3b files](https://doi.org/10.48364/ISIMIP.261553) dated 20260807,
30 arcminutes, annual 2015–2100. The three directories in the table above are
under `ISIMIP3b/InputData/socioeconomic/pop/`. Run `python3 heat_population.py`
with h5py in the archive. Copy only `tiles/` into `public/data/heat-population/`.
Test the arithmetic with `data-pipeline/.venv/bin/python -m pytest scripts/test_heat_population.py`.

For each pathway, compare its 2020 population held fixed with the average
population of the selected heat period. Sum the reported half-degree cells
around each whole-degree sample, excluding masked cells. An entirely masked
area stays unavailable. Round once to the nearest person after averaging.
The product of mean population and median heat days approximates annual
exposure. It cannot capture how heat and population vary together within
the period. The population covers a 1° area, which can cross borders.
