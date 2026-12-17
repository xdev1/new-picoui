export { deepAll };

// The elements that match, also in the shadow roots.
function deepAll<E extends Element = HTMLElement>(selector: string, root: ParentNode = document): E[] {
  return [...root.querySelectorAll('*')].flatMap((element) => [
    ...(element.matches(selector) ? [element as E] : []),
    ...(element.shadowRoot === null ? [] : deepAll<E>(selector, element.shadowRoot)),
  ]);
}
