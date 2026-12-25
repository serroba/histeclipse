/** A text's words as the papers' search compares them: lower case, without accents. */
export function terms(text: string): string[] {
  // Keep surnames such as Wells and Li intact, including short names and initials.
  return (
    text
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .toLowerCase()
      .match(/[\p{L}\p{N}]+/gu) ?? []
  );
}
