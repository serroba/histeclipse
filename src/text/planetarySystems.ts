import bibliography from '../sources/exoplanetReferences.json?raw';

// The star map loads the shared catalogue without fetching the publication index.
export { systems, type Planet, type System } from '../data/planetarySystems';
export const references = JSON.parse(bibliography) as [string, string][];
