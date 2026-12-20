export { ElementBase };

// The class every element extends: the browser's `HTMLElement`. Where there is none (a server that renders a
// framework's components), an empty class stands in, so the modules of the elements load there too; no element is
// ever made there.
const ElementBase: typeof HTMLElement = globalThis.HTMLElement ?? (class {} as typeof HTMLElement);
