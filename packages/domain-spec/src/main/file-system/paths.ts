export { joined, splitPath };

const namesOf = (path: string, names: readonly string[]): readonly string[] => {
  if (names.some((name) => name === '' || name === '.' || name === '..')) {
    throw new RangeError(`A path has no empty name, no "." and no "..": ${JSON.stringify(path)}.`);
  }

  return names;
};

/** The names a path leads through; none for `/`. */
function splitPath(path: string): readonly string[] {
  if (!path.startsWith('/')) {
    throw new RangeError(`A path begins with "/": ${JSON.stringify(path)} does not.`);
  }

  return path === '/' ? [] : namesOf(path, path.slice(1).split('/'));
}

/** The path of what is in a folder; `path` is one name or several. */
const joined = (folder: string, path: string): string =>
  [folder === '/' ? '' : folder, ...namesOf(path, path.split('/'))].join('/');
