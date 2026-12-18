// Australian Museum gallery captions and credits checked 18 December 2026.
// Paths point to the museum's own previews and enlarged images. An empty genus
// prevents a generic fossil or an uncertain identification becoming a globe link.
export type SydneyImage = readonly [
  genus: string,
  title: string,
  description: string,
  creator: string,
  page: string,
  preview: string,
  large: string,
];
