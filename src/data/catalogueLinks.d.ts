declare module 'virtual:catalogue-links' {
  const links: readonly {
    readonly id: string;
    readonly title: string;
    readonly sources: readonly string[];
  }[];
  export default links;
}
