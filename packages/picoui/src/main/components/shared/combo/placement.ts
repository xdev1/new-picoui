export { adoptSheet, adoptStyles };

// Only the popup's placement: the look is the client's. `:where()`: no specificity, so the client's CSS overrides any
// of it (e.g. its own `margin-block` or `max-height`). The popover's own `inset` and `margin` (which center it) are
// reset; below the anchor, above it where there is more room, at least as wide, never larger than its room; hidden
// when the anchor scrolls out of view.
const CSS = /* css */ `
  :where([data-combo-popup]) {
    position-area: block-end span-inline-end;
    position-try-fallbacks: flip-block;
    position-try-order: most-height;
    position-visibility: anchors-visible;
    inset: auto;
    margin: 0;
    min-width: anchor-size(width);
    max-height: 100%;
    box-sizing: border-box;
  }
`;

let sheet: CSSStyleSheet | undefined;

// The placement's stylesheet, adopted into the document or shadow root of the popup, once.
function adoptStyles(node: Node): void {
  if (sheet === undefined) {
    sheet = new CSSStyleSheet();
    sheet.replaceSync(CSS);
  }

  adoptSheet(node, sheet);
}

// Adopts a stylesheet into the document or shadow root of a node, once.
function adoptSheet(node: Node, styleSheet: CSSStyleSheet): void {
  const root = node.getRootNode();

  if (!(root instanceof Document || root instanceof ShadowRoot)) {
    return;
  }

  if (!root.adoptedStyleSheets.includes(styleSheet)) {
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, styleSheet];
  }
}
