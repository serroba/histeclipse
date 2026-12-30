Human and animal labour
=======================

Histeclipse · Sources checked 30 December 2026
https://histeclipse.limits.world/?layers=energy&energyView=labour&t=2024-06-01T12:00Z

Only world.csv follows the year on the globe. Each other file describes a
different population, period or experiment. Never add them to a world total.
Missing years are unknown. Farm work and the 24-economy comparison each
have a separate year control. The two charts leave the globe date unchanged.
Files use UTF-8, commas, a header and a decimal point.

World hours in employment · world.csv
-------------------------------------

International Labour Organization (ILO), ILO modelled estimates database,
ILOSTAT, November 2025 edition, accessed 30 December 2026.
https://ilostat.ilo.org/databases/iloest/description/
https://ilostat.ilo.org/data/bulk/
https://www.ilo.org/rights-and-permissions
CC BY 4.0 · https://creativecommons.org/licenses/by/4.0/

HOW_2TOT_SEX_NB_A gives weekly hours in thousands. For World, Total, Male and
Female, we multiplied each figure by 1,000 to give weekly_hours, male_hours
and female_hours. The sex totals can differ from the overall total by ten
hours through rounding. We keep the ILO total. HOW_2EMP_SEX_NB_A gives mean
weekly hours actually worked per employed person. We keep those values for
hours_per_employed_person, male_mean and female_mean. Never add the means
or take their simple average. The chart divides weekly_hours by a billion
and rounds to two decimals.

Both indicators cover the main job. Each year represents an average week. The ILO combines reported data with
modelled estimates for missing observations. Revisions can change the past.
We show 2005–2024. The edition extends to 2027. We leave out 2025–2027,
which include projections and have larger differences between the total and
the sum by sex. No backward extrapolation. Hours tell us neither the fraction
of time spent exerting force nor the energy used.

Histeclipse selected, converted and presented these figures independently.
The ILO did not prepare, review or endorse this adaptation. Histeclipse is
solely responsible for the content and accuracy of the presentation.

World farm work model · farm-work.csv
--------------------------------------

Paul Steenwyk, Matthew Kuperus Heun, Paul Brockway, Tânia Sousa and
Sofia Henriques (2022). The Contributions of Muscle and Machine Work to
Land and Labor Productivity in World Agriculture Since 1800. Figures 10
and 11 and Online Resource 5. © The Author(s) 2022.
https://doi.org/10.1007/s41247-022-00096-z
CC BY 4.0 · https://creativecommons.org/licenses/by/4.0/

Histeclipse selected 1925–2012, the years with all four components, and
calculated shares of mechanical work. In Figure 11 divide human, draught
animal and combined liquid-fuel and electric work per hectare by total
physical work per hectare. Multiply by 100. Check against the same ratios
in the Figure 10 workbook. Round independently to 0.1 percentage point.
Totals may differ from 100%. The digits help check the calculation.

The human estimate includes forestry. The model allocates animals to
agricultural tasks and uses assumptions about time and power. Engine work
before 1971 relies on extrapolated fuel inputs. Some animal subtotals and
regional fuel inputs disagree with the world figures. The treatment of
electricity used for other purposes is uncertain. After 2012, missing fuel
inputs prevent a comparable total. We never treat missing inputs as zero.

The tables first put machines above half in 1968. The text says 1966.
The broad shift is clearer than the year it happened. These are estimates
of output from muscles and machines. They cannot measure jobs displaced,
time under load or work reaching a particular plough. Keep this output
separate from fuel, food, installed power and hours in employment.

Annual working time · hours-24.csv
-----------------------------------

Penn World Table 11.0, version 2. Robert C. Feenstra, Robert Inklaar and
Marcel P. Timmer (2015), The Next Generation of the Penn World Table,
American Economic Review 105(10), 3150–3182. www.ggdc.net/pwt
https://doi.org/10.34894/FABVLR
https://www.rug.nl/ggdc/productivity/pwt/
CC BY 4.0 · https://creativecommons.org/licenses/by/4.0/

Histeclipse selected the 24 economies with employment (emp) and annual
hours per person engaged (avh) in every year from 1950 through 2023.
ARG AUS AUT BEL BRA CAN CHE COL DEU DNK ESP FIN FRA GBR IRL ITA JPN MEX
NOR PER PRT SWE USA VEN. China and India lack complete runs. Country
codes can span changing borders, statistical methods and estimates.

For each year sum emp in millions. Sum emp × avh and divide by 1,000
to obtain billion hours. Divide the original sum of the products by
total emp for the weighted annual mean. We round hours per person to
tenths and both totals to thousandths. Compare within this sample only.
The ILO weekly main-job measure uses different definitions. We do not
join the series at 2005 or extrapolate backwards.

Manufacturing weeks · manufacturing-weeks.csv
----------------------------------------------

Oisín Gilmore (2026). The working week in manufacturing since 1820.
DataverseNL, v1.2. https://doi.org/10.34894/Z2TEHC
See also Gilmore (2021), chapter 3 of How Was Life? Volume II, OECD
Publishing, Paris. https://doi.org/10.1787/3d96efc5-en

Histeclipse selected all eight labels with values in 1870, 1913, 1938
and 1950, reshaped the table and rounded to at most six decimal places.
The source and this standalone adaptation are CC BY-SA 4.0.
https://creativecommons.org/licenses/by-sa/4.0/

Series labels need not represent today's borders, particularly Germany.
Records can refer to hours worked, paid or normally scheduled and can
cover only men or particular occupations. No employment weighting or
annual conversion. The data cannot represent all workers. Download and
reuse this file separately under the ShareAlike terms above.

US manufacturing jobs · us-manufacturing.csv
---------------------------------------------

US Bureau of Labor Statistics, Current Employment Statistics.
Unadjusted monthly series CEU3000000006 and CEU3000000007, retrieved
30 December 2026. US federal statistics, public domain.
https://www.bls.gov/ces/
https://www.bls.gov/opub/hom/ces/concepts.htm
https://www.bls.gov/developers/termsOfService.htm

BLS.gov cannot vouch for the data or analyses derived from these data after the data have been retrieved from BLS.gov.

Histeclipse paired payroll jobs in thousands and average weekly paid
hours for production and nonsupervisory employees. Multiply and divide
by 1,000 for approximate weekly hours in millions. The source values
are rounded. Each row represents the reference pay period for that
month. Paid time can include leave and standby. People with two jobs
can appear twice. Never sum the weekly rates to form an annual total.

US farm horse hours · farm-horses.csv
--------------------------------------

M. R. Cooper (1917), Cost of keeping farm horses and cost of horse labor.
US Department of Agriculture Bulletin 560, Tables 1, 12 and 13.
US federal publication, public domain. https://doi.org/10.5962/bhl.title.64491
https://www.biodiversitylibrary.org/item/130859

Histeclipse transcribed the state groups and periods in Table 1 and
the annual averages per horse in Table 13. Table 12 gives Ohio as
867 hours, one more than Table 13. Daily accounts cover 27 farms and
52 annual farm records. A farm can appear in multiple years. The
316 horses do not constitute a census or a single-year stock. These
averages cannot identify team hours, pulling force or useful energy.

Haying with pairs · hay-teams.csv
---------------------------------

H. R. Tolley and W. R. Humphries (1924). Tractors and horses in the winter
wheat belt, Oklahoma, Kansas, Nebraska. US Department of Agriculture
Bulletin 1202, Table 22 and pp. 20–21. US federal publication, public domain.
https://doi.org/10.5962/bhl.title.64625

Histeclipse selected the four haying tasks for the 354 farms with one
tractor and work animals in the 1921 survey. The survey includes mules.
Table 22 reports annual animal-hours per farm. The authors say haying
used two-animal teams throughout. Divide each mean by two to obtain
team-hours. Together the four tasks account for 157 animal-hours or 78.5
team-hours per farm. The numbers are averages across the sampled farms,
not hours for each animal or a national estimate. Other tasks used teams
of varying sizes. No measured drawbar work follows from these durations.

US farm inventories · oxen.csv
------------------------------

US Census Office. Compendium of the Eleventh Census, 1890, Part III (published in 1897),
Agriculture, table 6, page 619. US federal statistics, public domain.
https://www2.census.gov/prod2/decennial/documents/1890b3_p3-07.pdf#page=32
https://www.census.gov/about/policies/citation.html

We transcribed the US row for working oxen on farms on 1 June at five
censuses. Farm coverage and territory change. These are animals, not teams.
They exclude other draught species. The table gives no task duration,
distance, force or rest time. We cannot infer animal-hours or joules.

US household activities and care · care.csv
-------------------------------------------

US Bureau of Labor Statistics, American Time Use Survey, 2024 annual
averages, table 1 (26 June 2025). Public domain. We selected two categories.
https://www.bls.gov/news.release/archives/atus_06262025.htm
https://www.bls.gov/bls/linksite.htm

Hours per average day for the US civilian noninstitutional population
aged 15 and older in occupied households, including people who spent no
time on the activity. Household care includes helping household members.
The two primary activities give (2.01 + 0.51) × 60 = 151.2 minutes, or
10.5% of a day using rounded inputs. Excludes shopping and helping people
outside the household. Child supervision can overlap another activity.
This selection does not measure all unpaid work.

Historical examples and an experiment
--------------------------------------

The following author-created results are licensed under CC BY 4.0.
https://creativecommons.org/licenses/by/4.0/
Histeclipse selected columns, shortened labels and converted tables to CSV.
We have described rounding, calculations and selection below.

malmo.csv · Kathryn E. Gary (2025), The Distinct Seasonality of Early Modern
Casual Labor and the Short Durations of Individual Working Years: Sweden
1500–1800. International Review of Social History 70, S33, 51–80, tables 1–2.
https://doi.org/10.1017/S002085902500001X

Surviving Malmö construction payrolls span 1517–1799 with gaps and changes
of sovereignty. In employer_paid_days_n, n is all days of labour bought
by this employer in a year. Each row groups male workers by skill and
employer demand. The median, mean and standard deviation are individual
paid days at that employer. Observations can include repeat workers.
Use the table values. These grouped rows cannot establish a yearly series.

london.csv · E. E. Sheng (2023 volume, copyright 2024), Did women have
an industrious revolution? Women’s time and work in London, 1750–1830.
Continuity and Change 38, 313–341, tables 10, 11 and 13.
https://doi.org/10.1017/S0268416023000371

Annual hours estimated from London court testimony about women and girls,
1748–1761 and 1829–1831. The all filter uses retained cases. The
exclude_close filter also removes activities closely connected to the
alleged offence. The estimates depend on witness selection, visibility of
work and time weights. Compare periods within a category and filter. The
two filters are alternative calculations. There is no value for 1800.

cycling.csv · Andrea Nicolò, Ilenia Bazzucchi, Jonida Haxhi, Francesco Felici
and Massimo Sacchetti (2014), Comparing Continuous and Intermittent Exercise:
An “Isoeffort” and “Isotime” Approach. PLOS ONE 9, e94990, table 1.
https://doi.org/10.1371/journal.pone.0094990

Fourteen trained male cyclists completed four 30-minute protocols. We
converted the schedules to loaded seconds. The mean power under load times
loaded seconds gives joules. The session mean already includes unloaded
pedalling, so use elapsed seconds with it. Divide by 1,000 for kilojoules.
Both calculations agree within 1 kJ with reported work after rounding.
sd_kJ is the reported standard deviation of work. These trials measure
external output at the pedals. They cannot convert a time diary to energy.
