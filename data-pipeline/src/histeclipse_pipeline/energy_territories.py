"""Pair UN energy balances with calendar-year populations (#2566).

UNSD's time and geographical notes list the exceptions, including mixed fuel scopes:
https://unstats.un.org/unsd/energystats/pubs/yearbook/2023/05gn.pdf (pp. xx-xxii).
Additional product-specific periods for New Zealand, Rwanda, Samoa and Tonga:
https://unstats.un.org/unsd/energystats/pubs/yearbook/2023/metadata.pdf (pp. 70, 81, 85, 98).
Ukraine's territorial break after March 2014:
https://unstats.un.org/unsd/energystats/pubs/yearbook/2023/06cn.pdf (p. xxiv).
Check the balance flow's own REF_AREA availability for each year before importing:
https://data.un.org/legacy/ws/rest/availableconstraint/UNSD,DF_UNData_EnergyBalance,1.0/.B09_TE.B25_FEC.HSO/all/all
"""

from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from collections.abc import Mapping

# UNdata Energy Balance REF_AREA -> (viewer identifier, reporting area).
# Use CL_AREA from DSD_ENERGY_BALANCE_UNDATA 1.0 for the names and scope.
# Match WDI SP.POP.TOTL country metadata by area, keeping KSV for Kosovo
# as on the carbon map. A composite's identifier locates its principal
# country on the map. It does not establish the population denominator.
AREAS: dict[str, tuple[str, str]] = {
    "004": ("AFG", "Afghanistan"),
    "008": ("ALB", "Albania"),
    "012": ("DZA", "Algeria"),
    "016": ("ASM", "American Samoa"),
    "020": ("AND", "Andorra"),
    "024": ("AGO", "Angola"),
    "028": ("ATG", "Antigua and Barbuda"),
    "031": ("AZE", "Azerbaijan"),
    "032": ("ARG", "Argentina"),
    "036": ("AUS", "Australia"),
    "040": ("AUT", "Austria"),
    "044": ("BHS", "Bahamas"),
    "048": ("BHR", "Bahrain"),
    "050": ("BGD", "Bangladesh"),
    "051": ("ARM", "Armenia"),
    "052": ("BRB", "Barbados"),
    "056": ("BEL", "Belgium"),
    "060": ("BMU", "Bermuda"),
    "064": ("BTN", "Bhutan"),
    "068": ("BOL", "Bolivia"),
    "070": ("BIH", "Bosnia and Herzegovina"),
    "072": ("BWA", "Botswana"),
    "076": ("BRA", "Brazil"),
    "084": ("BLZ", "Belize"),
    "090": ("SLB", "Solomon Islands"),
    "092": ("VGB", "British Virgin Islands"),
    "096": ("BRN", "Brunei Darussalam"),
    "100": ("BGR", "Bulgaria"),
    "104": ("MMR", "Myanmar"),
    "108": ("BDI", "Burundi"),
    "112": ("BLR", "Belarus"),
    "116": ("KHM", "Cambodia"),
    "120": ("CMR", "Cameroon"),
    "124": ("CAN", "Canada"),
    "132": ("CPV", "Cabo Verde"),
    "136": ("CYM", "Cayman Islands"),
    "140": ("CAF", "Central African Republic"),
    "144": ("LKA", "Sri Lanka"),
    "148": ("TCD", "Chad"),
    "152": ("CHL", "Chile"),
    "156": ("CHN", "China"),
    "170": ("COL", "Colombia"),
    "174": ("COM", "Comoros"),
    "178": ("COG", "Republic of the Congo"),
    "180": ("COD", "Democratic Republic of the Congo"),
    "184": ("COK", "Cook Islands"),
    "188": ("CRI", "Costa Rica"),
    "191": ("HRV", "Croatia"),
    "192": ("CUB", "Cuba"),
    "196": ("CYP", "Cyprus"),
    "203": ("CZE", "Czechia"),
    "204": ("BEN", "Benin"),
    "208": ("DNK", "Denmark"),
    "212": ("DMA", "Dominica"),
    "214": ("DOM", "Dominican Republic"),
    "218": ("ECU", "Ecuador"),
    "222": ("SLV", "El Salvador"),
    "226": ("GNQ", "Equatorial Guinea"),
    "231": ("ETH", "Ethiopia"),
    "232": ("ERI", "Eritrea"),
    "233": ("EST", "Estonia"),
    "234": ("FRO", "Faroe Islands"),
    "238": ("FLK", "Falkland Islands (Malvinas)"),
    "242": ("FJI", "Fiji"),
    "246": ("FIN", "Finland"),
    "251": ("FRA", "France and Monaco"),
    "258": ("PYF", "French Polynesia"),
    "262": ("DJI", "Djibouti"),
    "266": ("GAB", "Gabon"),
    "268": ("GEO", "Georgia"),
    "270": ("GMB", "Gambia"),
    "275": ("PSE", "State of Palestine"),
    "276": ("DEU", "Germany"),
    "288": ("GHA", "Ghana"),
    "292": ("GIB", "Gibraltar"),
    "296": ("KIR", "Kiribati"),
    "300": ("GRC", "Greece"),
    "304": ("GRL", "Greenland"),
    "308": ("GRD", "Grenada"),
    "320": ("GTM", "Guatemala"),
    "324": ("GIN", "Guinea"),
    "328": ("GUY", "Guyana"),
    "332": ("HTI", "Haiti"),
    "340": ("HND", "Honduras"),
    "344": ("HKG", "Hong Kong SAR"),
    "348": ("HUN", "Hungary"),
    "352": ("ISL", "Iceland"),
    "356": ("IND", "India"),
    "360": ("IDN", "Indonesia"),
    "364": ("IRN", "Iran"),
    "368": ("IRQ", "Iraq"),
    "372": ("IRL", "Ireland"),
    "376": ("ISR", "Israel"),
    "382": ("ITA", "Italy, San Marino and the Holy See"),
    "384": ("CIV", "Côte d'Ivoire"),
    "388": ("JAM", "Jamaica"),
    "392": ("JPN", "Japan"),
    "398": ("KAZ", "Kazakhstan"),
    "400": ("JOR", "Jordan"),
    "404": ("KEN", "Kenya"),
    "408": ("PRK", "North Korea"),
    "410": ("KOR", "South Korea"),
    "412": ("KSV", "Kosovo"),
    "414": ("KWT", "Kuwait"),
    "417": ("KGZ", "Kyrgyzstan"),
    "418": ("LAO", "Laos"),
    "422": ("LBN", "Lebanon"),
    "426": ("LSO", "Lesotho"),
    "428": ("LVA", "Latvia"),
    "430": ("LBR", "Liberia"),
    "434": ("LBY", "Libya"),
    "440": ("LTU", "Lithuania"),
    "442": ("LUX", "Luxembourg"),
    "446": ("MAC", "Macao SAR"),
    "450": ("MDG", "Madagascar"),
    "454": ("MWI", "Malawi"),
    "458": ("MYS", "Malaysia"),
    "462": ("MDV", "Maldives"),
    "466": ("MLI", "Mali"),
    "470": ("MLT", "Malta"),
    "478": ("MRT", "Mauritania"),
    "480": ("MUS", "Mauritius"),
    "484": ("MEX", "Mexico"),
    "496": ("MNG", "Mongolia"),
    "498": ("MDA", "Moldova"),
    "499": ("MNE", "Montenegro"),
    "500": ("MSR", "Montserrat"),
    "504": ("MAR", "Morocco"),
    "508": ("MOZ", "Mozambique"),
    "512": ("OMN", "Oman"),
    "516": ("NAM", "Namibia"),
    "520": ("NRU", "Nauru"),
    "524": ("NPL", "Nepal"),
    "528": ("NLD", "Netherlands"),
    "531": ("CUW", "Curaçao"),
    "533": ("ABW", "Aruba"),
    "534": ("SXM", "Sint Maarten (Dutch part)"),
    "535": ("BES", "Bonaire, Sint Eustatius and Saba"),
    "540": ("NCL", "New Caledonia"),
    "548": ("VUT", "Vanuatu"),
    "554": ("NZL", "New Zealand"),
    "558": ("NIC", "Nicaragua"),
    "562": ("NER", "Niger"),
    "566": ("NGA", "Nigeria"),
    "570": ("NIU", "Niue"),
    "579": ("NOR", "Norway, Svalbard and Jan Mayen"),
    "580": ("MNP", "Northern Mariana Islands"),
    "583": ("FSM", "Federated States of Micronesia"),
    "585": ("PLW", "Palau"),
    "586": ("PAK", "Pakistan"),
    "591": ("PAN", "Panama"),
    "598": ("PNG", "Papua New Guinea"),
    "600": ("PRY", "Paraguay"),
    "604": ("PER", "Peru"),
    "608": ("PHL", "Philippines"),
    "616": ("POL", "Poland"),
    "620": ("PRT", "Portugal"),
    "624": ("GNB", "Guinea-Bissau"),
    "626": ("TLS", "Timor-Leste"),
    "634": ("QAT", "Qatar"),
    "642": ("ROU", "Romania"),
    "643": ("RUS", "Russian Federation"),
    "646": ("RWA", "Rwanda"),
    "652": ("BLM", "Saint Barthélemy"),
    "654": ("SHN", "Saint Helena"),
    "659": ("KNA", "Saint Kitts and Nevis"),
    "660": ("AIA", "Anguilla"),
    "662": ("LCA", "Saint Lucia"),
    "663": ("MAF", "Saint Martin (French part)"),
    "666": ("SPM", "Saint Pierre and Miquelon"),
    "670": ("VCT", "Saint Vincent and the Grenadines"),
    "678": ("STP", "São Tomé and Príncipe"),
    "682": ("SAU", "Saudi Arabia"),
    "686": ("SEN", "Senegal"),
    "688": ("SRB", "Serbia"),
    "690": ("SYC", "Seychelles"),
    "694": ("SLE", "Sierra Leone"),
    "702": ("SGP", "Singapore"),
    "703": ("SVK", "Slovakia"),
    "704": ("VNM", "Viet Nam"),
    "705": ("SVN", "Slovenia"),
    "706": ("SOM", "Somalia"),
    "710": ("ZAF", "South Africa"),
    "716": ("ZWE", "Zimbabwe"),
    "724": ("ESP", "Spain"),
    "728": ("SSD", "South Sudan"),
    "729": ("SDN", "Sudan"),
    "740": ("SUR", "Suriname"),
    "748": ("SWZ", "Eswatini"),
    "752": ("SWE", "Sweden"),
    "757": ("CHE", "Switzerland (including Liechtenstein for oil)"),
    "760": ("SYR", "Syria"),
    "762": ("TJK", "Tajikistan"),
    "764": ("THA", "Thailand"),
    "768": ("TGO", "Togo"),
    "776": ("TON", "Tonga"),
    "780": ("TTO", "Trinidad and Tobago"),
    "784": ("ARE", "United Arab Emirates"),
    "788": ("TUN", "Tunisia"),
    "792": ("TUR", "Türkiye"),
    "795": ("TKM", "Turkmenistan"),
    "796": ("TCA", "Turks and Caicos Islands"),
    "798": ("TUV", "Tuvalu"),
    "800": ("UGA", "Uganda"),
    "804": ("UKR", "Ukraine"),
    "807": ("MKD", "North Macedonia"),
    "818": ("EGY", "Egypt"),
    "826": ("GBR", "United Kingdom"),
    "834": ("TZA", "Tanzania"),
    "840": ("USA", "United States"),
    "854": ("BFA", "Burkina Faso"),
    "858": ("URY", "Uruguay"),
    "860": ("UZB", "Uzbekistan"),
    "862": ("VEN", "Venezuela"),
    "876": ("WLF", "Wallis and Futuna Islands"),
    "882": ("WSM", "Samoa"),
    "887": ("YEM", "Yemen"),
    "894": ("ZMB", "Zambia"),
}

# No economy row in this WDI release. Saint Helena is also on a fiscal year.
_NO_POPULATION = {"184", "238", "500", "535", "570", "652", "654", "660", "666", "876"}

# Even a fiscal electricity series alone affects the total (Bhutan and Egypt).
_HOLD = {
    "004": "The reporting year starts on 21 March.",
    "364": "The reporting year starts on 21 March.",
    "036": "The reporting year ends in June.",
    "050": "The reporting year ends in June.",
    "064": "Electricity is reported for a year ending in June.",
    "818": "Electricity is reported for a year ending in June.",
    "776": "Electricity is reported for a year ending in June.",
    "524": "The reporting year ends in June.",
    "748": "The reporting year ends in March.",
    "586": "The reporting year starts in July.",
    "356": "The reporting year starts in April.",
    "392": "The reporting year starts in April.",
    "104": "The reporting year ends in March.",
    "251": "Energy includes Monaco. Coverage of overseas France changed in 2011.",
    "382": "Energy includes San Marino and the Holy See.",
    "579": "Energy includes Svalbard and Jan Mayen.",
    "757": "Only oil includes Liechtenstein.",
    "498": "Energy excludes Bender. The population boundary needs checking.",
    "826": "Coal and oil supplies include shipments to the Crown Dependencies.",
    "840": "Oil statistics include Puerto Rico, Guam and the US Virgin Islands.",
}

# First and last affected years, inclusive. An open end continues into later releases.
# New Zealand's switch to calendar years is also in the IEA's Electricity Information
# documentation (July 2026, p. 121).
_PERIODS: dict[str, tuple[int, int | None, str]] = {
    "268": (1990, 2012, "Georgia's energy and population boundaries are unclear before 2013."),
    "554": (1990, 1993, "Electricity and heat are reported for a year starting in April."),
    "646": (2018, None, "Oil is reported for a year starting in July."),
    "804": (
        2014,
        None,
        "Ukraine could not report figures for Crimea and Sevastopol after March 2014.",
    ),
    "882": (2017, 2023, "Electricity is reported for a year ending in June."),
}

# Successors appear separately in the balance flow from 1992. The code list
# includes 200, but the current flow supplies no Czechoslovak observations.
_SEPARATE = 1992
_TIMOR_SEPARATE = 2002
_FIRST = {
    "203": _SEPARATE,
    "703": _SEPARATE,
    "276": 1991,
    "887": 1991,  # Germany and Yemen
    "626": _TIMOR_SEPARATE,
    "728": 2012,
    "729": 2012,  # South Sudan and Sudan
}


def includes_timor_leste(area: str, year: int) -> bool:
    """UNSD combines both areas through 2001. WDI counts both separately in EAP."""
    return area == "360" and year < _TIMOR_SEPARATE


def rate_hold(area: str, year: int | None = None) -> str | None:
    """Explain a gap in watts per person. Without a year, report only standing gaps."""
    if area in _NO_POPULATION:
        return "The World Bank has no separate population estimate for this area."
    if year is not None and area in _PERIODS:
        first, last, reason = _PERIODS[area]
        if year >= first and (last is None or year <= last):
            return reason
    return _HOLD.get(area)


def calendar_territories(year: int, area_to_iso: Mapping[str, str]) -> dict[str, frozenset[str]]:
    """Select disjoint population areas for covered_subset, preserving UN reporting codes.

    Supply the year's reporting codes and their viewer identifiers from AREAS.
    WDI uses XKX for Kosovo. The map uses KSV.
    Keep Denmark (208) separate from the Faroes (234) and Greenland (304). An
    explicitly supplied former Czechoslovakia (200) needs both populations.
    Pass missing WDI economies through so the audit can count absent populations
    separately from areas omitted for period or boundary differences.
    """
    selected: dict[str, frozenset[str]] = {}
    for area, iso in area_to_iso.items():
        if area == "001" or iso == "WLD":
            continue
        if year < _FIRST.get(area, 1990):
            continue
        if area not in _NO_POPULATION and rate_hold(area, year):
            continue
        if area == "200" and iso == "CSK":
            if year < _SEPARATE:
                selected[area] = frozenset({"CZE", "SVK"})
        elif area not in AREAS or AREAS[area][0] != iso:
            msg = f"Invalid UN or population area: {area} / {iso}"
            raise ValueError(msg)
        elif includes_timor_leste(area, year):
            selected[area] = frozenset({"IDN", "TLS"})
        else:
            selected[area] = frozenset({"XKX" if iso == "KSV" else iso})
    return selected
