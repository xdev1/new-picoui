export { pathOf, urlOf };

/** The folder the shell is served in, as it was built: `/`, or one below the site's root (`/demo/app-desk/`). */
const base = import.meta.env.BASE_URL;

/** The shell's own path of the page's URL: without the folder it is served in and without slashes at its ends. */
function pathOf(): string {
  const { pathname } = location;

  return (pathname.startsWith(base) ? pathname.slice(base.length) : pathname).replace(/^\/+|\/+$/g, '');
}

/** The URL's path of one of the shell's own paths (`acme/notes`; `''`: its start), also of a file it ships. */
function urlOf(path: string): string {
  return `${base}${path}`;
}
