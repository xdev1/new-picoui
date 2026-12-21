# The layout elements

- Six elements that place their children (the default slot; slotted children are the host's flex or grid items), with
  no breakpoints of the screen: each follows its own width.
  - `StackElement` (`<ui-stack>`): one below the other; `align` `stretch` by default.
  - `ClusterElement` (`<ui-cluster>`): side by side in a row that wraps; `align` `center` by default, `justify`
    (`LayoutJustify`: `start`, `center`, `end`, `space-between`).
  - `FlankElement` (`<ui-flank>`): two children, the flank (`side`: `start` the first, `end` the last) as wide as
    `flankWidth` (`''`: its content's), the other growing into the rest (`flex-grow: 999`, the flank `1`: a thousandth
    of the room left, so it fills its line once stacked); stacked once the other would be narrower than
    `contentMinWidth` (`50%`). `align` `start` by default.
  - `GridElement` (`<ui-grid>`): columns of equal width, as many as fit (`auto-fill`), each at least `minColumnWidth`
    (`15em`); narrower than one, one column as wide as the element.
  - `ColumnsElement` (`<ui-columns>`): a fixed number of columns of equal width (`columns`, a whole number of at least
    1, `12` by default), `align` `stretch` by default; its children are column elements, `ColumnElement`
    (`<ui-column>`), each saying how many columns it spans (`span`, `Infinity` by default: all of them), from which one
    on (`start`, `null`: the next free place) and how many rows (`rowSpan`, `1`).
    - Two steps of the columns element's own width, mobile first: `spanMedium` and `startMedium` from `36em`,
      `spanLarge` and `startLarge` from `60em`; `null` (the default): the step below. Container queries in each
      column's own `<style>` (`LengthStyle`), the columns element the container (`container-type: inline-size`).
    - A span is cut to the columns from its start on (a larger one would add columns): the columns element tells its
      columns its count (`columns/column-channel.ts`, internal symbols, like the breadcrumb's items); outside one, 12.
    - Not in it: an order, dense packing, spans by content (`auto`), gaps of their own across and down, a number of
      columns per step.
  - `CenterElement` (`<ui-center>`): its content at most `maxWidth` (`60em`) wide, centered (`margin-inline: auto`), a
    `gutter` on both sides (`none` by default).
- The gap (`LayoutGap`): `none`, `extra-small` (0.25em), `small` (0.5em), `medium` (1em, the default), `large`
  (2em); a step of the scale, never a free value. `align` (`LayoutAlign`): `start`, `center`, `end`, `stretch`, `baseline`. All reflected.
- No font size of their own (the exception to "every host has `largeFontSize`"): they leave their content's text
  alone, so their `em` are the text's around them.
- A width (`flankWidth`, `contentMinWidth`, `minColumnWidth`, `maxWidth`) is a CSS length (`cssLength`: no braces or
  semicolons, and `CSS.supports('width', …)`; else a `RangeError`, an invalid attribute is the default). It goes into
  a `<style>` in the shadow root (`LengthStyle`), written again only when it changes: no custom property, nothing on
  the app's children.
- No theme keys, no texts. React and Vue: `Stack`, `Cluster`, `Flank`, `Grid`, `Columns`, `Column`, `Center`, their props as properties,
  their children in the slot; React's on the server only their children.
- Not in it: a splitter, an aspect ratio, a switcher, a reel (until a page needs one).
- Tests: `src/test/components/layout/` (the props and the rules in jsdom, the layout in the browser),
  `src/test/components/columns/`,
  `src/test/react/layout.test.tsx`, `src/test/vue/elements.test.ts`. Explorer: the page "Layout" (`src/explorer/components/layout/layout.md`)
  in the group "Layout", with "Typography".
