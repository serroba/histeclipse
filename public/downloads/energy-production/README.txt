World primary energy production, 1900–1964

Each row of production.csv gives one year's world production in million
tonnes of oil equivalent (Mtoe). The figures describe energy extracted or
captured at its source. Electricity generation and final energy consumption
measure different stages. Keep this series separate from world energy supply.

How to read the file

The World total comes from the portal's separate total export. In every year
it agrees with the sum of the seven reported sources within 0.000000001 Mtoe.
Coal, gas, oil, peat and hydroelectricity have positive values throughout.
Geothermal starts with 16 reported zeros and nuclear with 56.

An empty field means no value was supplied. All 65 rows lack figures for
biodiesel, biomass and waste, fuel ethanol, wind and the combined category
"Solar, Tide, Wave, Fuel Cell". The file cannot tell us how much traditional
biomass people used. The portal gives no year-by-year flags for interpolation
or uncertainty. Treat the figures as historical estimates.

Source and licence

Bouda Etemad and Jean Luciani, World Energy Production 1800–1985,
Geneva, Droz, 1991, ISBN 2-600-56007-6, via The Shift Data Portal,
accessed 30 December 2026.
https://www.theshiftdataportal.org/energy/primary-energy

The portal credits Etemad and Luciani for production from 1900 and records
Etemad's agreement to digitisation and publication. It follows US Energy
Information Administration conventions for primary energy. Its citation
starts the book title at 1900. The library record for the ISBN gives 1800.
https://kansalliskirjasto.finna.fi/Record/helka.993750333506253?lng=en-gb

© 2023 The Shift Project. This extract is available under Creative Commons
Attribution-ShareAlike 3.0 Unported (CC BY-SA 3.0). Credit the book and the
portal, include the source and licence links, identify changes and share
adaptations under the same licence.
https://www.theshiftdataportal.org/legal-notice
https://creativecommons.org/licenses/by-sa/3.0/

How to reproduce this extract

1. In World Primary Energy Production, choose Production, World and Mtoe.
   Select By source and all 12 categories, including peat. Export Data.
   Switch to Total and export again.
2. Read both CSV files as UTF-8. The portal exported 1900–2016 even with
   the date slider ending in 1964. Select 1900–1964 inclusive in each file
   using the year of the first column's timestamp.
3. Join the exports by year in ascending order. Label the columns Year,
   Area, Unit and World total, followed by the 12 original source names.
   Set Area to World and Unit to Mtoe. Keep the numeric text, blanks and
   zeros unchanged. Write UTF-8 without a byte order mark and use LF
   line endings. No values were filled in or converted.

SHA-256 checksums

production.csv
63a2c1edb730099978144ca161312920d660b1b2aac2b839b147c2c207979e90
Original export by source
c56cf33ec4de462b0050f84092c930028ca2cfcac3e64a473cd6f905d5c474be
Original total export
8ae14e18c314631021aa6ca10db789f971498c87fc72c8458c37202f103000e2
