export { updateDom };

// Brings the content of `target` up to date with new markup, in place: an element that is the same in both stays the
// element it is, and only what differs is changed. So what belongs to the elements and not to the markup survives a
// render: the focus, the text typed into an input, a click between its mouse down and its mouse up.
function updateDom(target: Element, markup: string): void {
  const template = document.createElement('template');

  template.innerHTML = markup;
  updateChildren(target, template.content);
}

// Child by child, by their place: the same kind of node is updated, another one replaced.
function updateChildren(current: ParentNode, wanted: ParentNode): void {
  const currentNodes = [...current.childNodes];
  const wantedNodes = [...wanted.childNodes];

  wantedNodes.forEach((wantedNode, index) => {
    const currentNode = currentNodes[index];

    if (currentNode === undefined) {
      current.append(wantedNode);
    } else if (
      currentNode instanceof Element && wantedNode instanceof Element && currentNode.tagName === wantedNode.tagName
    ) {
      updateAttributes(currentNode, wantedNode);
      updateChildren(currentNode, wantedNode);
    } else if (currentNode instanceof Text && wantedNode instanceof Text) {
      // Set only when it differs: a live region is announced when its text changes.
      if (currentNode.data !== wantedNode.data) {
        currentNode.data = wantedNode.data;
      }
    } else {
      currentNode.replaceWith(wantedNode);
    }
  });

  for (const surplus of currentNodes.slice(wantedNodes.length)) {
    surplus.remove();
  }
}

function updateAttributes(current: Element, wanted: Element): void {
  for (const name of current.getAttributeNames()) {
    if (!wanted.hasAttribute(name)) {
      current.removeAttribute(name);
    }
  }

  for (const name of wanted.getAttributeNames()) {
    const value = wanted.getAttribute(name) ?? '';

    if (current.getAttribute(name) !== value) {
      current.setAttribute(name, value);

      // An input shows its property, which no longer follows the attribute once the user typed: a new value from the
      // markup replaces the typed text; the same value leaves it alone.
      if (name === 'value' && current instanceof HTMLInputElement) {
        current.value = value;
      }
    }
  }
}
