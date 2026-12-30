import providers from './scientificProviders.json' with { type: 'json' };

const pin = providers.usHistory;
const base = pin.root + 'releases/' + pin.release + '/';
export const US_ENERGY = {
  csv: base + 'us-history.csv',
  notes: base + 'sources.json',
  licence: 'https://creativecommons.org/licenses/by/4.0/',
};
