export { focusLineCss };

/**
 * The focus of a field as a line at the bottom of its frame (the theme's `fieldFocusIndicator: 'line'`): it grows from
 * the middle, and goes almost at once. Put after the frame's own rules. `frame`: the selector of the frame; `focused`
 * and `invalid`: what it has then.
 *
 * Background layers, since an input has no pseudo elements: the line over the frame's own bottom line, whose border is
 * transparent for it. The ring stays, transparent: the forced colors of an operating system show it.
 */
function focusLineCss(
  { frame, focused, invalid }: { frame: string; focused: string; invalid: string },
): string {
  return /* css */ `
  @supports (--param-field-focus-indicator: line) {
    ${frame} {
      border-bottom-color: transparent;
      background-image:
        linear-gradient(var(--param-accent-color) 0 0),
        linear-gradient(var(--param-field-border-bottom-color) 0 0);
      background-origin: border-box;
      background-position: bottom;
      background-repeat: no-repeat;
      background-size: 0 2px, 100% 1px;
      transition: background-size 50ms ease-in;

      &${invalid} {
        border-bottom-color: transparent;
        background-image: linear-gradient(var(--param-danger-color) 0 0), linear-gradient(var(--param-danger-color) 0 0);
      }

      &${focused},
      &${invalid}${focused} {
        outline-color: transparent;
        background-size: 100% 2px, 100% 1px;
        transition: background-size 300ms ease-out;
      }

      @media (prefers-reduced-motion: reduce) {
        &,
        &${focused} {
          transition: none;
        }
      }
    }
  }
`;
}
