export { NotesRouter };

/** The app's part of the URL: `/notes` the list, `/notes/<id>` a note, `/notes/new?title=…` a new one. */
class NotesRouter {
  readonly #basePath: string;
  readonly #listeners = new Set<() => void>();

  constructor(basePath: string) {
    this.#basePath = basePath;
  }

  /** What follows the app's base path, without slashes around it; `''`: the list. */
  readonly getPath = (): string => location.pathname.slice(this.#basePath.length).replaceAll(/^\/|\/$/g, '');

  readonly subscribe = (listener: () => void): () => void => {
    this.#listeners.add(listener);

    return () => this.#listeners.delete(listener);
  };

  go(path: string): void {
    history.pushState(null, '', this.#hrefOf(path));
    this.notify();
  }

  replace(path: string): void {
    history.replaceState(null, '', this.#hrefOf(path));
    this.notify();
  }

  notify(): void {
    this.#listeners.forEach((listener) => listener());
  }

  #hrefOf(path: string): string {
    return path === '' ? this.#basePath : `${this.#basePath}/${path}`;
  }
}
