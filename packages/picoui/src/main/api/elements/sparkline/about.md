# The sparkline

- `SparklineElement` (`<ui-sparkline>`): a small line chart without axes, texts or a scale: how a number went,
  beside that number, in a text, a tile or a table's cell. It shows a shape, never exact values. Only a display.
  Rendered with `shared/vdom/` (JSX), an `<svg>` in its shadow root; no dependency.
- A chart to read values from (axes, a tooltip, several series, bars) is `pico-chartjs`'s, not this.
- `values` (a property: numbers, from the oldest to the newest, at equal distances; `[]` by default). As markup
  the attribute `values`, numbers separated by spaces or commas (what is no number is left out), which counts while
  the property is empty; the property is not written back to it. A property with something that is no finite
  number throws a `RangeError`.
  - The lowest value is at the bottom, the highest at the top: the scale is the values' own, not from zero, so a
    small change shows. Equal values, and a single one, are a level line in the middle; without values nothing is
    drawn.
- `appearance` (`SparklineAppearance`, reflected): `line` (the default), `filled` (the area below the line in a
  light tint of its color), `gradient` (that area fading out downwards).
- `curve` (`SparklineCurve`, reflected): `linear` (the default), `smooth` (a monotone cubic curve: it never goes
  above a peak or below a low, so it shows no value that is not there), `step` (level until the next value).
- `tone` (`SparklineTone`, the badge's tones, `info` by default: the accent; reflected). No trend of its own that
  colors a rising line green: a rise is good for a revenue and bad for errors, so the app says it.
- An invalid attribute (`appearance`, `curve`, `tone`) is the default, an invalid property throws a `RangeError`.
- Inline, in the middle of its line, `4em` wide and `1em` high in the text's size around it (no font size of its
  own, like the link): the app's CSS gives the host another `width` and `height`. The drawing is stretched to the
  box; the line keeps its width (`1.5px`, `vector-effect: non-scaling-stroke`).
- For assistive tech an image (`role="img"` of its internals) named by `label`, which says what the line shows
  ("Revenue, rising for six months"); without one it is hidden from them: the number beside it says it.
- The look from the package's theme, no keys of its own: the line in the tone's color (`success` and `warning` the
  badge's fixed colors), the area in the same color, lighter. In forced colors the system's text color. Parts:
  `sparkline`, `line`, `fill`. No texts.
- `path.ts` (no DOM): the values as an SVG path in a drawing of 100 by 100.
- Not in it: a mark on the last value, a line of a target or of zero, bars, a color per value, a tooltip, an
  animation, until a page needs them.
- React: `Sparkline` (its props as properties, `ref`); on the server nothing. Vue: `Sparkline`.
- Tests: `src/test/components/sparkline/` (`path.test.ts`, `sparkline.test.ts`; `sparkline.browser.test.ts`: the
  size, the colors), `src/test/react/sparkline.test.tsx`, `src/test/vue/elements.test.ts`. Explorer: the page
  "Sparkline" in "Data" (`src/explorer/components/sparkline/sparkline.md`, see "Pages written in Markdown").
