/** The tests that read generated passages, directly or through the field guide and catalogue.
 * They form one Vitest project so a mixed run prepares both JSON files once, before collection. */
export const searchReaders = [
  // passagesFile() reads the JSON synchronously, often when the module is first imported.
  'src/data/paperAuthors.test.ts',
  'src/features/texts/connections/graph.test.ts',
  'src/features/texts/connections/workspace.dom.test.ts',
  'src/features/texts/papers.test.ts',
  'src/features/texts/passages.build.test.ts',
  'src/features/texts/searchPanel.dom.test.ts',
  'src/text/meaning.test.ts',
  'src/text/nearby.test.ts',
  'src/text/passages.test.ts',
  'src/text/wordSearch.test.ts',

  // The field guide and HTML checks read the passages to resolve links.
  'src/explore/eclipseGuide.test.ts',
  'src/explore/guideCoverage.test.ts',
  'src/explore/library.test.ts',
  'src/explore/themeGeneration.test.ts',
  'src/indexHtml.test.ts',

  // The catalogue inventories public/data, including the passages and the vector index.
  'src/data/dataPage.test.ts',
  'src/data/servedCatalog.test.ts',
  'src/dataContracts.test.ts',
  'src/sources/dataHeaders.test.ts',
  'src/sources/registry.test.ts',
  'src/ui/whySources.dom.test.ts',
];
