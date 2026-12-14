export { adoptSheet, adoptStyles };

// Only the popup's placement: the look is the client's. `:where()`: no specificity, so the client's CSS overrides any
// of it (its own `margin`, `max-height`, other position tries). The popover's own `inset` and `margin` (which center
// it) are reset; at its anchor by `data-placement`, on the other side when there is no room; hidden when the anchor
// scrolls out of view. At a point (`data-at-point`, a context menu): the script places it.
// The first place that holds the whole popup, in the tries' order (`position-try-order: normal`). Only when none does,
// it is cut to its room (the client makes it scroll): on the first side with room for a few items
// (`--menu-popup-fit`), else on the placement's side whatever its room (`--menu-popup-squeeze`). So no `max-height:
// 100%` on the popup itself, and no `most-height`: a browser would lay the popup out in a room of a few pixels too,
// and keep the width of the scrollbar it has there.
const FLIPS = 'flip-block, flip-inline, flip-block flip-inline';
const SIDE_FLIPS = 'flip-inline, flip-block, flip-inline flip-block';
const CUTS = '--menu-popup-fit, --menu-popup-fit flip-block, --menu-popup-squeeze';

const CSS = /* css */ `
  @position-try --menu-popup-fit {
    min-height: 10em;
    max-height: stretch;
  }

  @position-try --menu-popup-squeeze {
    max-height: stretch;
  }

  :where([data-menu-popup]) {
    position-try-order: normal;
    position-visibility: anchors-visible;
    inset: auto;
    margin: 0;
    box-sizing: border-box;
  }

  :where([data-menu-popup][data-placement='bottom-start']) {
    position-area: block-end span-inline-end;
    position-try-fallbacks: ${FLIPS}, ${CUTS};
  }

  :where([data-menu-popup][data-placement='bottom-end']) {
    position-area: block-end span-inline-start;
    position-try-fallbacks: ${FLIPS}, ${CUTS};
  }

  :where([data-menu-popup][data-placement='top-start']) {
    position-area: block-start span-inline-end;
    position-try-fallbacks: ${FLIPS}, ${CUTS};
  }

  :where([data-menu-popup][data-placement='top-end']) {
    position-area: block-start span-inline-start;
    position-try-fallbacks: ${FLIPS}, ${CUTS};
  }

  :where([data-menu-popup][data-placement='right-start']) {
    position-area: inline-end span-block-end;
    position-try-fallbacks: ${SIDE_FLIPS}, ${CUTS};
  }

  :where([data-menu-popup][data-placement='right-end']) {
    position-area: inline-end span-block-start;
    position-try-fallbacks: ${SIDE_FLIPS}, ${CUTS};
  }

  :where([data-menu-popup][data-at-point]) {
    position-area: none;
    position-try-fallbacks: none;
    position-visibility: always;
    max-height: calc(100dvh - 16px);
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
