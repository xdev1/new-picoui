import type { ThemedStyles } from 'picoui/internal';
import { fieldPartsCss, focusLineCss, themedStyles } from 'picoui/internal';

export { blockEditorStyles, richTextStyles };

// The frame is the text field's look, the tools are the same in every toolbar.
const fieldCss = /* css */ `
  .frame {
    display: flex;
    flex-direction: column;
    min-width: 0;
    border: 1px solid var(--ui-border-color);
    border-bottom-color: var(--ui-field-border-bottom-color);
    border-radius: var(--ui-border-radius);
    background-color: var(--ui-field-background-color);
    color: var(--ui-field-text-color);

    &:has(.ProseMirror:focus) {
      outline: 2px solid var(--ui-accent-color);
      outline-offset: var(--ui-focus-ring-offset);
    }

    &[data-disabled] {
      opacity: 0.5;
    }

    &[data-invalid] {
      border-color: var(--ui-danger-color);
    }

    &[data-invalid]:has(.ProseMirror:focus) {
      outline-color: var(--ui-danger-color);
    }
  }

  .tool::part(button) {
    width: 2.15em;
    padding-inline: 0;
    border-radius: var(--ui-border-radius);
  }

  /* As wide as its longest text, so the toolbar stays as it is while the cursor moves. */
  .tool-text::part(button) {
    width: 8.5em;
    justify-content: flex-start;
    padding-inline: 0.6em;
    border-radius: var(--ui-border-radius);
  }

  .tool-text::part(chevron) {
    margin-inline-start: auto;
  }

  .tool-menu::part(button) {
    padding-inline: 0.45em;
    border-radius: var(--ui-border-radius);
  }

  .tool[aria-pressed='true']::part(button) {
    background-color: color-mix(in srgb, var(--ui-accent-color) 14%, transparent);
    color: var(--ui-accent-color);
  }

  .icon {
    width: 1.25em;
    height: 1.25em;
  }

  .separator {
    width: 1px;
    height: 1.25em;
    margin-inline: 0.25em;
    background-color: var(--ui-divider-color);
  }

  /* The text fills its frame: a frame the app gives a height (\`::part(frame)\`, a flex item of the host) has a text
     as high, which scrolls. */
  .text {
    position: relative;
    isolation: isolate;
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    min-height: 0;
    font-size: var(--ui-font-size);
    line-height: 1.5;
  }

  .text > .ProseMirror {
    flex: 1 1 auto;
  }
`;

// In the DOM the text comes first, so the field's focus (a label's click, a form's first invalid field, Tab) goes into it
// and not to the toolbar.
const richTextCss = /* css */ `
  .toolbar {
    order: -1;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.125em;
    padding: 0.25em;
    border-bottom: 1px solid var(--ui-divider-color);
    -webkit-user-select: none;
    user-select: none;

    &[hidden] {
      display: none;
    }
  }

  .placeholder {
    position: absolute;
    inset: 0 0 auto;
    padding: 0.5em 0.75em;
    color: var(--ui-muted-text-color);
    pointer-events: none;
  }
`;

// The block editor: what works on a block is beside it in a gutter, what works on a selected text above that; each popup
// is placed at an element without content, which the script puts where the text is.
const blockCss = /* css */ `
  .ProseMirror {
    padding-inline: 3.75em 1em;
  }

  .hint::before {
    content: attr(data-hint);
    float: inline-start;
    height: 0;
    color: var(--ui-muted-text-color);
    font-weight: normal;
    pointer-events: none;
  }

  .dragged {
    opacity: 0.4;
  }

  /* Over the text, whose own box reaches below it. */
  .handle {
    position: absolute;
    z-index: 1;
    inset-inline-start: 0.375em;
    display: flex;
    align-items: center;
    -webkit-user-select: none;
    user-select: none;

    &[hidden] {
      display: none;
    }
  }

  .handle-button {
    color: var(--ui-muted-text-color);
  }

  .handle-button::part(button) {
    width: 1.75em;
    padding: 0.125em 0;
    border-radius: var(--ui-border-radius);
    color: var(--ui-muted-text-color);
  }

  .grip {
    /* A finger on it drags, and does not scroll. */
    touch-action: none;
  }

  .grip::part(button) {
    cursor: grab;
  }

  .handle[data-dragging] .grip::part(button) {
    cursor: grabbing;
  }

  .drop-line {
    position: absolute;
    z-index: 1;
    inset-inline-end: 1em;
    height: 2px;
    margin-top: -1px;
    border-radius: 1px;
    background-color: var(--ui-accent-color);
    pointer-events: none;

    &[hidden] {
      display: none;
    }
  }

  .anchor {
    position: absolute;
    pointer-events: none;
  }

  .slash-anchor {
    anchor-name: --slash;
  }

  .selection-anchor {
    anchor-name: --selection;
  }

  .slash,
  .toolbar {
    inset: auto;
    box-sizing: border-box;
    margin: 0;
    padding: 3px;
    border: 1px solid var(--ui-border-color);
    border-radius: var(--ui-popup-border-radius);
    background-color: var(--ui-field-background-color);
    color: var(--ui-field-text-color);
    box-shadow: var(--ui-popup-box-shadow);
    font-size: var(--ui-font-size);
    line-height: 1.4;
    -webkit-user-select: none;
    user-select: none;
  }

  .toolbar {
    position-anchor: --selection;
    position-area: block-start;
    position-try-fallbacks: flip-block;
    margin-block: 6px;
  }

  .toolbar:popover-open {
    display: flex;
    align-items: center;
    gap: 0.125em;
  }

  /* As high as its blocks: only where no side has room for all of them it is cut to its room, and scrolls. */
  @position-try --slash-fit {
    min-height: 10em;
    max-height: stretch;
  }

  @position-try --slash-squeeze {
    max-height: stretch;
  }

  .slash {
    position-anchor: --slash;
    position-area: block-end span-inline-end;
    position-try-fallbacks:
      flip-block, flip-inline, flip-block flip-inline, --slash-fit, --slash-fit flip-block, --slash-squeeze;
    min-width: 16em;
    margin-block: 4px;
    overflow-y: auto;
    overscroll-behavior: none;
  }

  .slash-block {
    display: grid;
    grid-template-columns: 1.25em 1fr auto;
    align-items: center;
    gap: 0.625em;
    padding: 0.375em 0.5em;
    border-radius: var(--ui-border-radius);
    cursor: pointer;

    &[aria-selected='true'] {
      background-color: var(--ui-hover-background-color);
    }

    & .icon {
      color: var(--ui-muted-text-color);
    }
  }

  .slash-keys {
    color: var(--ui-muted-text-color);
    font-family: ui-monospace, monospace;
    font-size: 0.85em;
  }
`;

// What ProseMirror needs (its own stylesheet, which would be put into the page and not reach into a shadow root).
const editorCss = /* css */ `
  .ProseMirror {
    position: relative;
    box-sizing: border-box;
    padding: 0.5em 0.75em;
    outline: none;
    /* From its least to its most lines (inline, by \`rows\` and \`maxRows\`). It scrolls itself, not an element around
       it: that would be focusable too, and get the field's focus. */
    overflow-y: auto;
    overscroll-behavior: none;
    overflow-wrap: anywhere;
    white-space: break-spaces;
    font-variant-ligatures: none;

    & [contenteditable='false'] {
      white-space: normal;
    }

    & img.ProseMirror-separator {
      display: inline;
      width: 0;
      height: 0;
      margin: 0;
      border: 0;
    }

    & .ProseMirror-selectednode {
      outline: 2px solid var(--ui-accent-color);
      outline-offset: 2px;
    }

    &.ProseMirror-hideselection {
      caret-color: transparent;

      & ::selection {
        background: transparent;
      }
    }

    & .ProseMirror-gapcursor {
      display: none;
      position: absolute;
      margin: 0;
      pointer-events: none;

      &::after {
        content: '';
        display: block;
        position: absolute;
        top: -2px;
        width: 1.25em;
        border-top: 1px solid currentColor;
      }
    }

    &:focus .ProseMirror-gapcursor {
      display: block;
    }
  }
`;

const contentCss = /* css */ `
  .ProseMirror {
    & > * {
      margin-block: 0.75em 0;
    }

    & > :first-child {
      margin-top: 0;
    }

    & :is(p, ul, ol, blockquote, pre, hr) {
      margin-inline: 0;
      margin-bottom: 0;
    }

    & :is(li, blockquote) > :first-child,
    & li > p {
      margin-top: 0;
    }

    & :is(h1, h2, h3, h4, h5, h6) {
      margin-bottom: 0;
      font-size: 1em;
      font-weight: var(--ui-heading-font-weight);
      line-height: 1.3;
    }

    & h1 {
      font-size: 1.7em;
    }

    & h2 {
      font-size: 1.4em;
    }

    & h3 {
      font-size: 1.15em;
    }

    & :is(ul, ol) {
      padding-inline-start: 1.6em;
    }

    & a {
      color: var(--ui-accent-color);
      text-decoration: underline;
      text-underline-offset: 0.15em;
    }

    & blockquote {
      padding-inline-start: 0.9em;
      border-inline-start: 3px solid var(--ui-divider-color);
      color: var(--ui-muted-text-color);
    }

    & :is(code, pre) {
      border-radius: var(--ui-border-radius);
      background-color: var(--ui-hover-background-color);
      font-family: ui-monospace, monospace;
      font-size: 0.925em;
    }

    & code {
      padding: 0.1em 0.3em;
    }

    & pre {
      padding: 0.6em 0.8em;
      white-space: pre-wrap;

      & code {
        padding: 0;
        background: none;
        font-size: 1em;
      }
    }

    & hr {
      border: 0;
      border-top: 1px solid var(--ui-divider-color);
    }

    & img {
      display: block;
      max-width: 100%;
      height: auto;
      border-radius: var(--ui-border-radius);
    }
  }

  /* An image on its way: pale, with a bar that runs through it. */
  .upload {
    position: relative;
    display: block;
    width: fit-content;
    max-width: 100%;
    margin-block: 0.75em;
    overflow: hidden;

    & img {
      max-height: 15em;
      opacity: 0.4;
    }

    &::after {
      content: '';
      position: absolute;
      inset: auto auto 0 0;
      width: 40%;
      height: 0.25em;
      background-color: var(--ui-accent-color);
      animation: rich-text-upload 1.2s ease-in-out infinite;
    }
  }

  @keyframes rich-text-upload {
    from {
      translate: -100%;
    }

    to {
      translate: 250%;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .upload::after {
      width: 100%;
      animation: none;
    }
  }
`;

const lineCss = focusLineCss({ frame: '.frame', focused: ':has(.ProseMirror:focus)', invalid: '[data-invalid]' });

const commonCss = fieldPartsCss + fieldCss + lineCss + editorCss + contentCss;

const richTextStyles: ThemedStyles = themedStyles(commonCss + richTextCss);

const blockEditorStyles: ThemedStyles = themedStyles(commonCss + blockCss);
