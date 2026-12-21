export { adoptSheet, adoptStyles };

// Only the popup's placement: the look is the client's. `:where()`: no specificity, so the client's CSS overrides any
// of it (e.g. its own `margin-block` or `max-height`). The popover's own `inset` and `margin` (which center it) are
// reset; below the anchor, above it when there is no room, at least as wide; hidden when the anchor scrolls out of
// view.
// The first side that holds the whole popup (`position-try-order: normal`). Only when none does, it is cut to its
// room (the client makes it scroll): on the first side with room for a few options (`--combo-popup-fit`), else below
// whatever its room (`--combo-popup-squeeze`). So no `max-height: 100%` on the popup itself, and no `most-height`: a
// browser would lay the popup out in a room of a few pixels too, and keep the width of the scrollbar it has there.
const css = /* css */ `
  @position-try --combo-popup-fit {
    min-height: 10em;
    max-height: stretch;
  }

  @position-try --combo-popup-squeeze {
    max-height: stretch;
  }

  :where([data-combo-popup]) {
    position-area: block-end span-inline-end;
    position-try-fallbacks: flip-block, --combo-popup-fit, --combo-popup-fit flip-block, --combo-popup-squeeze;
    position-try-order: normal;
    position-visibility: anchors-visible;
    inset: auto;
    margin: 0;
    min-width: anchor-size(width);
    box-sizing: border-box;
  }
`;

let sheet: CSSStyleSheet | undefined;

// The placement's stylesheet, adopted into the document or shadow root of the popup, once.
function adoptStyles(node: Node): void {
  if (sheet === undefined) {
    sheet = new CSSStyleSheet();
    sheet.replaceSync(css);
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
