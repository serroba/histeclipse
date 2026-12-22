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
