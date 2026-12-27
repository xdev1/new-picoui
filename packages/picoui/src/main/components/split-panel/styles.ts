import type { ThemedStyles } from '../shared/component.js';
import { themedStyles } from '../shared/stylesheet.js';

export { splitPanelStyles };

// No font size and no font of its own, like the layout elements: the panes' content has the text around the element,
// and an `em` of its lengths is that text's.
const splitPanelCss = /* css */ `
  :host {
    display: block;
    min-width: 0;
    min-height: 0;
  }

  :host([hidden]),
  [hidden] {
    display: none;
  }

  /* The panes and the divider between them: the tracks are set inline (the position and its limits). As high as the
     element where the app gives it a height, else as its content. */
  .layout {
    position: relative;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr);
    box-sizing: border-box;
    height: 100%;
  }

  .pane {
    min-width: 0;
    min-height: 0;
    overflow: auto;
    overscroll-behavior: none;
  }

  /* While the divider is dragged, the pointer is the divider's also over the panes, and selects nothing there. */
  .layout[data-dragging] .pane {
    pointer-events: none;
    user-select: none;
  }

  /* A line; what is grabbed is wider than it (a pseudo-element across it, over the panes' edges). The line is a
     border, and what marks it an outline: the browser draws both in whole device pixels, so the line is as thick
     at every place and zoom; a box of 1px with a background is not. */
  .divider {
    position: relative;
    z-index: 1;
    width: 0;
    border-inline-start: 1px solid var(--ui-divider-color);
    cursor: col-resize;
    touch-action: none;
    outline: none;

    &::after {
      content: '';
      position: absolute;
      inset-block: 0;
      inset-inline: -0.25em;
    }

    &:hover,
    &:focus-visible,
    .layout[data-dragging] > & {
      border-color: var(--ui-accent-color);
      outline: 1px solid var(--ui-accent-color);
    }
  }

  :host([orientation='vertical']) .divider {
    width: auto;
    height: 0;
    border-inline-start: 0;
    border-block-start: 1px solid var(--ui-divider-color);
    cursor: row-resize;

    &::after {
      inset-block: -0.25em;
      inset-inline: 0;
    }
  }

  :host([disabled]) .divider {
    cursor: default;

    &::after {
      content: none;
    }

    &:hover {
      border-color: var(--ui-divider-color);
      outline: none;
    }
  }

  /* A touch screen: what a finger grabs is 44px wide. */
  @media (pointer: coarse) {
    .divider::after {
      inset-inline: calc(-1.375 * var(--ui-large-font-size));
    }

    :host([orientation='vertical']) .divider::after {
      inset-block: calc(-1.375 * var(--ui-large-font-size));
      inset-inline: 0;
    }
  }

  /* As long as \`singleBelow\`, to compare the element's size with; it takes no room. */
  .single-below {
    position: absolute;
    visibility: hidden;
    pointer-events: none;
  }
`;

const splitPanelStyles: ThemedStyles = themedStyles(splitPanelCss);
