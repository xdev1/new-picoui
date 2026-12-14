export { defineUiElement };

// Registers a subclass (the app may register the class itself under a tag of its own) under `tag`, unless the tag is
// taken (a second import, a second bundle).
function defineUiElement(tag: string, element: CustomElementConstructor): void {
  if (customElements.get(tag) === undefined) {
    customElements.define(tag, class extends element {});
  }
}
