Human and animal labour
=======================

Histeclipse · Sources checked 30 December 2026
https://histeclipse.limits.world/?layers=energy&energyView=labour&t=2024-06-01T12:00Z

Only world.csv follows the year on the globe. Each other file describes a
different population, period or experiment. Never add them to a world total.
Missing years are unknown. None of the tables describes global animal work.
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

Each year represents a week on average. The ILO combines reported data with
modelled estimates for missing observations. Revisions can change the past.
We show 2005–2024. The edition extends to 2027. We leave out 2025–2027,
which include projections and have larger differences between the total and
the sum by sex. No backward extrapolation. Hours tell us neither the fraction
of time spent exerting force nor the energy used.

Histeclipse selected, converted and presented these figures independently.
The ILO did not prepare, review or endorse this adaptation. Histeclipse is
solely responsible for the content and accuracy of the presentation.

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
