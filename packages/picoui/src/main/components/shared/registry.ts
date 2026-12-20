export { createRegistry };

// The tag of a component's element class (`classOf`, one per component), registered on first use under the first free
// tag of `internal-<name>-1`, `-2`, … So the wrapper's tags never collide with the host's. The adapter and the theme
// come from the nearest provider element, not from the class.
function createRegistry(name: string, classOf: () => CustomElementConstructor): () => string {
  let tag: string | undefined;

  return () => {
    // A server has no registry: the tag the browser gives first, so its markup is the browser's element.
    if (typeof customElements === 'undefined') {
      return `internal-${name}-1`;
    }

    if (tag === undefined) {
      tag = freeTag(`internal-${name}-`);
      customElements.define(tag, classOf());
    }

    return tag;
  };
}

function freeTag(prefix: string): string {
  let index = 1;

  while (customElements.get(`${prefix}${index}`) !== undefined) {
    index++;
  }

  return `${prefix}${index}`;
}
