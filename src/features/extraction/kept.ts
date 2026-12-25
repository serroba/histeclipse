/** What `make` gives, kept until one of what it is made from changes: a halo is laid out once. */
export function kept<Of extends readonly unknown[], T>(make: (...of: Of) => T): (...of: Of) => T {
  let last: { readonly of: Of; readonly is: T } | null = null;
  return (...of) => {
    const same = last?.of.every((each, i) => each === of[i]) === true;
    if (last === null || !same) last = { of, is: make(...of) };
    return last.is;
  };
}
