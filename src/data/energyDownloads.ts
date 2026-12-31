import providers from './scientificProviders.json' with { type: 'json' };

function download(pin: { root: string; release: string }, name: string) {
  const base = pin.root + 'releases/' + pin.release + '/';
  return { csv: base + name + '.csv', notes: base + 'sources.json' };
}
export const US_ENERGY = {
  ...download(providers.usHistory, 'us-history'),
  licence: 'https://creativecommons.org/licenses/by/4.0/',
};
export const SWEDEN = download(providers.seBalances, 'se-balances');
export const ENERGY_RATES = download(providers.energyRates, 'energy-rates');
const folder = 'downloads/energy-production/';
export const PRODUCTION = {
  source: 'https://www.theshiftdataportal.org/energy/primary-energy',
  csv: folder + 'production.csv',
  notes: folder + 'README.txt',
};

export const NATIONAL_BIOMASS = download(providers.nationalBiomass, 'biomass');
export const WOOD = {
  csv: 'downloads/wood-fuels/world.csv',
  notes: 'downloads/wood-fuels/README.txt',
  source: 'https://www.fao.org/faostat/en/#data/FO',
};

const foodFolder = 'downloads/food/';
export const FOOD = {
  csv: foodFolder + 'availability.csv',
  bundle: foodFolder + 'food-world-1961-2024.zip',
  notes: foodFolder + 'README.txt',
  tables: [
    { label: 'Crop yields', href: foodFolder + 'crops.csv' },
    { label: 'Wheat balance', href: foodFolder + 'wheat.csv' },
    { label: 'Livestock', href: foodFolder + 'livestock.csv' },
    { label: 'Animal feed', href: foodFolder + 'feed.csv' },
  ],
};

const labourFolder = 'downloads/labour/';
export const LABOUR = {
  csv: labourFolder + 'world.csv',
  notes: labourFolder + 'README.txt',
  examples: {
    farm: labourFolder + 'farm-work.csv',
    sample: labourFolder + 'hours-24.csv',
    traction: labourFolder + 'brattleboro-work.csv',
    hay: labourFolder + 'hay-teams.csv',
    horses: labourFolder + 'farm-horses.csv',
    washington: labourFolder + 'presidents-house.csv',
    earlyWeeks: labourFolder + 'manufacturing-weeks-before-1870.csv',
    manufacturing: labourFolder + 'manufacturing-weeks.csv',
    payroll: labourFolder + 'us-manufacturing.csv',
    oxen: labourFolder + 'oxen.csv',
    care: labourFolder + 'care.csv',
    malmo: labourFolder + 'malmo.csv',
    london: labourFolder + 'london.csv',
    cycling: labourFolder + 'cycling.csv',
  },
};

const society = 'downloads/energy-society/';
export const SOCIETY = {
  accounts: 'accounts/',
  accountsZip: 'downloads/accounts/accounts.zip',
  accountsNotes: 'downloads/accounts/sources.txt',
  uses: society + 'useful/end-uses.csv',
  totals: society + 'useful/totals.csv',
  returns: society + 'returns/final.csv',
  stages: society + 'returns/boundaries.csv',
  dietary: society + 'food/world-matched.csv',
  us: society + 'food/usda-periods.csv',
  overlap: society + 'food/us-overlap.csv',
  roman: society + 'cases/roman-scenarios.csv',
  notes: society + 'sources.txt',
  bundle: society + 'tables.zip',
  indicators: society + 'indicators.zip',
  methods: society + 'indicators.txt',
};
