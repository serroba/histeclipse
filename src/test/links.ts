/**
 * The links in a part of the page, as a test compares them: each one's words and where it leads.
 * A study a test expects to see named is then checked as a link to its DOI, `{ label, href }`,
 * which the citation lint reads as cited (#1710).
 */
export function linksIn(root: ParentNode | null | undefined): { label: string; href: string }[] {
  return [...(root?.querySelectorAll('a') ?? [])].map((link) => ({
    label: link.textContent,
    href: link.getAttribute('href') ?? '',
  }));
}
