export { checkedFileId, checkedTenant };

// A name that any disk, address and database takes as it is: no `..`, nothing that differs only in
// its case, and no dot at the end, which Windows drops.
const idPattern = /^[a-z\d]([a-z\d._-]{0,62}[a-z\d])?$/;

const checked = (what: string) => (id: string): string => {
  if (typeof id !== 'string' || !idPattern.test(id)) {
    throw new RangeError(
      `${what} has 1 to 64 small letters, digits, ".", "_" and "-", and begins and ends with a letter or a digit: `
        + `${JSON.stringify(id)} does not.`,
    );
  }

  return id;
};

const checkedTenant = checked('A tenant\'s id');
const checkedFileId = checked('A file\'s id');
