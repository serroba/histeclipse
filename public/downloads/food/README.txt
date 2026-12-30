FOOD AND AGRICULTURAL METABOLISM
World evidence, 1961–2024   |   Histeclipse research extract   |   30 December 2026
https://github.com/serroba/histeclipse/issues/2612

Start with availability.csv. One row per year, two editions. A blank means
the edition has no figure here. For a current comparison use 2010–2024.
For the earlier period keep the legacy edition and its dates. Never join
them as one continuous series. During 2010–2013 the newer method and
population yield figures 17.54 to 20.81 kcal/person/day lower.

These are estimates of food available for people per day. They cannot tell
us an individual's intake, distribution, waste at home or how many extra
people the food system could support. The 2024 estimate is about 3,024
kcal per person per day. Rounding applies only to this description.

READING THE FILES

All rows refer to FAO World 5000 (M49 001). CSV files use UTF-8, commas
and decimal points. A means official and E means estimated. A shared
source_flag applies to all original figures in that row. Computed
differences retain their sign. Trailing decimal zeros have been removed
where convenient. Storage precision does not represent accuracy.

availability.csv
  64 dates and 68 World estimates from FBSH (legacy, 1961–2013) and FBS
  (current, 2010–2024). Grand Total 2901, element 664, kcal per person per
  day. Current minus legacy is calculated only in the four shared years.

crops.csv
  640 rows for ten selected primary crops, 1961–2024, from QCL. Area is
  harvested hectares, production is metric tonnes, yield is kg/ha. Repeated
  planting can count the same field more than once. Rice is paddy. Harvest
  includes non-food uses. Never sum fresh weights to infer dietary energy.

wheat.csv
  FBS wheat and products, item 2511, 2010–2024. kt means 1,000 tonnes.
  Production + imports - exports - stock change gives the supply check.
  Feed + seed + losses + processing + other uses + tourist use + signed
  residual + food gives the uses check. Each check subtracts published
  domestic supply. No difference has been allocated. Source residual is
  a separate term. Imports and exports differ even in the World aggregate.
  The kcal column is FAO's published food supply for this item.
  Keep the 2024 FBS production figure separate from QCL raw wheat. They
  differ by 713,288.93 tonnes across product definitions and editions.

feed.csv
  FBS feed and domestic supply of wheat, barley, maize and sorghum and
  their products, in kt. Divide within the same cereal and year to compare
  shares. No species allocation or claim to cover pasture and byproducts.
  Animal and vegetal kcal/person/day are components of the published total.
  Rounding can leave a difference of 0.01. Never add feed to human food.

livestock.csv
  Six selected QCL stock series, 2010–2024. An means animals. For chickens
  multiply the stock in 1000 An by 1,000. Inventory timing may vary.
  Stock counts alone do not establish slaughter, feed rations or farm work.

CREDITS AND REUSE

FAO. 2023. FAOSTAT: Food Balances (-2013, old methodology and population). [Accessed on 30 December 2026]. https://www.fao.org/faostat/en/#data/FBSH Licence: CC-BY-4.0.

FAO. 2026. FAOSTAT: Food Balances (2010-). [Accessed on 30 December 2026]. https://www.fao.org/faostat/en/#data/FBS Licence: CC-BY-4.0.

FAO. 2025. FAOSTAT: Crops and livestock products. [Accessed on 30 December 2026]. https://www.fao.org/faostat/en/#data/QCL Licence: CC-BY-4.0.

World selections, reshaping and calculated differences by Histeclipse.
Reuse under https://creativecommons.org/licenses/by/4.0/ with credit,
identification of changes and the applicable FAO database terms at
https://www.fao.org/contact-us/terms/db-terms-of-use/en
Respect third-party exceptions. Avoid commercial promotion,
misrepresentation or implied endorsement. FAO does not endorse this work.

Read FAO's methods at https://www.fao.org/4/x9892e/x9892e01.htm
and https://files-faostat.fao.org/production/FBS/Key%20differences%20between%20new%20and%20old%20FBS%20June2022%20.pdf
The sources.csv file identifies exact snapshots. Source files at those
addresses may change. SHA256SUMS applies to the files in this package.
