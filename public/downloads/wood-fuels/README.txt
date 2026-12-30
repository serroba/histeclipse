Wood fuel and charcoal worldwide, 1961–2025

How much wood was removed for fuel, and how much charcoal was produced? These are two different stages. The world.csv file contains 65 years of estimates from FAOSTAT. It cannot tell us how much households burned in traditional stoves.

- Wood fuel removals are measured in solid cubic metres under bark. Wood used to make charcoal and pellets is already part of this series. Removals also serve uses such as electricity generation.
- Wood charcoal production is measured in metric tonnes. Some charcoal goes to industrial and non-energy uses. Avoid adding it to wood removals, even after converting both to energy.
- Every value is an estimate. The two flag columns retain the original E code. The note columns are empty in this release. A missing value would remain blank. Do not substitute zero.
- Historical comparisons depend on what the source counts and how estimates were made. Definitions and methods can change. For example, the 2024 questionnaire removed nut and shell charcoal from its wood charcoal definition. Keep official World figures as published. The available country figures do not sum to those totals in 2024 and 2025.

Reuse and attribution

FAO. 2026. FAOSTAT: Forestry Production and Trade. [Accessed on 30 December 2026]. https://www.fao.org/faostat/en/#data/FO Licence: CC-BY-4.0.

Histeclipse selected World (FAO 5000, M49 001) and reshaped item 1864, element 5127 and item 1630, element 5510 into annual rows. We preserved the source units, flags and precision. The digits reflect the export format. They do not measure uncertainty.

CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/) · FAO database terms (https://www.fao.org/contact-us/terms/db-terms-of-use/en) · Catalogue (https://data.fao.org/catalog/iso/0f95f45b-029f-46dc-b3cd-49bed7690ca9)

Retain attribution, identify changes and respect FAO’s additional terms, including the restrictions on commercial promotion, misrepresentation and implied endorsement. FAO does not endorse this adaptation.

Definitions, sections 1.1 and 2 (https://unece.org/sites/default/files/2025-04/DEF-EN-JQ-for-2024-data.pdf#page=3) · Questionnaire changes (https://unece.org/sites/default/files/2025-04/jq2024manual-EN%20%281%29.pdf#page=5) · FAO revision programme (https://www.fao.org/forestry/statistics/special-initiatives/en)

Check the figures

The release catalogue (https://bulks-faostat.fao.org/production/datasets_E.json) dates the FO snapshot to 21 December 2026. The source export (https://bulks-faostat.fao.org/production/Forestry_E_All_Data.zip) is mutable. The reviewed ZIP has SHA-256 e2e9c4106136055fb389b293cf99fbbacd55c711e5f7ac7d649357d23bf0bb9c. Compare the two World rows with their unflagged equivalents. Coniferous and non-coniferous wood fuel removals (items 1627 and 1628) sum to the total in each year.

Traditional biomass research (https://github.com/serroba/histeclipse/issues/2597) · How the records compare (https://github.com/serroba/histeclipse/issues/2605)

Wood from clearing land
-----------------------

Joint UNDP/World Bank Energy Sector Management Assistance Program. Kenya Urban Woodfuel Development Program, Feasibility Report No. 076/87, October 1987, section 2.18, pp. 12–13.
https://documents1.worldbank.org/curated/en/908111468758753568/pdf/multi_page.pdf#page=45

The report tentatively attributes about 60% of marketed charcoal production to clearing for farming or grazing. The denominator is charcoal sold. We cannot infer the fraction of cleared wood recovered, the amount used directly as firewood or a figure for other years or places. We cite this estimate for context only.

Eric H. Wharton (1984). Identifying aboveground wood fiber potentials in New York State. USDA Forest Service, NE-82, discussion of clearing residues and Figure 7. https://doi.org/10.2737/NE-RB-82

Histeclipse calculated an approximate fuel fraction for all clearing uses. Industry took 16% of the aboveground biomass. About half of the remainder went to fuel at the time of the report, giving about 42% of the total. The 13% for agriculture measures area cleared between the 1968 and 1980 inventories. Wood yield and recovery per acre could differ by land use. The survey cannot establish a fuel fraction specific to agriculture or an annual historical rate.

Sedano and colleagues (2022), sections 2.3.4 and 3.4, https://doi.org/10.3390/rs14143352 (CC BY 4.0, https://creativecommons.org/licenses/by/4.0/), model supply for Lusaka. Their cited field study by Pelletier and colleagues (2021), https://doi.org/10.1016/j.worlddev.2021.105600, sampled charcoal sites. The fraction of those sites converted to agriculture cannot identify the fraction of all agricultural conversions producing charcoal. Neither fraction gives a share of wood mass. We apply no correction to the FAO series and no historical adjustment for wood cleared for farms.
