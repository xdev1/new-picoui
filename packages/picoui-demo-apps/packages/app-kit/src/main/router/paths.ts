export type { Route };
export { pathFrom, routeOf };

/** What a path leads to: nothing (the start page), a module, what is below it (a record, a page), a record's tab. */
type Route = {
  readonly module?: string;
  readonly id?: string;
  readonly tab?: string;
  /** The path has more parts than that: nothing is there. */
  readonly lost?: true;
};

/** A path of the app's, by its parts: the module, the record, its tab. */
const pathFrom = (...parts: readonly (string | undefined)[]): string =>
  `/${parts.filter((part) => part !== undefined).map(encodeURIComponent).join('/')}`;

/** The parts of a path (`/meetings/m1/agenda`). */
function routeOf(path: string): Route {
  const [module, id, tab, more] = path.split('/').filter((part) => part !== '').map(decoded);

  if (more !== undefined) {
    return { lost: true };
  }

  return {
    ...(module === undefined ? {} : { module }),
    ...(id === undefined ? {} : { id }),
    ...(tab === undefined ? {} : { tab }),
  };
}

// A hash is typed by anyone: a wrong escape is taken as it is.
function decoded(part: string): string {
  try {
    return decodeURIComponent(part);
  } catch {
    return part;
  }
}
